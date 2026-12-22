import type { ArchivoPlano, Nomenclatura, Plano } from "./types.js";
import { normManzana, normNum } from "./catastro.js";

/** Paths de PDF de planos de mensura que aceptamos servir (visto: 2808.pdf, 2808_a.pdf, c_1_2.pdf, 123_rep1.pdf). */
export const PDF_PATH_RE = /^pl_mens\/\d{1,4}\/[A-Za-z0-9_]{1,40}\.pdf$/;

export class FormatoMunicipioError extends Error {
  constructor(msg = "Respuesta inesperada del municipio") {
    super(msg);
    this.name = "FormatoMunicipioError";
  }
}

export function pathDesdeRuta(ruta: string): string | null {
  if (!ruta) return null;
  let path: string | null;
  try {
    path = new URL(ruta, "http://x").searchParams.get("path");
  } catch {
    return null;
  }
  return path && PDF_PATH_RE.test(path) ? path : null;
}

const str = (v: unknown): string => (v === null || v === undefined ? "" : String(v).trim());

interface Crudo {
  numero?: unknown;
  anio?: unknown;
  tipo?: unknown;
  fechaIns?: unknown;
  profesionales?: unknown;
  observaciones?: unknown;
  expediente?: unknown;
  carpeta?: unknown;
  catastrales?: unknown;
  imagenes?: unknown;
}

function catastral(c: Record<string, unknown>): Nomenclatura {
  return {
    seccion: normNum(str(c.seccion)),
    manzana: normManzana(str(c.manzana)),
    grafico: normNum(str(c.grafico)),
    subdivision: normNum(str(c.division)),
    subparcela: normNum(str(c.subDiv)),
  };
}

function plano(raw: Crudo): Plano {
  const archivos: ArchivoPlano[] = [];
  let archivosNoDisponibles = 0;
  for (const img of Array.isArray(raw.imagenes) ? raw.imagenes : []) {
    const path = pathDesdeRuta(str((img as Record<string, unknown>)?.ruta));
    if (path) archivos.push({ nombre: str((img as Record<string, unknown>).nombre) || String(archivos.length + 1), path });
    else archivosNoDisponibles++;
  }
  return {
    numero: Number(raw.numero) || 0,
    anio: str(raw.anio),
    tipo: str(raw.tipo),
    fechaInscripcion: str(raw.fechaIns),
    profesionales: (Array.isArray(raw.profesionales) ? raw.profesionales : [])
      .map(str)
      .filter((p) => p && p !== "*NO INFORMADO"),
    observaciones: str(raw.observaciones),
    expediente: str(raw.expediente),
    carpeta: str(raw.carpeta),
    catastrales: (Array.isArray(raw.catastrales) ? raw.catastrales : []).map((c) => catastral(c as Record<string, unknown>)),
    archivos,
    archivosNoDisponibles,
  };
}

export function normalizarPlanos(raw: unknown): Plano[] {
  if (!Array.isArray(raw)) throw new FormatoMunicipioError();
  return raw
    .map((r) => plano((r ?? {}) as Crudo))
    .sort((a, b) => (Number(b.anio) || 0) - (Number(a.anio) || 0) || b.numero - a.numero);
}

export function nombreDescarga(p: Plano, a: ArchivoPlano): string {
  const partes = ["plano-mensura", String(p.numero), p.anio];
  if (p.archivos.length > 1) partes.push(a.nombre);
  const base = partes
    .filter(Boolean)
    .join("-")
    .replace(/[^A-Za-z0-9_.-]+/g, "_");
  return `${base}.pdf`;
}
