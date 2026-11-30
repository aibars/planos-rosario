import { readFileSync } from "node:fs";
import { GET } from "./planos";
import { _resetRateLimit } from "../lib/http";
import { mockFetch, req, urlDe } from "../test/fetchMock";

const fixture = readFileSync(new URL("../test/fixtures/planos-1-10.json", import.meta.url), "utf8");
const JSON_CT = "application/json;charset=UTF-8";

beforeEach(() => _resetRateLimit());
afterEach(() => vi.unstubAllGlobals());

describe("GET /api/planos", () => {
  it("devuelve planos normalizados con caché de 1 día", async () => {
    const f = mockFetch({ body: fixture, type: JSON_CT });
    const r = await GET(req("/api/planos?s=1&m=10"));
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toContain("s-maxage=86400");
    const body = await r.json();
    expect(body).toHaveLength(60);
    expect(body[0]).toHaveProperty("fechaInscripcion");
    expect(urlDe(f)).toBe("https://infomapa.rosario.gov.ar/emapa/planos/mensura/buscarPorCatastral.htm");
    expect(String(f.mock.calls[0][1]?.body)).toContain("seccion=1&manzana=10");
  });

  it("normaliza ceros a la izquierda", async () => {
    const f = mockFetch({ body: "[]", type: JSON_CT });
    await GET(req("/api/planos?s=08&m=010"));
    expect(String(f.mock.calls[0][1]?.body)).toContain("seccion=8&manzana=10");
  });

  it.each(["/api/planos?s=abc&m=1", "/api/planos?s=1", "/api/planos?s=0&m=1", "/api/planos?s=1&m=12345"])(
    "400 sin llamar al municipio: %s",
    async (path) => {
      const f = mockFetch({ body: "[]", type: JSON_CT });
      const r = await GET(req(path));
      expect(r.status).toBe(400);
      expect(f).not.toHaveBeenCalled();
    },
  );

  it("HTML de error del municipio → 502 sin caché", async () => {
    mockFetch({ body: "<p>Se ha producido un error en la operación</p>", type: "text/html" });
    const r = await GET(req("/api/planos?s=1&m=10"));
    expect(r.status).toBe(502);
    expect(r.headers.get("cache-control")).toBe("no-store");
  });

  it("timeout → 504", async () => {
    mockFetch(new DOMException("timeout", "TimeoutError"));
    const r = await GET(req("/api/planos?s=1&m=10"));
    expect(r.status).toBe(504);
  });

  it("si el host principal falla, prueba el alternativo", async () => {
    const f = mockFetch({ status: 503, body: "x" }, { body: "[]", type: JSON_CT });
    const r = await GET(req("/api/planos?s=1&m=10"));
    expect(r.status).toBe(200);
    expect(urlDe(f, 1)).toContain("https://wgis2.rosario.gov.ar/");
  });
});
