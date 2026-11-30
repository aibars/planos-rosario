import { combinar, coincide, nombreLegible, normalizarCalles, normalizarDirecciones, terminoCalle } from "./direcciones";
import { FormatoMunicipioError } from "./planos";

const punto = (name: string, x = 5439793.94, y = 6355103.56) => ({
  type: "Feature",
  properties: { name, subtipo: "DIRECCIÓN" },
  geometry: { type: "Point", coordinates: [x, y] },
});
const sinPunto = (name: string) => ({ type: "Feature", properties: { name, subtipo: "CALLE" }, geometry: null });
const calle = (nombre: string, exCalleNombre = "") => ({ nombre, nombreAbreviado: "", exCalleNombre, id: 1 });

describe("nombreLegible", () => {
  it.each([
    ["CORDOBA 1500", "Cordoba 1500"],
    ["OROÑO NICASIO  800", "Oroño Nicasio 800"],
    ["CORDOBA y OROÑO NICASIO", "Cordoba y Oroño Nicasio"],
    ["ALVAREZ DR. JUAN 1500 (ex CORDOBA)", "Alvarez Dr. Juan 1500 (ex Cordoba)"],
    ["LA PAZ 300", "La Paz 300"],
    ["DE LOS GRANADEROS  (ex CAMINO A SAN LORENZO)", "De los Granaderos (ex Camino a San Lorenzo)"],
    ["PEREZ JUAN A 1200", "Perez Juan A 1200"],
  ])("%s → %s", (a, b) => expect(nombreLegible(a)).toBe(b));
});

describe("terminoCalle", () => {
  it.each([
    ["pellegr", "pellegr"],
    ["san lorenzo 1234", "san lorenzo"],
    ["cordoba y oro", "oro"],
    ["Córdoba Y  Oroño", "Oroño"],
    ["cordoba y ", ""],
  ])("%s → %s", (a, b) => expect(terminoCalle(a)).toBe(b));
});

describe("normalizarDirecciones", () => {
  it("convierte los puntos de GK faja 5 a WGS84 dentro de Rosario", () => {
    const [d] = normalizarDirecciones({ features: [punto("CORDOBA 1500")] });
    expect(d.nombre).toBe("Cordoba 1500");
    expect(d.lat).toBeCloseTo(-32.946, 2);
    expect(d.lon).toBeCloseTo(-60.646, 2);
  });

  it("descarta las que no tienen ubicación", () => {
    expect(normalizarDirecciones({ features: [sinPunto("CORDOBA"), punto("CORDOBA 1500")] }).map((d) => d.nombre)).toEqual([
      "Cordoba 1500",
    ]);
  });

  it("limita a 8 resultados", () => {
    expect(normalizarDirecciones({ features: Array.from({ length: 12 }, (_, i) => punto(`CALLE ${i}`)) })).toHaveLength(8);
  });

  it("formato inesperado → FormatoMunicipioError", () => {
    expect(() => normalizarDirecciones({})).toThrow(FormatoMunicipioError);
    expect(() => normalizarDirecciones(null)).toThrow(FormatoMunicipioError);
  });
});

describe("coincide", () => {
  it.each([
    ["Cordoba y Oroño Nicasio", "cordoba y oro", true],
    ["Limite del Municipio N-1 (ex Cordoba) y Carrasco Eudoro", "cordoba y oro", false],
    ["Oroño Nicasio 800", "bv oroño 800", true],
    ["Alvarez Dr. Juan 1500 (ex Cordoba)", "córdoba 1500", true],
    ["Pellegrini Carlos", "avenida pellegr", true],
  ])("%s ~ %s → %s", (n, q, r) => expect(coincide(n, q)).toBe(r));
});

describe("normalizarCalles", () => {
  it("arma el nombre con el (ex …) y deja el texto para seguir escribiendo", () => {
    expect(normalizarCalles([calle("PELLEGRINI CARLOS"), calle("AUTOPISTA ERNESTO CHE GUEVARA", "PELLEGRINI")], "pellegr")).toEqual([
      { nombre: "Pellegrini Carlos", texto: "Pellegrini Carlos" },
      { nombre: "Autopista Ernesto Che Guevara (ex Pellegrini)", texto: "Autopista Ernesto Che Guevara" },
    ]);
  });

  it("solo las que empiezan con lo escrito, primero por nombre actual y después por nombre anterior", () => {
    const r = normalizarCalles(
      [calle("VIRASORO GRAL. BENJAMIN"), calle("ARAOZ PEDRO MIGUEL", "SAN LORENZO"), calle("SAN LORENZO"), calle("SAN TELMO")],
      "san lor",
    );
    expect(r.map((c) => c.texto)).toEqual(["San Lorenzo", "Araoz Pedro Miguel"]);
  });

  it("ignora acentos", () => {
    expect(normalizarCalles([calle("DON ORIONE"), calle("OROÑO NICASIO")], "orono").map((c) => c.texto)).toEqual(["Oroño Nicasio"]);
  });

  it("no repite y limita a 6", () => {
    expect(normalizarCalles([calle("CORDOBA"), calle("CORDOBA")], "cor")).toHaveLength(1);
    expect(normalizarCalles(Array.from({ length: 10 }, (_, i) => calle(`CORDOBA ${i}`)), "cor")).toHaveLength(6);
  });

  it("formato inesperado → FormatoMunicipioError", () => {
    expect(() => normalizarCalles({}, "x")).toThrow(FormatoMunicipioError);
  });
});

describe("combinar", () => {
  const d = (nombre: string) => ({ nombre, lat: 0, lon: 0 });
  const c = { nombre: "Oroño Nicasio", texto: "Oroño Nicasio" };
  it("con direcciones que coinciden, solo esas", () => {
    expect(combinar([d("Cordoba y Oroño Nicasio"), d("X y Carrasco Eudoro")], [c], "cordoba y oro")).toEqual({
      direcciones: [d("Cordoba y Oroño Nicasio")],
      calles: [],
    });
  });
  it("sin coincidencias reales, las calles", () => {
    expect(combinar([d("X y Carrasco Eudoro")], [c], "cordoba y oro")).toEqual({ direcciones: [], calles: [c] });
  });
  it("sin calles, lo que haya", () => {
    expect(combinar([d("Oroño Nicasio 800")], [], "bvar oronio 800").direcciones).toHaveLength(1);
  });
});
