import { GET } from "./health";
import { _resetRateLimit } from "../lib/http";
import { mockFetch, req } from "../test/fetchMock";

beforeEach(() => _resetRateLimit());
afterEach(() => vi.unstubAllGlobals());

it("health tiene límite propio de 5 consultas por minuto", async () => {
  mockFetch({ body: "x", type: "text/xml" });
  for (let i = 0; i < 5; i++) expect((await GET(req("/api/health", "7.7.7.7"))).status).toBe(200);
  expect((await GET(req("/api/health", "7.7.7.7"))).status).toBe(429);
});
