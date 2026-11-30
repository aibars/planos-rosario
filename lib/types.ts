/** Nomenclatura catastral ya normalizada (sin ceros a la izquierda; "" = no especificado). */
export interface Nomenclatura {
  seccion: string;
  manzana: string;
  grafico: string;
  subdivision: string;
  subparcela: string;
}

export interface ArchivoPlano {
  nombre: string;
  /** Path relativo del municipio, p.ej. "pl_mens/1953/2808.pdf". */
  path: string;
}

export interface Plano {
  numero: number;
  anio: string;
  tipo: string;
  fechaInscripcion: string;
  profesionales: string[];
  observaciones: string;
  expediente: string;
  carpeta: string;
  catastrales: Nomenclatura[];
  archivos: ArchivoPlano[];
  archivosNoDisponibles: number;
}

export type ParcelaGeometry =
  | { type: "Polygon"; coordinates: number[][][] }
  | { type: "MultiPolygon"; coordinates: number[][][][] };

/** Parcela en GeoJSON, coordenadas WGS84 [lon, lat]. */
export interface ParcelaFeature {
  type: "Feature";
  properties: Nomenclatura & { key: string };
  geometry: ParcelaGeometry;
}

/** Dirección geocodificada por el municipio, en WGS84. */
export interface Direccion {
  nombre: string;
  lat: number;
  lon: number;
}

/** Calle que coincide con lo escrito pero sin altura: sirve para autocompletar el nombre. */
export interface Calle {
  nombre: string;
  /** Nombre para seguir escribiendo (sin el "(ex …)"), p.ej. "Pellegrini Carlos". */
  texto: string;
}

export interface ResultadoDirecciones {
  direcciones: Direccion[];
  calles: Calle[];
}
