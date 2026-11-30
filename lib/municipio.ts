export const BASE = "https://infomapa.rosario.gov.ar";
/** Backend alternativo: el balanceador de infomapa a veces deriva a nodos que responden 404 (visto con PDFs). */
export const BASE_ALT = "https://wgis2.rosario.gov.ar";
export const HOSTS = [BASE, BASE_ALT] as const;
/** Geocodificador de direcciones que usa infomapa (coordenadas en EPSG:22185). */
export const UBICACIONES = "https://ws.rosario.gob.ar/ubicaciones/public";
export const UA = "planos-rosario/1.0 (proyecto personal)";
const TIMEOUT_MS = 15000;

export class MunicipioError extends Error {
  status: 502 | 504;
  constructor(msg: string, status: 502 | 504 = 502) {
    super(msg);
    this.name = "MunicipioError";
    this.status = status;
  }
}

const esTimeout = (e: unknown) => e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");

/**
 * Llama al municipio probando cada host en orden. Pasa al siguiente ante error de red,
 * timeout, status >= 400 o content-type inesperado.
 */
async function pedir(
  pathAndQuery: string,
  init: RequestInit,
  contentType: string,
  hosts: readonly string[] = HOSTS,
): Promise<Response> {
  let ultimo: MunicipioError = new MunicipioError("El municipio no respondió");
  for (const host of hosts) {
    try {
      const r = await fetch(`${host}${pathAndQuery}`, {
        ...init,
        headers: { "User-Agent": UA, ...(init.headers as Record<string, string> | undefined) },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const ct = r.headers.get("content-type") ?? "";
      if (r.ok && ct.includes(contentType)) return r;
      await r.body?.cancel();
      ultimo = new MunicipioError(`El municipio respondió ${r.status} (${ct || "sin tipo"})`);
    } catch (e) {
      ultimo = esTimeout(e)
        ? new MunicipioError("El municipio tardó demasiado en responder", 504)
        : new MunicipioError("No se pudo conectar con el municipio");
    }
  }
  throw ultimo;
}

const WFS = "/wms/planobase?SERVICE=WFS&VERSION=1.0.0&REQUEST=GetFeature&TYPENAME=Parcelas";

export async function wfsPorBbox(bbox: [number, number, number, number]): Promise<string> {
  const r = await pedir(`${WFS}&BBOX=${bbox.join(",")}`, {}, "xml");
  return r.text();
}

export async function wfsPorManzana(seccion: string, manzana: string): Promise<string> {
  const eq = (prop: string, v: string) =>
    `<PropertyIsEqualTo><PropertyName>${prop}</PropertyName><Literal>${v}</Literal></PropertyIsEqualTo>`;
  const filter = `<Filter><And>${eq("SECCION", seccion)}${eq("MANZANA", manzana)}</And></Filter>`;
  const r = await pedir(`${WFS}&FILTER=${encodeURIComponent(filter)}`, {}, "xml");
  return r.text();
}

export async function buscarPlanos(seccion: string, manzana: string): Promise<unknown> {
  const body = new URLSearchParams({ seccion, manzana, grafico: "", division: "", subDiv: "" }).toString();
  const r = await pedir(
    "/emapa/planos/mensura/buscarPorCatastral.htm",
    { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body },
    "json",
  );
  try {
    return JSON.parse(await r.text());
  } catch {
    throw new MunicipioError("Respuesta inválida del municipio");
  }
}

export async function descargarPdf(path: string): Promise<Response> {
  return pedir(`/emapa/servlets/verArchivo?path=${encodeURIComponent(path)}`, {}, "application/pdf");
}

async function ubicaciones(path: string, term: string): Promise<unknown> {
  const r = await pedir(`${path}?${new URLSearchParams({ term })}`, {}, "json", [UBICACIONES]);
  try {
    return JSON.parse(await r.text());
  } catch {
    throw new MunicipioError("Respuesta inválida del municipio");
  }
}

/** Direcciones y esquinas con ubicación. Solo coincide con palabras completas ("pellegr" no encuentra nada). */
export const buscarDirecciones = (term: string) => ubicaciones("/geojson/direcciones", term);

/** Calles por nombre parcial ("pellegr" → Pellegrini Carlos), sin ubicación: sirve para autocompletar. */
export const buscarCalles = (term: string) => ubicaciones("/calles", term);
