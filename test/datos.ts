import type { Nomenclatura, ParcelaFeature, Plano } from "../lib/types";
import { parcelaKey } from "../lib/catastro";

export const nom = (s: string, m: string, g: string, sd = "", sp = ""): Nomenclatura => ({
  seccion: s,
  manzana: m,
  grafico: g,
  subdivision: sd,
  subparcela: sp,
});

export const plano = (numero: number, catastrales: Nomenclatura[], over: Partial<Plano> = {}): Plano => ({
  numero,
  anio: "1953",
  tipo: "MENSURA",
  fechaInscripcion: "20/11/1953",
  profesionales: ["DRAB FRANCISCO"],
  observaciones: "",
  expediente: "",
  carpeta: "",
  catastrales,
  archivos: [{ nombre: "1", path: `pl_mens/1953/${numero}.pdf` }],
  archivosNoDisponibles: 0,
  ...over,
});

export const feature = (n: Nomenclatura): ParcelaFeature => ({
  type: "Feature",
  properties: { ...n, key: parcelaKey(n) },
  geometry: { type: "Polygon", coordinates: [[[-60.64, -32.95], [-60.639, -32.95], [-60.639, -32.949], [-60.64, -32.95]]] },
});
