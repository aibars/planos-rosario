import { archivosPdfjs } from "./pdfjsAssets";

describe("archivosPdfjs", () => {
  const publicados = archivosPdfjs().map((a) => a.publicado);

  it("incluye el decodificador JBIG2 que usan los planos escaneados", () => {
    expect(publicados).toContain("pdfjs/wasm/jbig2.wasm");
    expect(publicados).toContain("pdfjs/wasm/openjpeg.wasm");
  });

  it("incluye fuentes estándar y perfiles ICC, sin licencias", () => {
    expect(publicados.some((p) => p.startsWith("pdfjs/standard_fonts/"))).toBe(true);
    expect(publicados.some((p) => p.startsWith("pdfjs/iccs/"))).toBe(true);
    expect(publicados.some((p) => p.includes("LICENSE"))).toBe(false);
  });
});
