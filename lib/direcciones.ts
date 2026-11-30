import { gkToLonLat } from "./geo.js";
import { FormatoMunicipioError } from "./planos.js";
import type { Calle, Direccion, ResultadoDirecciones } from "./types.js";

/**
 * Servicio de ubicaciones del municipio (el que usa infomapa). No responde a pedidos desde Vercel
 * (timeout desde los servidores), pero sí desde el navegador y con CORS abierto: se consulta del lado del cliente.
 */
export const UBICACIONES = "https://ws.rosario.gob.ar/ubicaciones/public";

const MAX_DIRECCIONES = 8;
export const MAX_CALLES = 6;

/** "CORDOBA  1500 (ex X)" → "Cordoba 1500 (ex X)": el municipio devuelve todo en mayúsculas y con espacios dobles. */
export function nombreLegible(s: string): string {
  return s
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/(^|[\s(.\-/])(\p{L})/gu, (_, sep: string, l: string) => sep + l.toUpperCase())
    .replace(/\b(Y|Ex|De|Del|La|Las|Los|El)\b/g, (w, _p, i: number) => (i === 0 ? w : w.toLowerCase()))
    .replace(/ A (?=\p{L})/gu, " a "); // "Camino a San Lorenzo", pero no la inicial de "Perez Juan A"
}

const plano = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const palabras = (s: string) => plano(s).split(/[^\p{L}\d]+/u).filter(Boolean);

/**
 * Lo que se está escribiendo como nombre de calle: sin la altura final y, en una esquina,
 * solo la segunda calle ("cordoba y oro" → "oro", "san lorenzo 12" → "san lorenzo").
 */
export function terminoCalle(q: string): string {
  const partes = q.split(/\s+y\s+/i);
  return partes[partes.length - 1].replace(/\s*\d+\s*$/, "").replace(/\s+/g, " ").trim();
}

/** Palabras que el municipio no incluye en el nombre ("bv oroño" → Oroño Nicasio) o que unen calles. */
const IGNORADAS = new Set(["y", "av", "avda", "avenida", "bv", "bvd", "bvar", "bulevar", "boulevard", "calle", "pje", "pasaje", "de", "del", "la", "las", "los", "el"]);

/**
 * Cada palabra de lo escrito es el comienzo de alguna palabra del nombre ("san lor" → San Lorenzo, no Virasoro;
 * "cordoba y oro" → Córdoba y Oroño, no "… y Carrasco Eudoro"). Las alturas no cuentan.
 */
export function coincide(nombre: string, q: string): boolean {
  const ws = palabras(nombre);
  return palabras(q)
    .filter((t) => !IGNORADAS.has(t) && !/^\d+$/.test(t))
    .every((t) => ws.some((w) => w.startsWith(t)));
}

type Feature = { properties?: { name?: unknown } | null; geometry?: { type?: unknown; coordinates?: unknown } | null };

/** Geocodificador del municipio (GeoJSON en EPSG:22185): solo las que tienen ubicación, en WGS84. */
export function normalizarDirecciones(raw: unknown): Direccion[] {
  const feats = (raw as { features?: unknown } | null)?.features;
  if (!Array.isArray(feats)) throw new FormatoMunicipioError();
  const out: Direccion[] = [];
  for (const f of feats as Feature[]) {
    const nombre = typeof f?.properties?.name === "string" ? nombreLegible(f.properties.name) : "";
    const g = f?.geometry;
    const c = g?.coordinates;
    if (!nombre || g?.type !== "Point" || !Array.isArray(c) || typeof c[0] !== "number" || typeof c[1] !== "number") continue;
    const [lon, lat] = gkToLonLat([c[0], c[1]]);
    out.push({ nombre, lat, lon });
    if (out.length >= MAX_DIRECCIONES) break;
  }
  return out;
}

type CalleMunicipio = { nombre?: unknown; exCalleNombre?: unknown };

/**
 * Buscador de calles del municipio (coincide por subcadena y en un orden poco útil):
 * primero las calles cuyas palabras empiezan con lo escrito.
 */
export function normalizarCalles(raw: unknown, term: string): Calle[] {
  if (!Array.isArray(raw)) throw new FormatoMunicipioError();
  const todas: Calle[] = [];
  for (const x of raw as CalleMunicipio[]) {
    if (typeof x?.nombre !== "string" || !x.nombre.trim()) continue;
    const texto = nombreLegible(x.nombre);
    const ex = typeof x.exCalleNombre === "string" && x.exCalleNombre.trim() ? nombreLegible(x.exCalleNombre) : "";
    const nombre = ex ? `${texto} (ex ${ex})` : texto;
    if (!todas.some((c) => c.nombre === nombre)) todas.push({ nombre, texto });
  }
  const buenas = todas.filter((c) => coincide(c.nombre, term));
  const enNombre = buenas.filter((c) => coincide(c.texto, term));
  const porEx = buenas.filter((c) => !coincide(c.texto, term));
  return [...enNombre, ...porEx].slice(0, MAX_CALLES);
}

/**
 * Combina las dos búsquedas del municipio. El geocodificador también coincide dentro de palabras ("oro" → Eudoro):
 * si ninguna dirección coincide de verdad con lo escrito, es mejor sugerir calles para seguir escribiendo;
 * si tampoco hay calles, mostrar lo que haya.
 */
export function combinar(direcciones: Direccion[], calles: Calle[], q: string): ResultadoDirecciones {
  const buenas = direcciones.filter((d) => coincide(d.nombre, q));
  if (buenas.length) return { direcciones: buenas, calles: [] };
  if (calles.length) return { direcciones: [], calles };
  return { direcciones, calles: [] };
}
