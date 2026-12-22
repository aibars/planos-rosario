import { useEffect, useRef, useState } from "react";
import type { ArchivoPlano, Plano } from "../../lib/types";
import { nombreDescarga } from "../../lib/planos";
import { pdfUrl } from "../api";
import { cargarPdf, type DocumentoPdf } from "../pdf";
import Icono from "./Icono";
import { track } from "../analytics";

interface Props {
  plano: Plano;
  archivo: ArchivoPlano;
  onClose: () => void;
}

/** Niveles de zoom relativos a "ajustar al ancho". */
const ZOOMS = [1, 1.5, 2, 3, 4];
/** Tope de píxeles por canvas: por encima, Safari en iOS deja el canvas en blanco. */
const MAX_PIXELES = 16_000_000;

type Estado = { tipo: "cargando" } | { tipo: "listo"; doc: DocumentoPdf } | { tipo: "error" };

export default function PdfViewer({ plano, archivo, onClose }: Props) {
  const cerrar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f);
    cerrar.current?.focus();
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);

  const url = pdfUrl(archivo.path);
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  useEffect(() => {
    setEstado({ tipo: "cargando" });
    const carga = cargarPdf(url);
    let vivo = true;
    carga.promise.then(
      (doc) => vivo && setEstado({ tipo: "listo", doc }),
      () => vivo && setEstado({ tipo: "error" }),
    );
    return () => {
      vivo = false;
      carga.cancelar();
    };
  }, [url]);

  const hojas = useRef<HTMLDivElement>(null);
  const [anchoDisponible, setAnchoDisponible] = useState(0);
  useEffect(() => {
    const el = hojas.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver(([e]) => {
      const w = Math.floor(e.contentRect.width);
      setAnchoDisponible((prev) => (Math.abs(prev - w) > 1 ? w : prev));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const [zoom, setZoom] = useState(0);
  useEffect(() => setZoom(0), [url]);
  const ancho = Math.floor(anchoDisponible * ZOOMS[zoom]);

  const titulo = `Plano Nº ${plano.numero}`;
  const varios = plano.archivos.length > 1;
  const hoja = varios ? ` - hoja ${plano.archivos.indexOf(archivo) + 1} de ${plano.archivos.length}` : "";

  return (
    <div className="visor-fondo" onClick={onClose}>
      <div className="visor" role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <header className="visor-barra">
          <h2 className="visor-titulo">
            {titulo}
            {plano.anio && <span className="visor-anio"> ({plano.anio}){hoja}</span>}
          </h2>
          <div className="visor-acciones">
            <div className="visor-zoom" role="group" aria-label="Zoom">
              <button type="button" className="boton-icono" onClick={() => setZoom((z) => z - 1)} disabled={zoom === 0} aria-label="Alejar">
                <Icono nombre="menos" />
              </button>
              <button type="button" className="boton-icono visor-zoom-nivel" onClick={() => setZoom(0)} disabled={zoom === 0} aria-label="Ajustar al ancho">
                {Math.round(ZOOMS[zoom] * 100)}%
              </button>
              <button type="button" className="boton-icono" onClick={() => setZoom((z) => z + 1)} disabled={zoom === ZOOMS.length - 1} aria-label="Acercar">
                <Icono nombre="mas" />
              </button>
            </div>
            <a className="boton" href={url} target="_blank" rel="noopener" onClick={() => track("plano_abierto_en_pestana", { numero: plano.numero, anio: plano.anio })}>
              Abrir en pestaña nueva
            </a>
            <a
              className="boton boton-primario"
              href={pdfUrl(archivo.path, { download: true, nombre: nombreDescarga(plano, archivo) })}
              onClick={() => track("plano_descargado", { numero: plano.numero, anio: plano.anio })}
            >
              Descargar
            </a>
            <button ref={cerrar} type="button" className="boton-icono" onClick={onClose} aria-label="Cerrar visor">
              <Icono nombre="cerrar" />
            </button>
          </div>
        </header>
        <div className="visor-pdf" ref={hojas}>
          {estado.tipo === "cargando" && (
            <p className="visor-aviso" role="status">
              Cargando plano…
            </p>
          )}
          {estado.tipo === "error" && (
            <p className="visor-aviso" role="alert">
              No se pudo mostrar el plano. Probá con «Abrir en pestaña nueva» o «Descargar».
            </p>
          )}
          {estado.tipo === "listo" &&
            Array.from({ length: estado.doc.numPages }, (_, i) => (
              <Pagina key={i} doc={estado.doc} numero={i + 1} total={estado.doc.numPages} ancho={ancho} />
            ))}
        </div>
      </div>
    </div>
  );
}

function Pagina({ doc, numero, total, ancho }: { doc: DocumentoPdf; numero: number; total: number; ancho: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (!ancho) return;
    let vivo = true;
    let cancelar: (() => void) | null = null;
    doc
      .getPage(numero)
      .then((pagina) => {
        const c = canvas.current;
        if (!vivo || !c) return;
        const viewport = pagina.getViewport({ scale: ancho / pagina.getViewport({ scale: 1 }).width });
        const escala = Math.min(window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELES / (viewport.width * viewport.height)));
        c.width = Math.floor(viewport.width * escala);
        c.height = Math.floor(viewport.height * escala);
        c.style.width = `${Math.floor(viewport.width)}px`;
        c.style.height = `${Math.floor(viewport.height)}px`;
        const tarea = pagina.render({
          canvas: c,
          viewport,
          transform: escala === 1 ? undefined : [escala, 0, 0, escala, 0, 0],
        });
        cancelar = () => tarea.cancel();
        return tarea.promise;
      })
      .then(
        () => vivo && setFallo(false),
        (e: unknown) => {
          if (vivo && (e as { name?: string })?.name !== "RenderingCancelledException") setFallo(true);
        },
      );
    return () => {
      vivo = false;
      cancelar?.();
    };
  }, [doc, numero, ancho]);

  const etiqueta = total > 1 ? `Página ${numero} de ${total}` : "Plano";
  return (
    <>
      {fallo && (
        <p className="visor-aviso" role="alert">
          No se pudo dibujar la página {numero}.
        </p>
      )}
      <canvas ref={canvas} className="visor-hoja" role="img" aria-label={etiqueta} hidden={fallo} />
    </>
  );
}
