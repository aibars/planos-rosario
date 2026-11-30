import type { Nomenclatura, ParcelaFeature } from "../lib/types";

export type Bounds = [[number, number], [number, number]];

/** Bounds Leaflet ([[lat, lon] SO, [lat, lon] NE]) que contienen todas las parcelas. */
export function boundsDe(feats: ParcelaFeature[]): Bounds | null {
  let s = Infinity, w = Infinity, n = -Infinity, e = -Infinity;
  for (const f of feats) {
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys)
      for (const [lon, lat] of poly[0] ?? []) {
        s = Math.min(s, lat);
        n = Math.max(n, lat);
        w = Math.min(w, lon);
        e = Math.max(e, lon);
      }
  }
  return Number.isFinite(s) ? [[s, w], [n, e]] : null;
}

/** Parcela que corresponde a gráfico (+ subdivisión opcional); sin subdivisión, la de menor número. */
export function elegirParcela(
  parcelas: ParcelaFeature[],
  q: Pick<Nomenclatura, "grafico" | "subdivision">,
): ParcelaFeature | null {
  if (!q.grafico) return null;
  const candidatas = parcelas
    .filter((f) => f.properties.grafico === q.grafico && (!q.subdivision || f.properties.subdivision === q.subdivision))
    .sort((a, b) => (Number(a.properties.subdivision) || 0) - (Number(b.properties.subdivision) || 0));
  return candidatas[0] ?? null;
}
