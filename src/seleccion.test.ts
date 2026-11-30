import { boundsDe, elegirParcela } from "./seleccion";
import { feature, nom } from "../test/datos";

describe("boundsDe", () => {
  it("bounds [[sur,oeste],[norte,este]] de varias parcelas", () => {
    const b = boundsDe([feature(nom("1", "2", "1"))]);
    expect(b).toEqual([
      [-32.95, -60.64],
      [-32.949, -60.639],
    ]);
  });
  it("null sin parcelas", () => {
    expect(boundsDe([])).toBeNull();
  });
});

describe("elegirParcela", () => {
  const parcelas = [nom("1", "2", "26", "2"), nom("1", "2", "26", "1"), nom("1", "2", "25")].map(feature);

  it("sin subdivisión elige la menor", () => {
    expect(elegirParcela(parcelas, { grafico: "26", subdivision: "" })?.properties.key).toBe("1|2|26|1|");
  });
  it("con subdivisión elige exacta", () => {
    expect(elegirParcela(parcelas, { grafico: "26", subdivision: "2" })?.properties.key).toBe("1|2|26|2|");
  });
  it("gráfico inexistente o vacío → null", () => {
    expect(elegirParcela(parcelas, { grafico: "99", subdivision: "" })).toBeNull();
    expect(elegirParcela(parcelas, { grafico: "", subdivision: "" })).toBeNull();
  });
});
