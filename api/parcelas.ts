import { wfsPorBbox, wfsPorManzana } from "../lib/municipio.js";
import { parseParcelasGml } from "../lib/gml.js";
import { isTileInRange, tileBboxGk } from "../lib/geo.js";
import { normNum } from "../lib/catastro.js";
import { BadRequest, CACHE, errorResponse, json, rateLimit, seccionManzana } from "../lib/http.js";

export async function GET(req: Request): Promise<Response> {
  const limitado = rateLimit(req);
  if (limitado) return limitado;
  try {
    const url = new URL(req.url);
    let xml: string;
    if (url.searchParams.has("tx") || url.searchParams.has("ty")) {
      const tx = Number(url.searchParams.get("tx"));
      const ty = Number(url.searchParams.get("ty"));
      if (!isTileInRange(tx, ty)) throw new BadRequest("Tile fuera de Rosario");
      xml = await wfsPorBbox(tileBboxGk(tx, ty));
    } else {
      const { s, m } = seccionManzana(url, normNum);
      xml = await wfsPorManzana(s, m);
    }
    return json({ type: "FeatureCollection", features: parseParcelasGml(xml) }, CACHE.parcelas);
  } catch (e) {
    return errorResponse(e);
  }
}
