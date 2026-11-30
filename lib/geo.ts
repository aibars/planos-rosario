import proj4 from "proj4";

/** POSGAR 94 / Argentina 5 (Gauss-Krüger faja 5), el sistema nativo de los servicios del municipio. */
export const EPSG_22185 =
  "+proj=tmerc +lat_0=-90 +lon_0=-60 +k=1 +x_0=5500000 +y_0=0 +ellps=WGS84 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs";

const conv = proj4(EPSG_22185, "WGS84");

export function gkToLonLat(p: [number, number]): [number, number] {
  const [lon, lat] = conv.forward(p);
  return [lon, lat];
}

export function lonLatToGk(p: [number, number]): [number, number] {
  const [x, y] = conv.inverse(p);
  return [x, y];
}

export const TILE_M = 500;
export const MAX_TILES = 24;
/** Cubre Rosario con margen: x 5.41–5.46 M, y 6.33–6.38 M. */
export const TILE_RANGE = { tx: [10820, 10920], ty: [12660, 12760] } as const;

export function isTileInRange(tx: number, ty: number): boolean {
  return (
    Number.isInteger(tx) &&
    Number.isInteger(ty) &&
    tx >= TILE_RANGE.tx[0] &&
    tx <= TILE_RANGE.tx[1] &&
    ty >= TILE_RANGE.ty[0] &&
    ty <= TILE_RANGE.ty[1]
  );
}

export function tileBboxGk(tx: number, ty: number): [number, number, number, number] {
  return [tx * TILE_M, ty * TILE_M, (tx + 1) * TILE_M, (ty + 1) * TILE_M];
}

export function tilesForBounds(b: { west: number; south: number; east: number; north: number }): { tx: number; ty: number }[] {
  const corners = [
    lonLatToGk([b.west, b.south]),
    lonLatToGk([b.west, b.north]),
    lonLatToGk([b.east, b.south]),
    lonLatToGk([b.east, b.north]),
  ];
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const tx0 = Math.floor(Math.min(...xs) / TILE_M);
  const tx1 = Math.floor(Math.max(...xs) / TILE_M);
  const ty0 = Math.floor(Math.min(...ys) / TILE_M);
  const ty1 = Math.floor(Math.max(...ys) / TILE_M);
  if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > MAX_TILES) return [];
  const out: { tx: number; ty: number }[] = [];
  for (let tx = tx0; tx <= tx1; tx++)
    for (let ty = ty0; ty <= ty1; ty++) if (isTileInRange(tx, ty)) out.push({ tx, ty });
  return out;
}
