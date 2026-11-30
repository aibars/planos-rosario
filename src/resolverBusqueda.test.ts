import { resolverBusqueda } from "./seleccion";
import { feature, nom } from "../test/datos";

const parcelas = [nom("1", "2", "26", "2"), nom("1", "2", "26", "1"), nom("1", "2", "25"), nom("1", "2", "5", "1", "3"), nom("1", "2", "5", "1", "1")].map(feature);

describe("resolverBusqueda", () => {
  it("encuentra la parcela pedida (sin subdivisión → la menor) con bounds", () => {
    const r = resolverBusqueda(nom("1", "2", "26"), parcelas);
    expect(r.seleccion).toEqual(nom("1", "2", "26", "1"));
    expect(r.key).toBe("1|2|26|1|");
    expect(r.bounds).not.toBeNull();
    expect(r.aviso).toBeNull();
  });

  it("respeta la subparcela pedida", () => {
    expect(resolverBusqueda(nom("1", "2", "5", "1", "3"), parcelas).key).toBe("1|2|5|1|3");
  });

  it("sin gráfico: vista de manzana, encuadre de la manzana, sin aviso", () => {
    const r = resolverBusqueda(nom("1", "2", ""), parcelas);
    expect(r.seleccion).toEqual(nom("1", "2", ""));
    expect(r.key).toBeNull();
    expect(r.bounds).not.toBeNull();
    expect(r.aviso).toBeNull();
  });

  it("gráfico inexistente: vista de manzana con aviso", () => {
    const r = resolverBusqueda(nom("1", "2", "99"), parcelas);
    expect(r.seleccion).toEqual(nom("1", "2", ""));
    expect(r.aviso).toBe("No se encontró el gráfico 99 en esta manzana");
  });

  it("subdivisión inexistente de un gráfico existente: aviso específico", () => {
    const r = resolverBusqueda(nom("1", "2", "26", "7"), parcelas);
    expect(r.seleccion).toEqual(nom("1", "2", ""));
    expect(r.aviso).toBe("No se encontró la subdivisión 7 del gráfico 26 en esta manzana");
  });

  it("manzana sin parcelas", () => {
    const r = resolverBusqueda(nom("1", "999", "1"), []);
    expect(r.seleccion).toEqual(nom("1", "999", ""));
    expect(r.bounds).toBeNull();
    expect(r.aviso).toBe("No se encontró la manzana 999 de la sección 1");
  });
});
