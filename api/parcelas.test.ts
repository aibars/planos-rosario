import { readFileSync } from "node:fs";
import { GET } from "./parcelas";
import { _resetRateLimit } from "../lib/http";
import { mockFetch, req, urlDe } from "../test/fetchMock";

const gml = readFileSync(new URL("../test/fixtures/parcelas-1-2.gml", import.meta.url));
const XML = "text/xml; subtype=gml/2.1.2";

beforeEach(() => _resetRateLimit());
afterEach(() => vi.unstubAllGlobals());

describe("GET /api/parcelas", () => {
  it("por tile: pide el bbox GK y devuelve FeatureCollection con caché 7 días", async () => {
    const f = mockFetch({ body: gml, type: XML });
    const r = await GET(req("/api/parcelas?tx=10877&ty=12711"));
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toContain("s-maxage=604800");
    expect(decodeURIComponent(urlDe(f))).toContain("BBOX=5438500,6355500,5439000,6356000");
    const body = await r.json();
    expect(body.type).toBe("FeatureCollection");
    expect(body.features.length).toBeGreaterThan(30);
  });

  it("por manzana: usa FILTER", async () => {
    const f = mockFetch({ body: gml, type: XML });
    const r = await GET(req("/api/parcelas?s=01&m=2"));
    expect(r.status).toBe(200);
    const u = decodeURIComponent(urlDe(f));
    expect(u).toContain("FILTER=");
    expect(u).toContain("<Literal>1</Literal>");
    expect(u).toContain("<Literal>2</Literal>");
  });

  it("por manzana: acepta la manzana 0", async () => {
    const f = mockFetch({ body: gml, type: XML });
    const r = await GET(req("/api/parcelas?s=7&m=0"));
    expect(r.status).toBe(200);
    expect(decodeURIComponent(urlDe(f))).toContain("<PropertyName>MANZANA</PropertyName><Literal>0</Literal>");
  });

  it.each(["/api/parcelas?tx=1&ty=1", "/api/parcelas?tx=a&ty=1", "/api/parcelas", "/api/parcelas?s=1"])(
    "400 sin llamar al municipio: %s",
    async (path) => {
      const f = mockFetch({ body: gml, type: XML });
      expect((await GET(req(path))).status).toBe(400);
      expect(f).not.toHaveBeenCalled();
    },
  );

  it("respuesta no XML → 502", async () => {
    mockFetch({ body: "oops", type: "text/html" });
    expect((await GET(req("/api/parcelas?s=1&m=2"))).status).toBe(502);
  });
});
