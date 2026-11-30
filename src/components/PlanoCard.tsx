import type { ArchivoPlano, Plano } from "../../lib/types";
import { formatNomenclatura } from "../../lib/catastro";
import { nombreDescarga } from "../../lib/planos";
import { pdfUrl } from "../api";

interface Props {
  plano: Plano;
  onVer: (a: ArchivoPlano) => void;
  esPantallaChica: boolean;
}

/** Códigos tipo CARGA_MASIVA_DEL_7/3/2014: que corten sólo después de "_" o "/". */
function conCortes(texto: string) {
  return texto.split(/(?<=[_/])/).flatMap((parte, i) => (i ? [<wbr key={i} />, parte] : [parte]));
}

export default function PlanoCard({ plano, onVer, esPantallaChica }: Props) {
  const varios = plano.archivos.length > 1;
  return (
    <article className="plano">
      <header className="plano-cabecera">
        <h3 className="plano-numero">Nº {plano.numero}</h3>
        {plano.anio && <span className="plano-anio">{plano.anio}</span>}
      </header>
      {plano.tipo && <p className="plano-tipo"><span className="etiqueta">{plano.tipo}</span></p>}
      <dl className="plano-datos">
        {plano.fechaInscripcion && (
          <>
            <dt>Inscripto</dt>
            <dd>{plano.fechaInscripcion}</dd>
          </>
        )}
        <dt>Profesional</dt>
        <dd>
          {plano.profesionales.length ? (
            plano.profesionales.map((p) => <span key={p} className="plano-prof">{p}</span>)
          ) : (
            <span className="plano-tenue">Sin profesional informado</span>
          )}
        </dd>
        {plano.expediente && (
          <>
            <dt>Expediente</dt>
            <dd>{plano.expediente}</dd>
          </>
        )}
        {plano.observaciones && (
          <>
            <dt>Observaciones</dt>
            <dd>{conCortes(plano.observaciones)}</dd>
          </>
        )}
        <dt>Cubre</dt>
        <dd>
          <ul className="plano-catastrales">
            {plano.catastrales.map((c, i) => (
              <li key={i}>{formatNomenclatura(c)}</li>
            ))}
          </ul>
        </dd>
      </dl>
      <div className="plano-archivos">
        {plano.archivos.map((a, i) => {
          const etiquetaVer = varios ? `Ver hoja ${i + 1}` : "Ver plano";
          const etiquetaBajar = varios ? `Descargar hoja ${i + 1}` : "Descargar";
          return (
            <div className="plano-archivo" key={a.path}>
              {esPantallaChica ? (
                <a className="boton boton-primario" href={pdfUrl(a.path)} target="_blank" rel="noopener">
                  {etiquetaVer}
                </a>
              ) : (
                <button type="button" className="boton boton-primario" onClick={() => onVer(a)}>
                  {etiquetaVer}
                </button>
              )}
              <a className="boton" href={pdfUrl(a.path, { download: true, nombre: nombreDescarga(plano, a) })}>
                {etiquetaBajar}
              </a>
            </div>
          );
        })}
        {plano.archivosNoDisponibles > 0 && <p className="plano-tenue">Archivo no disponible</p>}
      </div>
    </article>
  );
}
