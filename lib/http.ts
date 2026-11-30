import { MunicipioError } from "./municipio.js";
import { FormatoMunicipioError } from "./planos.js";

export const CACHE = { planos: 86400, parcelas: 604800, pdf: 2592000, direcciones: 604800 } as const;

export function cacheHeader(seconds: number): string {
  return `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=${seconds}`;
}

const JSON_CT = "application/json; charset=utf-8";

export function json(data: unknown, sMaxAge: number): Response {
  return new Response(JSON.stringify(data), {
    headers: { "content-type": JSON_CT, "cache-control": cacheHeader(sMaxAge) },
  });
}

export class BadRequest extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = "BadRequest";
  }
}

function errorJson(status: number, error: string, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": JSON_CT, "cache-control": "no-store", ...extra },
  });
}

export function errorResponse(e: unknown): Response {
  if (e instanceof BadRequest) return errorJson(400, e.message);
  if (e instanceof MunicipioError) return errorJson(e.status, e.message);
  if (e instanceof FormatoMunicipioError) return errorJson(502, e.message);
  console.error(e);
  return errorJson(500, "Error interno");
}

// Rate limit en memoria (por instancia). Suficiente para un proyecto personal.
const ventanas = new Map<string, { inicio: number; n: number }>();

export function _resetRateLimit(): void {
  ventanas.clear();
}

export function rateLimit(req: Request, limit = 60, windowMs = 60_000): Response | null {
  const ip = `${new URL(req.url).pathname}|${(req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "anon"}`;
  const ahora = Date.now();
  let v = ventanas.get(ip);
  if (!v || ahora - v.inicio >= windowMs) {
    v = { inicio: ahora, n: 0 };
    ventanas.set(ip, v);
  }
  v.n++;
  if (v.n <= limit) return null;
  const retry = Math.max(1, Math.ceil((v.inicio + windowMs - ahora) / 1000));
  return errorJson(429, "Demasiadas consultas, esperá un minuto.", { "retry-after": String(retry) });
}

/** Lee `s` y `m` (sección y manzana) normalizados; 1–3 dígitos, no vacíos. */
export function seccionManzana(url: URL, normNum: (v: string | null) => string): { s: string; m: string } {
  const s = normNum(url.searchParams.get("s"));
  const m = normNum(url.searchParams.get("m"));
  if (!/^\d{1,3}$/.test(s) || !/^\d{1,3}$/.test(m)) throw new BadRequest("Sección y manzana deben ser números de 1 a 3 dígitos");
  return { s, m };
}
