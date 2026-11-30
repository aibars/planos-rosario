import { buscarCalles, buscarDirecciones } from "../lib/municipio.js";
import { coincide, normalizarCalles, normalizarDirecciones, terminoCalle } from "../lib/direcciones.js";
import { BadRequest, CACHE, errorResponse, json, rateLimit } from "../lib/http.js";
import type { Calle, ResultadoDirecciones } from "../lib/types.js";

/**
 * Typeahead de direcciones: combina el geocodificador del municipio (direcciones y esquinas con ubicación,
 * solo palabras completas) con su buscador de calles (nombre parcial) para autocompletar mientras se escribe.
 */
export async function GET(req: Request): Promise<Response> {
  const limitado = rateLimit(req, 120); // el typeahead consulta más seguido que el resto
  if (limitado) return limitado;
  try {
    const q = (new URL(req.url).searchParams.get("q") ?? "").replace(/\s+/g, " ").trim();
    if (q.length < 3 || q.length > 80) throw new BadRequest("Escribí una dirección de 3 a 80 caracteres");
    const term = terminoCalle(q);
    const [direcciones, calles] = await Promise.all([
      buscarDirecciones(q).then(normalizarDirecciones),
      // Las sugerencias de calles son un extra: si fallan, igual se devuelven las direcciones.
      term.length >= 3 ? buscarCalles(term).then((r) => normalizarCalles(r, term), (): Calle[] => []) : ([] as Calle[]),
    ]);
    // El geocodificador también coincide dentro de palabras ("oro" → Eudoro): si ninguna dirección coincide
    // de verdad con lo escrito, es mejor sugerir calles para seguir escribiendo; si tampoco hay calles, mostrar lo que haya.
    const buenas = direcciones.filter((d) => coincide(d.nombre, q));
    const r: ResultadoDirecciones = buenas.length
      ? { direcciones: buenas, calles: [] }
      : calles.length
        ? { direcciones: [], calles }
        : { direcciones, calles: [] };
    return json(r, CACHE.direcciones);
  } catch (e) {
    return errorResponse(e);
  }
}
