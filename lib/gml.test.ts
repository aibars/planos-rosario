import { readFileSync } from "node:fs";
import { parseParcelasGml } from "./gml";

const fixture = readFileSync(new URL("../test/fixtures/parcelas-1-2.gml", import.meta.url), "latin1");

const wrap = (members: string) => `<?xml version='1.0' encoding="ISO-8859-1" ?>
<wfs:FeatureCollection xmlns:ms="http://mapserver.gis.umn.edu/mapserver" xmlns:wfs="http://www.opengis.net/wfs" xmlns:gml="http://www.opengis.net/gml">
${members}
</wfs:FeatureCollection>`;

const member = (g: string, geom: string, sd = "0", mz = "186") => `<gml:featureMember><ms:Parcelas>
<ms:msGeometry>${geom}</ms:msGeometry>
<ms:SECCION>8</ms:SECCION><ms:MANZANA>${mz}</ms:MANZANA><ms:GRAFICO>${g}</ms:GRAFICO><ms:SD>${sd}</ms:SD><ms:SP>0</ms:SP>
</ms:Parcelas></gml:featureMember>`;

const ring = (pts: string) => `<gml:LinearRing><gml:coordinates>${pts}</gml:coordinates></gml:LinearRing>`;
const R1 = "5438495.83,6355586.52 5438497.89,6355596.58 5438502.56,6355609.22 5438495.83,6355586.52";
const R2 = "5438496.0,6355590.0 5438497.0,6355591.0 5438497.0,6355590.0 5438496.0,6355590.0";

describe("parseParcelasGml", () => {
  const feats = parseParcelasGml(fixture);

  it("lee todas las parcelas reales de Sec 1 - Mz 2 salvo las de gráfico 0", () => {
    expect(feats.length).toBeGreaterThan(30);
    for (const f of feats) {
      expect(f.properties.seccion).toBe("1");
      expect(f.properties.manzana).toBe("2");
      expect(f.properties.grafico).not.toBe("");
    }
    const keys = feats.map((f) => f.properties.key);
    expect(keys).toContain("1|2|26|1|");
    expect(keys).toContain("1|2|26|2|");
  });

  it("anillos cerrados y en WGS84 dentro de Rosario", () => {
    for (const f of feats) {
      const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
      for (const poly of polys)
        for (const r of poly) {
          expect(r[0]).toEqual(r[r.length - 1]);
          for (const [lon, lat] of r) {
            expect(lon).toBeGreaterThan(-61);
            expect(lon).toBeLessThan(-60);
            expect(lat).toBeGreaterThan(-34);
            expect(lat).toBeLessThan(-32);
          }
        }
    }
  });

  it("un solo featureMember", () => {
    const xml = wrap(member("1", `<gml:Polygon><gml:outerBoundaryIs>${ring(R1)}</gml:outerBoundaryIs></gml:Polygon>`));
    const out = parseParcelasGml(xml);
    expect(out).toHaveLength(1);
    expect(out[0].properties).toEqual({
      seccion: "8",
      manzana: "186",
      grafico: "1",
      subdivision: "",
      subparcela: "",
      key: "8|186|1||",
    });
    expect(out[0].geometry.type).toBe("Polygon");
  });

  it("polígono con agujero", () => {
    const xml = wrap(
      member(
        "1",
        `<gml:Polygon><gml:outerBoundaryIs>${ring(R1)}</gml:outerBoundaryIs><gml:innerBoundaryIs>${ring(R2)}</gml:innerBoundaryIs></gml:Polygon>`,
      ),
    );
    const [f] = parseParcelasGml(xml);
    expect(f.geometry.type).toBe("Polygon");
    expect((f.geometry.coordinates as number[][][]).length).toBe(2);
  });

  it("MultiPolygon", () => {
    const poly = `<gml:polygonMember><gml:Polygon><gml:outerBoundaryIs>${ring(R1)}</gml:outerBoundaryIs></gml:Polygon></gml:polygonMember>`;
    const [f] = parseParcelasGml(wrap(member("2", `<gml:MultiPolygon>${poly}${poly}</gml:MultiPolygon>`, "3")));
    expect(f.geometry.type).toBe("MultiPolygon");
    expect((f.geometry.coordinates as number[][][][]).length).toBe(2);
    expect(f.properties.subdivision).toBe("3");
  });

  it("conserva la manzana 0 (Sec 7 - Mz 0 existe)", () => {
    const xml = wrap(member("33", `<gml:Polygon><gml:outerBoundaryIs>${ring(R1)}</gml:outerBoundaryIs></gml:Polygon>`, "0", "0"));
    const [f] = parseParcelasGml(xml);
    expect(f.properties.manzana).toBe("0");
    expect(f.properties.key).toBe("8|0|33||");
  });

  it("excluye gráfico 0 y tolera colección vacía", () => {
    expect(parseParcelasGml(wrap(member("0", `<gml:Polygon><gml:outerBoundaryIs>${ring(R1)}</gml:outerBoundaryIs></gml:Polygon>`)))).toEqual([]);
    expect(parseParcelasGml(wrap(""))).toEqual([]);
  });
});
