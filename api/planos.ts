import { buscarPlanos } from "../lib/municipio.js";
import { normalizarPlanos } from "../lib/planos.js";
import { normNum } from "../lib/catastro.js";
import { CACHE, errorResponse, json, rateLimit, seccionManzana } from "../lib/http.js";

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
