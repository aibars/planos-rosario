import type { Nomenclatura, Plano } from "./types";
import {
  normNum,
  normManzana,
  parcelaKey,
  manzanaKey,
  citaParcela,
  planosDeParcela,
  parcelasConPlano,
  otrosPlanosDeManzana,
  formatNomenclatura,
} from "./catastro";

const nom = (s: string, m: string, g: string, sd = "", sp = ""): Nomenclatura => ({
  seccion: s,
  manzana: m,
  grafico: g,
  subdivision: sd,
  subparcela: sp,
});

const plano = (numero: number, catastrales: Nomenclatura[]): Plano => ({
  numero,
  anio: "1950",
  tipo: "MENSURA",
  fechaInscripcion: "",
  profesionales: [],
  observaciones: "",
  expediente: "",
  carpeta: "",
  catastrales,
  archivos: [],
  archivosNoDisponibles: 0,
});

describe("normManzana", () => {
  it.each([
    ["0", "0"],
    ["000", "0"],
    ["0186", "186"],
    [null, ""],
    ["", ""],
  ])("normManzana(%j) = %j", (input, out) => {
    expect(normManzana(input)).toBe(out);
  });
});

describe("normNum", () => {
  it.each([
    ["08", "8"],
    [" 186 ", "186"],
    ["0", ""],
    ["000", ""],
    [null, ""],
    [undefined, ""],
    ["", ""],
    [5, "5"],
    [" 12a ", "12A"],
  ])("normNum(%j) = %j", (input, out) => {
    expect(normNum(input as string | number | null | undefined)).toBe(out);
  });
});

describe("keys", () => {
  it("parcelaKey y manzanaKey", () => {
    expect(parcelaKey(nom("1", "2", "26", "1"))).toBe("1|2|26|1|");
    expect(manzanaKey("8", "186")).toBe("8|186");
  });
});

describe("citaParcela", () => {
  it("misma división coincide", () => {
    expect(citaParcela(nom("1", "2", "26", "1"), nom("1", "2", "26", "1"))).toBe(true);
  });
  it("distinta división no coincide", () => {
    expect(citaParcela(nom("1", "2", "26", "1"), nom("1", "2", "26", "2"))).toBe(false);
  });
  it("plano sin división aplica a todas las subdivisiones", () => {
    expect(citaParcela(nom("1", "2", "29"), nom("1", "2", "29", "1"))).toBe(true);
  });
  it("plano sin gráfico no cita parcelas", () => {
    expect(citaParcela(nom("1", "2", ""), nom("1", "2", "29", "1"))).toBe(false);
  });
  it("distinta manzana no coincide", () => {
    expect(citaParcela(nom("1", "3", "26", "1"), nom("1", "2", "26", "1"))).toBe(false);
  });
  it("la subparcela no filtra", () => {
    expect(citaParcela(nom("1", "2", "26", "1", ""), nom("1", "2", "26", "1", "5"))).toBe(true);
    expect(citaParcela(nom("1", "2", "26", "1", "3"), nom("1", "2", "26", "1", ""))).toBe(true);
  });
});

describe("agrupaciones por manzana", () => {
  const parcelas = [nom("1", "2", "25"), nom("1", "2", "26", "1"), nom("1", "2", "26", "2"), nom("1", "2", "30")];
  const p4014 = plano(4014, [nom("1", "2", "25"), nom("1", "2", "26", "1"), nom("1", "2", "26", "2")]);
  const pViejo = plano(1, [nom("1", "2", "99")]);
  const pSinGrafico = plano(2, [nom("1", "2", "")]);

  it("parcelasConPlano", () => {
    expect(parcelasConPlano(parcelas, [p4014])).toEqual(new Set(["1|2|25||", "1|2|26|1|", "1|2|26|2|"]));
  });

  it("planosDeParcela", () => {
    expect(planosDeParcela(nom("1", "2", "26", "2"), [p4014, pViejo]).map((p) => p.numero)).toEqual([4014]);
    expect(planosDeParcela(nom("1", "2", "30"), [p4014, pViejo])).toEqual([]);
  });

  it("otrosPlanosDeManzana incluye gráficos inexistentes y planos sin gráfico", () => {
    expect(otrosPlanosDeManzana(parcelas, [p4014, pViejo, pSinGrafico]).map((p) => p.numero)).toEqual([1, 2]);
  });
});

describe("formatNomenclatura", () => {
  it("básica", () => {
    expect(formatNomenclatura(nom("8", "186", "1"))).toBe("Sec 8 - Mz 186 - Gr 1");
  });
  it("con subdivisión y subparcela", () => {
    expect(formatNomenclatura(nom("8", "186", "1", "2"))).toBe("Sec 8 - Mz 186 - Gr 1 - Sd 2");
    expect(formatNomenclatura(nom("8", "186", "1", "2", "3"))).toBe("Sec 8 - Mz 186 - Gr 1 - Sd 2 - Sp 3");
  });
  it("parcial", () => {
    expect(formatNomenclatura({ seccion: "8", manzana: "186" })).toBe("Sec 8 - Mz 186");
  });
});
