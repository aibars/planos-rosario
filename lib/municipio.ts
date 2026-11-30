export const BASE = "https://infomapa.rosario.gov.ar";
/** Backend alternativo: el balanceador de infomapa a veces deriva a nodos que responden 404 (visto con PDFs). */
export const BASE_ALT = "https://wgis2.rosario.gov.ar";
export const HOSTS = [BASE, BASE_ALT] as const;
export const UA = "planos-rosario/1.0 (proyecto personal)";
