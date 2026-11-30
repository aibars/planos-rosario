import { GET } from "./pdf";
import { _resetRateLimit } from "../lib/http";
import { mockFetch, req, urlDe } from "../test/fetchMock";

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46]);

beforeEach(() => _resetRateLimit());
afterEach(() => vi.unstubAllGlobals());

describe("GET /api/pdf", () => {
  it("sirve el PDF inline con caché 30 días", async () => {
    const f = mockFetch({ body: PDF, type: "application/pdf" });
    const r = await GET(req("/api/pdf?path=pl_mens/1953/2808.pdf"));
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("application/pdf");
    expect(r.headers.get("content-disposition")).toBe("inline");
    expect(r.headers.get("cache-control")).toContain("s-maxage=2592000");
    expect(new Uint8Array(await r.arrayBuffer())).toEqual(PDF);
    const u = new URL(urlDe(f));
    expect(u.origin + u.pathname).toBe("https://infomapa.rosario.gov.ar/emapa/servlets/verArchivo");
    expect(u.searchParams.get("path")).toBe("pl_mens/1953/2808.pdf");
  });

  it("404 en el host principal → usa el alternativo", async () => {
    const f = mockFetch({ status: 404, body: "", type: "text/plain" }, { body: PDF, type: "application/pdf" });
    const r = await GET(req("/api/pdf?path=pl_mens/1953/2808.pdf"));
    expect(r.status).toBe(200);
    expect(urlDe(f, 1)).toContain("https://wgis2.rosario.gov.ar/emapa/servlets/verArchivo");
  });

  it("todos los hosts sin PDF → 502", async () => {
    mockFetch({ status: 404, body: "", type: "text/plain" });
    const r = await GET(req("/api/pdf?path=pl_mens/1953/2808.pdf"));
    expect(r.status).toBe(502);
  });

  it("descarga con nombre", async () => {
    mockFetch({ body: PDF, type: "application/pdf" });
    const r = await GET(req("/api/pdf?path=pl_mens/1953/2808.pdf&download=1&nombre=plano-mensura-2808-1953.pdf"));
    expect(r.headers.get("content-disposition")).toBe('attachment; filename="plano-mensura-2808-1953.pdf"');
  });

  it("nombre inválido → plano.pdf", async () => {
    mockFetch({ body: PDF, type: "application/pdf" });
    const r = await GET(req("/api/pdf?path=pl_mens/1953/2808.pdf&download=1&nombre=../x"));
    expect(r.headers.get("content-disposition")).toBe('attachment; filename="plano.pdf"');
  });

  it.each([
    "/api/pdf?path=pl_mens/1953/../../x.pdf",
    "/api/pdf?path=https://evil/x.pdf",
    "/api/pdf",
    "/api/pdf?path=../../etc/passwd",
  ])("400 sin llamar al municipio: %s", async (path) => {
    const f = mockFetch({ body: PDF, type: "application/pdf" });
    expect((await GET(req(path))).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });
});
