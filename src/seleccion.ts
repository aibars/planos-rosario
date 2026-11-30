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

/** Parcela que corresponde a gráfico (+ subdivisión / subparcela opcionales); si faltan, la de menor número. */
export function elegirParcela(
  parcelas: ParcelaFeature[],
  q: Pick<Nomenclatura, "grafico" | "subdivision"> & { subparcela?: string },
): ParcelaFeature | null {
  if (!q.grafico) return null;
  const num = (v: string) => Number(v) || 0;
  const candidatas = parcelas
    .filter(
      (f) =>
        f.properties.grafico === q.grafico &&
        (!q.subdivision || f.properties.subdivision === q.subdivision) &&
        (!q.subparcela || f.properties.subparcela === q.subparcela),
    )
    .sort(
      (a, b) =>
        num(a.properties.subdivision) - num(b.properties.subdivision) ||
        num(a.properties.subparcela) - num(b.properties.subparcela),
    );
  return candidatas[0] ?? null;
}

export interface ResultadoBusqueda {
  /** Nomenclatura a mostrar en el panel (parcela encontrada, o la manzana sin gráfico). */
  seleccion: Nomenclatura;
  key: string | null;
  bounds: Bounds | null;
  aviso: string | null;
}

/** Resuelve una búsqueda por nomenclatura contra las parcelas de su manzana. */
export function resolverBusqueda(pedido: Nomenclatura, parcelas: ParcelaFeature[]): ResultadoBusqueda {
  const manzana: Nomenclatura = { ...pedido, grafico: "", subdivision: "", subparcela: "" };
  if (parcelas.length === 0)
    return {
      seleccion: manzana,
      key: null,
      bounds: null,
      aviso: `No se encontró la manzana ${pedido.manzana} de la sección ${pedido.seccion}`,
    };
  const p = elegirParcela(parcelas, pedido);
  if (p) {
    const { key, ...n } = p.properties;
    return { seleccion: n, key, bounds: boundsDe([p]), aviso: null };
  }
  let aviso: string | null = null;
  if (pedido.grafico) {
    const graficoExiste = parcelas.some((f) => f.properties.grafico === pedido.grafico);
    aviso =
      graficoExiste && pedido.subdivision
        ? `No se encontró la subdivisión ${pedido.subdivision} del gráfico ${pedido.grafico} en esta manzana`
        : `No se encontró el gráfico ${pedido.grafico} en esta manzana`;
  }
  return { seleccion: manzana, key: null, bounds: boundsDe(parcelas), aviso };
}
