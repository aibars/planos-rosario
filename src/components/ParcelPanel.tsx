import { useState } from "react";
import type { ArchivoPlano, Nomenclatura, Plano } from "../../lib/types";
import { formatNomenclatura, otrosPlanosDeManzana, planosDeParcela } from "../../lib/catastro";
import type { EstadoManzana } from "../useManzana";
import { useEsPantallaChica } from "../useEsPantallaChica";
import PlanoCard from "./PlanoCard";
import Icono from "./Icono";

interface Props {
  parcela: Nomenclatura | null;
  manzana: EstadoManzana;
  onVerPdf: (p: Plano, a: ArchivoPlano) => void;
  onClose: () => void;
  aviso?: string | null;
}

const cantidad = (n: number) => (n === 1 ? "1 plano" : `${n} planos`);

export default function ParcelPanel({ parcela, manzana, onVerPdf, onClose, aviso }: Props) {
  const chica = useEsPantallaChica();
  const [verOtros, setVerOtros] = useState(false);
  if (!parcela) return null;

  const ok = manzana.status === "ok";
  const esManzana = !parcela.grafico; // búsqueda sólo por sección + manzana
  const propios = !ok ? [] : esManzana ? manzana.planos : planosDeParcela(parcela, manzana.planos);
  const otros = !ok || esManzana ? [] : otrosPlanosDeManzana(manzana.parcelas.map((f) => f.properties), manzana.planos);
  const titulo = formatNomenclatura(parcela);

  return (
    <aside className="panel" aria-label={`Planos de ${titulo}`}>
      <header className="panel-cabecera">
        <div>
          <h2 className="panel-titulo">{titulo}</h2>
          {ok && (
            <p className="panel-cuenta">
              {esManzana ? `${cantidad(propios.length)} en esta manzana` : cantidad(propios.length)}
            </p>
          )}
        </div>
        <button type="button" className="boton-icono" onClick={onClose} aria-label="Cerrar">
          <Icono nombre="cerrar" />
        </button>
      </header>

      <div className="panel-cuerpo">
        {aviso && <p className="panel-aviso">{aviso}</p>}
        {manzana.status === "loading" && <p className="panel-estado">Buscando planos…</p>}
        {manzana.status === "error" && (
          <div className="panel-estado panel-error">
            <p>{manzana.error}</p>
            <button type="button" className="boton" onClick={manzana.retry}>
              Reintentar
            </button>
          </div>
        )}
        {ok && esManzana && propios.length === 0 && (
          <p className="panel-estado">Esta manzana no tiene planos de mensura registrados</p>
        )}
        {ok && !esManzana && propios.length === 0 && (
          <p className="panel-estado">
            {otros.length
              ? "No hay planos que citen esta parcela; revisá 'Otros planos de esta manzana'"
              : "Esta parcela no tiene planos de mensura registrados"}
          </p>
        )}
        {propios.map((p) => (
          <PlanoCard key={p.numero} plano={p} esPantallaChica={chica} onVer={(a) => onVerPdf(p, a)} />
        ))}
        {otros.length > 0 && (
          <section className="otros">
            <button
              type="button"
              className="otros-toggle"
              aria-expanded={verOtros}
              onClick={() => setVerOtros((v) => !v)}
            >
              <span>Otros planos de esta manzana ({otros.length})</span>
              <Icono nombre="abajo" />
            </button>
            {verOtros && (
              <div className="otros-lista">
                <p className="plano-tenue">
                  Planos que no indican gráfico o que citan parcelas que ya no existen con esa numeración.
                </p>
                {otros.map((p) => (
                  <PlanoCard key={p.numero} plano={p} esPantallaChica={chica} onVer={(a) => onVerPdf(p, a)} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </aside>
  );
}
