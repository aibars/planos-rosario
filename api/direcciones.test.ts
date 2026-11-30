import { GET } from "./direcciones";
import { _resetRateLimit } from "../lib/http";
import { mockFetch, req } from "../test/fetchMock";

const JSON_CT = "application/json";
const conPunto = JSON.stringify({
  type: "FeatureCollection",
  features: [
    { type: "Feature", properties: { name: "CORDOBA 1500" }, geometry: { type: "Point", coordinates: [5439793.94, 6355103.56] } },
  ],
});
const vacio = JSON.stringify({ type: "FeatureCollection", features: [] });
const calles = JSON.stringify([{ nombre: "PELLEGRINI CARLOS", exCalleNombre: "" }]);

/** Responde según el endpoint del municipio pedido. */
function municipio(r: { direcciones?: string | Error; calles?: string | Error }) {
  const f = vi.fn(async (url: string | URL | Request) => {
    const u = String(url);
    const body = u.includes("/geojson/direcciones") ? r.direcciones ?? vacio : r.calles ?? "[]";
    if (body instanceof Error) throw body;
    return new Response(body, { headers: { "content-type": JSON_CT } });
  });
  vi.stubGlobal("fetch", f);
  return f;
}
const urls = (f: ReturnType<typeof municipio>) => f.mock.calls.map((c) => String(c[0])).sort();

beforeEach(() => _resetRateLimit());
afterEach(() => vi.unstubAllGlobals());

describe("GET /api/direcciones", () => {
  it("con dirección encontrada devuelve solo direcciones, en WGS84", async () => {
    const f = municipio({ direcciones: conPunto, calles });
    const r = await GET(req("/api/direcciones?q=c%C3%B3rdoba%20%201500"));
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toContain("s-maxage=604800");
    const body = await r.json();
    expect(body.direcciones[0].nombre).toBe("Cordoba 1500");
    expect(body.calles).toEqual([]);
    expect(urls(f)).toEqual([
      "https://ws.rosario.gob.ar/ubicaciones/public/calles?term=c%C3%B3rdoba",
      "https://ws.rosario.gob.ar/ubicaciones/public/geojson/direcciones?term=c%C3%B3rdoba+1500",
    ]);
  });

  it("sin dirección exacta sugiere calles por nombre parcial", async () => {
    municipio({ calles });
    const body = await (await GET(req("/api/direcciones?q=pellegr"))).json();
    expect(body).toEqual({ direcciones: [], calles: [{ nombre: "Pellegrini Carlos", texto: "Pellegrini Carlos" }] });
  });

  it("direcciones que no coinciden de verdad (\"oro\" → Eudoro) ceden lugar a las calles", async () => {
    const eudoro = JSON.stringify({
      type: "FeatureCollection",
      features: [{ type: "Feature", properties: { name: "LIMITE DEL MUNICIPIO N-1 (ex CORDOBA) y CARRASCO EUDORO" }, geometry: { type: "Point", coordinates: [5439793.94, 6355103.56] } }],
    });
    municipio({ direcciones: eudoro, calles: JSON.stringify([{ nombre: "OROÑO NICASIO", exCalleNombre: "" }]) });
    const body = await (await GET(req("/api/direcciones?q=cordoba%20y%20oro"))).json();
    expect(body.direcciones).toEqual([]);
    expect(body.calles.map((c: { texto: string }) => c.texto)).toEqual(["Oroño Nicasio"]);
  });

  it("si no hay calles, muestra las direcciones aunque no coincidan exacto", async () => {
    municipio({ direcciones: conPunto, calles: "[]" });
    const body = await (await GET(req("/api/direcciones?q=cordob%201500"))).json();
    expect(body.direcciones).toHaveLength(1);
  });

  it("en una esquina busca calles con la segunda calle", async () => {
    const f = municipio({});
    await GET(req("/api/direcciones?q=cordoba%20y%20pel"));
    expect(urls(f)[0]).toBe("https://ws.rosario.gob.ar/ubicaciones/public/calles?term=pel");
  });

  it("si falla el buscador de calles, igual responde", async () => {
    municipio({ direcciones: vacio, calles: new TypeError("red") });
    const r = await GET(req("/api/direcciones?q=pellegr"));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ direcciones: [], calles: [] });
  });

  it.each(["/api/direcciones", "/api/direcciones?q=ab", `/api/direcciones?q=${"a".repeat(81)}`])(
    "400 sin llamar al municipio: %s",
    async (path) => {
      const f = municipio({});
      const r = await GET(req(path));
      expect(r.status).toBe(400);
      expect(f).not.toHaveBeenCalled();
    },
  );

  it("error del geocodificador → 502 sin caché", async () => {
    mockFetch({ status: 500, body: "<html/>", type: "text/html" });
    const r = await GET(req("/api/direcciones?q=cordoba%201500"));
    expect(r.status).toBe(502);
    expect(r.headers.get("cache-control")).toBe("no-store");
  });
});
