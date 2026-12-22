import { readFileSync } from "node:fs";
import {
  PDF_PATH_RE,
  pathDesdeRuta,
  normalizarPlanos,
  nombreDescarga,
  FormatoMunicipioError,
} from "./planos";

const fixture = JSON.parse(readFileSync(new URL("../test/fixtures/planos-1-10.json", import.meta.url), "utf8"));
const R = (p: string) => `/emapa/servlets/verArchivo?path=${p}`;

const crudo = (over: Record<string, unknown> = {}) => ({
  imagenes: [{ nombre: "1", ruta: R("pl_mens/1953/2808.pdf") }],
  catastrales: [{ manzana: "2", seccion: "1", grafico: "29", division: "", subDiv: "" }],
  profesionales: ["DRAB FRANCISCO"],
  numero: 2808,
  anio: "1953",
  secuencia: null,
  observaciones: null,
  tipo: "MENSURA Y SUBDIVISION",
  carpeta: null,
  sector: null,
  fechaIns: "20/11/1953",
  expediente: null,
  ...over,
});

describe("pathDesdeRuta", () => {
  it.each([
    "pl_mens/1953/2808.pdf",
    "pl_mens/1954/12345_b.pdf",
    "pl_mens/1990/c_1_2.pdf",
    "pl_mens/1990/C_123.pdf",
    "pl_mens/2001/123_rep1.pdf",
  ])("acepta %s", (p) => {
    expect(pathDesdeRuta(R(p))).toBe(p);
    expect(PDF_PATH_RE.test(p)).toBe(true);
  });

  it.each(["pl_mens/1953/../../etc/passwd", "otra/1953/1.pdf", "pl_mens/1953/1.exe", ""])("rechaza %j", (p) => {
    expect(pathDesdeRuta(R(p))).toBeNull();
  });

  it("rechaza rutas sin path", () => {
    expect(pathDesdeRuta("/raro?x=1")).toBeNull();
    expect(pathDesdeRuta("")).toBeNull();
  });
});

describe("normalizarPlanos", () => {
  it("normaliza el fixture real (Sec 1 - Mz 10)", () => {
    const planos = normalizarPlanos(fixture);
    expect(planos).toHaveLength(fixture.length);
    for (const p of planos) {
      expect(p.catastrales.some((c) => c.seccion === "1" && c.manzana === "10")).toBe(true);
      for (const v of Object.values(p)) expect(v).not.toBeNull();
    }
    expect(planos.some((p) => p.archivos.length > 1)).toBe(true);
  });

  it("ordena por año desc y luego número desc", () => {
    const planos = normalizarPlanos([
      crudo({ numero: 1, anio: "1950" }),
      crudo({ numero: 3, anio: "1960" }),
      crudo({ numero: 2, anio: "1960" }),
    ]);
    expect(planos.map((p) => p.numero)).toEqual([3, 2, 1]);
  });

  it("mapea campos y nulls", () => {
    const [p] = normalizarPlanos([crudo({ catastrales: [{ seccion: "01", manzana: "002", grafico: "26", division: "1", subDiv: "0" }] })]);
    expect(p.fechaInscripcion).toBe("20/11/1953");
    expect(p.observaciones).toBe("");
    expect(p.catastrales[0]).toEqual({ seccion: "1", manzana: "2", grafico: "26", subdivision: "1", subparcela: "" });
    expect(p.archivos).toEqual([{ nombre: "1", path: "pl_mens/1953/2808.pdf" }]);
  });

  it("conserva la manzana 0", () => {
    const [p] = normalizarPlanos([crudo({ catastrales: [{ seccion: "7", manzana: "0", grafico: "20", division: "3", subDiv: "" }] })]);
    expect(p.catastrales[0]).toMatchObject({ seccion: "7", manzana: "0", grafico: "20" });
  });

  it("cuenta archivos con ruta inválida como no disponibles", () => {
    const [p] = normalizarPlanos([crudo({ imagenes: [{ nombre: "1", ruta: "/raro?x=1" }] })]);
    expect(p.archivos).toEqual([]);
    expect(p.archivosNoDisponibles).toBe(1);
  });

  it("filtra profesional no informado", () => {
    const [p] = normalizarPlanos([crudo({ profesionales: ["*NO INFORMADO"] })]);
    expect(p.profesionales).toEqual([]);
  });

  it("acepta lista vacía y rechaza formatos inesperados", () => {
    expect(normalizarPlanos([])).toEqual([]);
    expect(() => normalizarPlanos("<html>error</html>")).toThrow(FormatoMunicipioError);
    expect(() => normalizarPlanos({ a: 1 })).toThrow(FormatoMunicipioError);
  });
});

describe("nombreDescarga", () => {
  it("un solo archivo", () => {
    const [p] = normalizarPlanos([crudo()]);
    expect(nombreDescarga(p, p.archivos[0])).toBe("plano-mensura-2808-1953.pdf");
  });

  it("varios archivos no colisionan", () => {
    const [p] = normalizarPlanos([
      crudo({
        imagenes: [
          { nombre: "1", ruta: R("pl_mens/1953/2808_a.pdf") },
          { nombre: "2", ruta: R("pl_mens/1953/2808_b.pdf") },
        ],
      }),
    ]);
    const nombres = p.archivos.map((a) => nombreDescarga(p, a));
    expect(nombres).toEqual(["plano-mensura-2808-1953-1.pdf", "plano-mensura-2808-1953-2.pdf"]);
  });

  it("sólo caracteres seguros", () => {
    const [p] = normalizarPlanos([crudo({ anio: "19 53/x", imagenes: [{ nombre: "1", ruta: R("pl_mens/1953/2808.pdf") }] })]);
    expect(nombreDescarga(p, p.archivos[0])).toMatch(/^[A-Za-z0-9_.-]+$/);
  });
});
