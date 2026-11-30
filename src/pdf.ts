import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

export type DocumentoPdf = Pick<PDFDocumentProxy, "numPages" | "getPage">;
export type PaginaPdf = Pick<PDFPageProxy, "getViewport" | "render">;

export interface CargaPdf {
  promise: Promise<DocumentoPdf>;
  cancelar: () => void;
}

/**
 * Abre un PDF con pdf.js. La librería se importa recién acá, así no pesa en la
 * carga inicial de la app. `cancelar` corta la descarga y libera el documento.
 */
export function cargarPdf(url: string): CargaPdf {
  let cancelado = false;
  let destruir: (() => void) | null = null;
  const promise = (async () => {
    const pdfjs = await import("pdfjs-dist");
    if (cancelado) throw new Error("Carga cancelada");
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    // Recursos que sirve dev/pdfjsAssets.ts: sin el wasm, los escaneos JBIG2 quedan en blanco.
    const base = `${import.meta.env.BASE_URL}pdfjs/`;
    const tarea = pdfjs.getDocument({
      url,
      wasmUrl: `${base}wasm/`,
      standardFontDataUrl: `${base}standard_fonts/`,
      iccUrl: `${base}iccs/`,
    });
    destruir = () => void tarea.destroy();
    return tarea.promise;
  })();
  return {
    promise,
    cancelar: () => {
      cancelado = true;
      destruir?.();
    },
  };
}
