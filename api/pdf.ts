import { descargarPdf } from "../lib/municipio.js";
import { PDF_PATH_RE } from "../lib/planos.js";
import { BadRequest, CACHE, cacheHeader, errorResponse, rateLimit } from "../lib/http.js";

const NOMBRE_RE = /^[A-Za-z0-9_.-]{1,80}\.pdf$/;

export async function GET(req: Request): Promise<Response> {
  const limitado = rateLimit(req);
  if (limitado) return limitado;
  try {
    const url = new URL(req.url);
    const path = url.searchParams.get("path") ?? "";
    if (!PDF_PATH_RE.test(path)) throw new BadRequest("Archivo inválido");
    const r = await descargarPdf(path);
    let disposition = "inline";
    if (url.searchParams.get("download") === "1") {
      const nombre = url.searchParams.get("nombre") ?? "";
      disposition = `attachment; filename="${NOMBRE_RE.test(nombre) && !nombre.startsWith(".") ? nombre : "plano.pdf"}"`;
    }
    const headers: Record<string, string> = {
      "content-type": "application/pdf",
      "content-disposition": disposition,
      "cache-control": cacheHeader(CACHE.pdf),
    };
    const len = r.headers.get("content-length");
    if (len) headers["content-length"] = len;
    return new Response(r.body, { headers });
  } catch (e) {
    return errorResponse(e);
  }
}
