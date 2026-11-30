import type { Calle, ParcelaFeature, Plano, ResultadoDirecciones } from "../lib/types";
import { UBICACIONES, combinar, normalizarCalles, normalizarDirecciones, terminoCalle } from "../lib/direcciones";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function getJson<T>(url: string): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url);
  } catch {
    throw new ApiError("No hay conexión con el servidor", 0);
  }
  if (!r.ok) {
    let msg = `Error ${r.status}`;
    try {
      const body = await r.json();
      if (body && typeof body.error === "string") msg = body.error;
    } catch {
      /* cuerpo no JSON */
    }
    throw new ApiError(msg, r.status);
  }
  return r.json() as Promise<T>;
}

const tiles = new Map<string, Promise<ParcelaFeature[]>>();

export function _resetApiCache(): void {
  tiles.clear();
  direcciones.clear();
}

type FC = { features: ParcelaFeature[] };

export function fetchTile(tx: number, ty: number): Promise<ParcelaFeature[]> {
  const k = `${tx},${ty}`;
  let p = tiles.get(k);
  if (!p) {
    p = getJson<FC>(`/api/parcelas?tx=${tx}&ty=${ty}`).then((fc) => fc.features);
    p.catch(() => tiles.delete(k));
    tiles.set(k, p);
  }
  return p;
}

export async function fetchManzana(s: string, m: string): Promise<ParcelaFeature[]> {
  const fc = await getJson<FC>(`/api/parcelas?${new URLSearchParams({ s, m })}`);
  return fc.features;
}

export function fetchPlanos(s: string, m: string): Promise<Plano[]> {
  return getJson<Plano[]>(`/api/planos?${new URLSearchParams({ s, m })}`);
}

const direcciones = new Map<string, Promise<ResultadoDirecciones>>();

async function ubicaciones(path: string, term: string): Promise<unknown> {
  const fallo = "No se pudo consultar el buscador de direcciones del municipio";
  let r: Response;
  try {
    r = await fetch(`${UBICACIONES}${path}?${new URLSearchParams({ term })}`, { signal: AbortSignal.timeout?.(10_000) });
  } catch {
    throw new ApiError(fallo, 0);
  }
  if (!r.ok) throw new ApiError(fallo, r.status);
  try {
    return await r.json();
  } catch {
    throw new ApiError(fallo, 502);
  }
}

/**
 * Typeahead de direcciones, consultando directo al municipio desde el navegador (ver UBICACIONES):
 * el geocodificador (direcciones y esquinas con ubicación, solo palabras completas) y el buscador de
 * calles (nombre parcial). Cachea por texto normalizado: se repiten consultas al borrar y volver a escribir.
 */
export function fetchDirecciones(texto: string): Promise<ResultadoDirecciones> {
  const q = texto.replace(/\s+/g, " ").trim().toLowerCase();
  let p = direcciones.get(q);
  if (!p) {
    const term = terminoCalle(q);
    p = Promise.all([
      ubicaciones("/geojson/direcciones", q).then(normalizarDirecciones),
      // Las sugerencias de calles son un extra: si fallan, igual se muestran las direcciones.
      term.length >= 3 ? ubicaciones("/calles", term).then((r) => normalizarCalles(r, term), (): Calle[] => []) : ([] as Calle[]),
    ]).then(([d, c]) => combinar(d, c, q));
    p.catch(() => direcciones.delete(q));
    direcciones.set(q, p);
  }
  return p;
}

export function pdfUrl(path: string, opts: { download?: boolean; nombre?: string } = {}): string {
  const q = new URLSearchParams({ path });
  if (opts.download) q.set("download", "1");
  if (opts.nombre) q.set("nombre", opts.nombre);
  return `/api/pdf?${q}`;
}
