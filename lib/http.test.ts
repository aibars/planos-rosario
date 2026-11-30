import { rateLimit, _resetRateLimit, errorResponse, json, cacheHeader, BadRequest } from "./http";
import { MunicipioError } from "./municipio";
import { FormatoMunicipioError } from "./planos";
import { req } from "../test/fetchMock";

beforeEach(() => {
  _resetRateLimit();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("rateLimit", () => {
  it("bloquea la llamada 61 de la misma IP en la ventana", async () => {
    for (let i = 0; i < 60; i++) expect(rateLimit(req("/api/x", "9.9.9.9"))).toBeNull();
    const r = rateLimit(req("/api/x", "9.9.9.9"))!;
    expect(r.status).toBe(429);
    expect(r.headers.get("retry-after")).toMatch(/^\d+$/);
    expect((await r.json()).error).toBe("Demasiadas consultas, esperá un minuto.");
    expect(rateLimit(req("/api/x", "8.8.8.8"))).toBeNull();
  });

  it("usa la primera IP de x-forwarded-for", () => {
    for (let i = 0; i < 60; i++) rateLimit(req("/api/x", "5.5.5.5, 10.0.0.1"));
    expect(rateLimit(req("/api/x", "5.5.5.5, 10.0.0.2"))?.status).toBe(429);
  });
});

describe("respuestas", () => {
  it("json con caché CDN", async () => {
    const r = json({ a: 1 }, 86400);
    expect(r.headers.get("cache-control")).toBe(cacheHeader(86400));
    expect(cacheHeader(86400)).toBe("public, max-age=0, s-maxage=86400, stale-while-revalidate=86400");
    expect(await r.json()).toEqual({ a: 1 });
  });

  it.each([
    [new BadRequest("x"), 400],
    [new MunicipioError("x", 504), 504],
    [new MunicipioError("x", 502), 502],
    [new FormatoMunicipioError(), 502],
    [new Error("boom"), 500],
  ])("errorResponse(%s) → %i sin caché", async (e, status) => {
    const r = errorResponse(e);
    expect(r.status).toBe(status);
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(typeof (await r.json()).error).toBe("string");
  });
});
