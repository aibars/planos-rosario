import { fetchTile, fetchPlanos, fetchManzana, pdfUrl, ApiError, _resetApiCache } from "./api";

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
