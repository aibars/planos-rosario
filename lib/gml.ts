import { XMLParser } from "fast-xml-parser";
import type { ParcelaFeature, ParcelaGeometry } from "./types.js";
import { normManzana, normNum, parcelaKey } from "./catastro.js";
import { gkToLonLat } from "./geo.js";

const parser = new XMLParser({
  removeNSPrefix: true,
  ignoreAttributes: true,
  parseTagValue: false,
  isArray: (name) =>
    ["featureMember", "polygonMember", "innerBoundaryIs"].includes(name),
});

type Node = Record<string, unknown>;
const asArray = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

function ringCoords(ringNode: unknown): number[][] {
  const lr = (ringNode as Node)?.LinearRing as Node | undefined;
  const text = String(lr?.coordinates ?? "").trim();
  if (!text) return [];
  const pts = text.split(/\s+/).map((pair) => {
    const [x, y] = pair.split(",").map(Number);
    return gkToLonLat([x, y]);
  });
  const [f, l] = [pts[0], pts[pts.length - 1]];
  if (f[0] !== l[0] || f[1] !== l[1]) pts.push([...f] as [number, number]);
  return pts;
}

function polygon(p: Node): number[][][] {
  const outer = ringCoords(p.outerBoundaryIs);
  if (outer.length === 0) return [];
  const inners = asArray(p.innerBoundaryIs as unknown[]).map(ringCoords).filter((r) => r.length > 0);
  return [outer, ...inners];
}

function geometry(g: Node | undefined): ParcelaGeometry | null {
  if (!g) return null;
  if (g.Polygon) {
    const c = polygon(g.Polygon as Node);
    return c.length ? { type: "Polygon", coordinates: c } : null;
  }
  if (g.MultiPolygon) {
    const polys = asArray((g.MultiPolygon as Node).polygonMember as Node[])
      .map((pm) => polygon((pm.Polygon ?? {}) as Node))
      .filter((c) => c.length > 0);
    return polys.length ? { type: "MultiPolygon", coordinates: polys } : null;
  }
  return null;
}

export function parseParcelasGml(xml: string): ParcelaFeature[] {
  const doc = parser.parse(xml) as Node;
  const fc = (doc.FeatureCollection ?? {}) as Node;
  const out: ParcelaFeature[] = [];
  for (const fm of asArray(fc.featureMember as Node[])) {
    const p = (fm?.Parcelas ?? null) as Node | null;
    if (!p) continue;
    const n = {
      seccion: normNum(p.SECCION as string),
      manzana: normManzana(p.MANZANA as string),
      grafico: normNum(p.GRAFICO as string),
      subdivision: normNum(p.SD as string),
      subparcela: normNum(p.SP as string),
    };
    if (n.grafico === "") continue;
    const geom = geometry(p.msGeometry as Node | undefined);
    if (!geom) continue;
    out.push({ type: "Feature", properties: { ...n, key: parcelaKey(n) }, geometry: geom });
  }
  return out;
}
