import type { Plugin } from "vite";
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

/**
 * pdf.js carga aparte, por URL, los decodificadores wasm (JBIG2, JPEG 2000,
 * perfiles de color), las fuentes estándar y los perfiles ICC. Muchos planos
 * escaneados vienen en JBIG2: sin el wasm la hoja queda en blanco.
 * Este plugin los sirve en `/pdfjs/<carpeta>/` en desarrollo y los copia al build.
 */

export const PDFJS_BASE = "pdfjs/";
const CARPETAS = ["wasm", "standard_fonts", "iccs"] as const;

const MIME: Record<string, string> = {
  ".wasm": "application/wasm",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".pfb": "application/octet-stream",
  ".icc": "application/vnd.iccprofile",
};

function raizPdfjs(): string {
  const require = createRequire(import.meta.url);
  return path.dirname(require.resolve("pdfjs-dist/package.json"));
}

/** Archivos publicables: los de las carpetas de pdf.js, sin licencias ni subcarpetas. */
export function archivosPdfjs(raiz = raizPdfjs()): { publicado: string; origen: string }[] {
  return CARPETAS.flatMap((carpeta) =>
    readdirSync(path.join(raiz, carpeta))
      .filter((f) => !f.startsWith("LICENSE") && statSync(path.join(raiz, carpeta, f)).isFile())
      .map((f) => ({ publicado: `${PDFJS_BASE}${carpeta}/${f}`, origen: path.join(raiz, carpeta, f) })),
  );
}

export function pdfjsAssets(): Plugin {
  return {
    name: "pdfjs-assets",
    configureServer(server) {
      const raiz = raizPdfjs();
      server.middlewares.use((req, res, next) => {
        const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
        const m = /^\/pdfjs\/([a-z_]+)\/([A-Za-z0-9_.-]+)$/.exec(pathname);
        if (!m || !(CARPETAS as readonly string[]).includes(m[1])) return next();
        const archivo = path.join(raiz, m[1], m[2]);
        if (!existsSync(archivo)) return next();
        res.setHeader("content-type", MIME[path.extname(archivo)] ?? "application/octet-stream");
        createReadStream(archivo).pipe(res);
      });
    },
    generateBundle() {
      for (const { publicado, origen } of archivosPdfjs()) {
        this.emitFile({ type: "asset", fileName: publicado, source: readFileSync(origen) });
      }
    },
  };
}
