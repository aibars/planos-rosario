import type { ParcelaFeature, Plano, ResultadoDirecciones } from "../lib/types";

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

/** Cachea por texto normalizado: el typeahead repite consultas al borrar y volver a escribir. */
export function fetchDirecciones(q: string): Promise<ResultadoDirecciones> {
  const k = q.replace(/\s+/g, " ").trim().toLowerCase();
  let p = direcciones.get(k);
  if (!p) {
    p = getJson<ResultadoDirecciones>(`/api/direcciones?${new URLSearchParams({ q: k })}`);
    p.catch(() => direcciones.delete(k));
    direcciones.set(k, p);
  }
  return p;
}

export function pdfUrl(path: string, opts: { download?: boolean; nombre?: string } = {}): string {
  const q = new URLSearchParams({ path });
  if (opts.download) q.set("download", "1");
  if (opts.nombre) q.set("nombre", opts.nombre);
  return `/api/pdf?${q}`;
}
