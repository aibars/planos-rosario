import { useEffect, useRef } from "react";
import type { ArchivoPlano, Plano } from "../../lib/types";
import { nombreDescarga } from "../../lib/planos";
import { pdfUrl } from "../api";

interface Props {
  plano: Plano;
  archivo: ArchivoPlano;
  onClose: () => void;
}

export default function PdfViewer({ plano, archivo, onClose }: Props) {
  const cerrar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f);
    cerrar.current?.focus();
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);

  const titulo = `Plano Nº ${plano.numero}`;
  const varios = plano.archivos.length > 1;
  const hoja = varios ? ` · hoja ${plano.archivos.indexOf(archivo) + 1} de ${plano.archivos.length}` : "";

  return (
    <div className="visor-fondo" onClick={onClose}>
      <div className="visor" role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <header className="visor-barra">
          <h2 className="visor-titulo">
            {titulo}
            {plano.anio && <span className="visor-anio"> ({plano.anio}){hoja}</span>}
          </h2>
          <div className="visor-acciones">
            <a className="boton" href={pdfUrl(archivo.path)} target="_blank" rel="noopener">
              Abrir en pestaña nueva
            </a>
            <a className="boton" href={pdfUrl(archivo.path, { download: true, nombre: nombreDescarga(plano, archivo) })}>
              Descargar
            </a>
            <button ref={cerrar} type="button" className="boton-icono" onClick={onClose} aria-label="Cerrar visor">
              ✕
            </button>
          </div>
        </header>
        <iframe className="visor-pdf" title={titulo} src={pdfUrl(archivo.path)} />
      </div>
    </div>
  );
}
