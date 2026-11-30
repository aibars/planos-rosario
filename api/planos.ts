import { buscarPlanos } from "../lib/municipio";
import { normalizarPlanos } from "../lib/planos";
import { normNum } from "../lib/catastro";
import { CACHE, errorResponse, json, rateLimit, seccionManzana } from "../lib/http";

export async function GET(req: Request): Promise<Response> {
  const limitado = rateLimit(req);
  if (limitado) return limitado;
  try {
    const { s, m } = seccionManzana(new URL(req.url), normNum);
    return json(normalizarPlanos(await buscarPlanos(s, m)), CACHE.planos);
  } catch (e) {
    return errorResponse(e);
  }
}
