import "leaflet/dist/leaflet.css";
import "./styles.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import MapView, { type EstadoParcela } from "./components/MapView";
import ParcelPanel from "./components/ParcelPanel";
import PdfViewer from "./components/PdfViewer";
import Legend from "./components/Legend";
import { useManzana } from "./useManzana";
import { parcelasConPlano } from "../lib/catastro";
import type { ArchivoPlano, Nomenclatura, ParcelaFeature, Plano } from "../lib/types";

export default function App() {
  const [seleccion, setSeleccion] = useState<Nomenclatura | null>(null);
  const [selKey, setSelKey] = useState<string | null>(null);
  const [estados, setEstados] = useState(() => new Map<string, EstadoParcela>());
  const [pdf, setPdf] = useState<{ plano: Plano; archivo: ArchivoPlano } | null>(null);
  const manzana = useManzana(seleccion?.seccion ?? null, seleccion?.manzana ?? null);

  // Al terminar de consultar una manzana, pintar todas sus parcelas (se acumula entre manzanas).
  useEffect(() => {
    if (manzana.status !== "ok") return;
    const con = parcelasConPlano(
      manzana.parcelas.map((f) => f.properties),
      manzana.planos,
    );
    setEstados((prev) => {
      const next = new Map(prev);
      for (const f of manzana.parcelas) next.set(f.properties.key, con.has(f.properties.key) ? "con" : "sin");
      return next;
    });
  }, [manzana.status, manzana.parcelas, manzana.planos]);

  const onSelect = useCallback((p: ParcelaFeature) => {
    const { key, ...n } = p.properties;
    setSeleccion(n);
    setSelKey(key);
  }, []);

  const cerrar = useCallback(() => {
    setSeleccion(null);
    setSelKey(null);
  }, []);

  const manzanaExtra = useMemo(() => manzana.parcelas, [manzana.parcelas]);

  return (
    <div className={`app${seleccion ? " app-con-panel" : ""}`}>
      <MapView estados={estados} seleccionada={selKey} manzanaExtra={manzanaExtra} focus={null} onSelect={onSelect} />
      <div className="marca">
        <h1 className="marca-titulo">Planos de mensura · Rosario</h1>
        <p className="marca-ayuda">Tocá una parcela para ver sus planos.</p>
        <Legend />
      </div>
      <ParcelPanel parcela={seleccion} manzana={manzana} onVerPdf={(plano, archivo) => setPdf({ plano, archivo })} onClose={cerrar} />
      {pdf && <PdfViewer plano={pdf.plano} archivo={pdf.archivo} onClose={() => setPdf(null)} />}
    </div>
  );
}
