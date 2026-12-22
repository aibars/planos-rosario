import { readSeleccion, writeSeleccion } from "./url";

describe("readSeleccion", () => {
  it("normaliza ceros y espacios", () => {
    expect(readSeleccion("?s=08&m=0186&g=1")).toEqual({
      seccion: "8",
      manzana: "186",
      grafico: "1",
      subdivision: "",
      subparcela: "",
    });
    expect(readSeleccion("?s= 8 &m=186")?.seccion).toBe("8");
  });

  it("la manzana 0 es válida", () => {
    expect(readSeleccion("?s=7&m=0&g=33")).toMatchObject({ seccion: "7", manzana: "0", grafico: "33" });
  });

  it("null si falta sección o manzana", () => {
    expect(readSeleccion("?s=8")).toBeNull();
    expect(readSeleccion("")).toBeNull();
    expect(readSeleccion("?s=0&m=1")).toBeNull();
  });

  it("lee subdivisión y subparcela", () => {
    expect(readSeleccion("?s=1&m=2&g=26&sd=02&sp=3")).toMatchObject({ grafico: "26", subdivision: "2", subparcela: "3" });
  });
});

describe("writeSeleccion", () => {
  it("omite vacíos", () => {
    expect(writeSeleccion({ seccion: "8", manzana: "186", grafico: "1", subdivision: "", subparcela: "" })).toBe(
      "?s=8&m=186&g=1",
    );
    expect(writeSeleccion({ seccion: "1", manzana: "2", grafico: "26", subdivision: "1" })).toBe("?s=1&m=2&g=26&sd=1");
  });

  it("ida y vuelta", () => {
    const n = { seccion: "1", manzana: "2", grafico: "26", subdivision: "1", subparcela: "" };
    expect(readSeleccion(writeSeleccion(n))).toEqual(n);
  });
});
