import { fetchTile, fetchPlanos, fetchManzana, fetchDirecciones, pdfUrl, ApiError, _resetApiCache } from "./api";

const fc = (n: number) => ({ type: "FeatureCollection", features: Array.from({ length: n }, () => ({ type: "Feature" })) });
const ok = (body: unknown) => new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });

beforeEach(() => _resetApiCache());
afterEach(() => vi.unstubAllGlobals());

describe("fetchTile", () => {
  it("cachea por tile: dos llamadas, un solo fetch", async () => {
    const f = vi.fn(async () => ok(fc(2)));
    vi.stubGlobal("fetch", f);
    const [a, b] = await Promise.all([fetchTile(10877, 12711), fetchTile(10877, 12711)]);
    expect(a).toHaveLength(2);
    expect(b).toBe(a);
    expect(f).toHaveBeenCalledTimes(1);
    expect(String((f.mock.calls[0] as unknown[])[0])).toBe("/api/parcelas?tx=10877&ty=12711");
  });

  it("si falla, la próxima vez vuelve a pedir", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "x" }), { status: 502 }))
      .mockResolvedValueOnce(ok(fc(1)));
    vi.stubGlobal("fetch", f);
    await expect(fetchTile(1, 2)).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTile(1, 2)).resolves.toHaveLength(1);
    expect(f).toHaveBeenCalledTimes(2);
  });
});

describe("errores", () => {
  it("ApiError con status y mensaje del servidor", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "x" }), { status: 502 })));
    const e = await fetchPlanos("1", "10").catch((e) => e);
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(502);
    expect(e.message).toBe("x");
  });

  it("error de red → ApiError status 0", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    const e = await fetchManzana("1", "2").catch((e) => e);
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(0);
  });
});

describe("endpoints", () => {
  it("fetchManzana y fetchPlanos usan s y m", async () => {
    const f = vi.fn(async (u: string) => (u.startsWith("/api/parcelas") ? ok(fc(3)) : ok([])));
    vi.stubGlobal("fetch", f);
    expect(await fetchManzana("1", "2")).toHaveLength(3);
    expect(await fetchPlanos("1", "2")).toEqual([]);
    expect(f.mock.calls.map((c) => c[0])).toEqual(["/api/parcelas?s=1&m=2", "/api/planos?s=1&m=2"]);
  });
});

describe("pdfUrl", () => {
  it("con descarga", () => {
    expect(pdfUrl("pl_mens/1953/2808.pdf", { download: true, nombre: "a.pdf" })).toBe(
      "/api/pdf?path=pl_mens%2F1953%2F2808.pdf&download=1&nombre=a.pdf",
    );
  });
  it("inline", () => {
    expect(pdfUrl("pl_mens/1953/2808.pdf")).toBe("/api/pdf?path=pl_mens%2F1953%2F2808.pdf");
  });
});

describe("fetchDirecciones (directo al municipio desde el navegador)", () => {
  const UB = "https://ws.rosario.gob.ar/ubicaciones/public";
  const fc = (...features: unknown[]) => ({ type: "FeatureCollection", features });
  const punto = (name: string) => ({ type: "Feature", properties: { name }, geometry: { type: "Point", coordinates: [5439793.94, 6355103.56] } });

  /** Responde según el servicio pedido; anota las URLs. */
  function municipio(r: { direcciones?: unknown; calles?: unknown | Error }) {
    const f = vi.fn(async (url: string) => {
      const body = url.includes("/geojson/direcciones") ? (r.direcciones ?? fc()) : (r.calles ?? []);
      if (body instanceof Error) throw body;
      return ok(body);
    });
    vi.stubGlobal("fetch", f);
    return f;
  }
  const urls = (f: ReturnType<typeof municipio>) => f.mock.calls.map((c) => String((c as unknown[])[0])).sort();

  it("consulta geocodificador y calles; con dirección encontrada devuelve solo direcciones en WGS84", async () => {
    const f = municipio({ direcciones: fc(punto("CORDOBA 1500")), calles: [{ nombre: "CORDOBA" }] });
    const r = await fetchDirecciones("Córdoba  1500");
    expect(r.calles).toEqual([]);
    expect(r.direcciones[0].nombre).toBe("Cordoba 1500");
    expect(r.direcciones[0].lat).toBeCloseTo(-32.946, 2);
    expect(urls(f)).toEqual([`${UB}/calles?term=c%C3%B3rdoba`, `${UB}/geojson/direcciones?term=c%C3%B3rdoba+1500`]);
  });

  it("sin dirección exacta sugiere calles por nombre parcial", async () => {
    municipio({ calles: [{ nombre: "PELLEGRINI CARLOS", exCalleNombre: "" }] });
    expect(await fetchDirecciones("pellegr")).toEqual({ direcciones: [], calles: [{ nombre: "Pellegrini Carlos", texto: "Pellegrini Carlos" }] });
  });

  it("descarta coincidencias espurias del geocodificador (\"oro\" → Eudoro) si hay calles", async () => {
    municipio({ direcciones: fc(punto("LIMITE DEL MUNICIPIO N-1 (ex CORDOBA) y CARRASCO EUDORO")), calles: [{ nombre: "OROÑO NICASIO" }] });
    const r = await fetchDirecciones("cordoba y oro");
    expect(r.direcciones).toEqual([]);
    expect(r.calles.map((c) => c.texto)).toEqual(["Oroño Nicasio"]);
  });

  it("si falla el buscador de calles, igual responde", async () => {
    municipio({ calles: new TypeError("red") });
    expect(await fetchDirecciones("pellegr")).toEqual({ direcciones: [], calles: [] });
  });

  it("cachea por texto normalizado", async () => {
    const f = municipio({});
    await fetchDirecciones("Pellegr");
    await fetchDirecciones("  pellegr ");
    expect(f).toHaveBeenCalledTimes(2); // geocodificador + calles, una sola vez
  });

  it("si falla el geocodificador → ApiError y no queda cacheado", async () => {
    const f = vi.fn(async () => new Response("<html/>", { status: 500 }));
    vi.stubGlobal("fetch", f);
    await expect(fetchDirecciones("cordoba 1500")).rejects.toBeInstanceOf(ApiError);
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ok(url.includes("/calles") ? [] : fc())));
    await expect(fetchDirecciones("cordoba 1500")).resolves.toEqual({ direcciones: [], calles: [] });
  });
});
