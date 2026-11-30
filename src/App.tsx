import "leaflet/dist/leaflet.css";
import "./styles.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import MapView, { type EstadoParcela } from "./components/MapView";
import ParcelPanel from "./components/ParcelPanel";
import PdfViewer from "./components/PdfViewer";
import Legend from "./components/Legend";
import SearchBar from "./components/SearchBar";
import { useManzana } from "./useManzana";
import { fetchManzana } from "./api";
import { readSeleccion, writeSeleccion } from "./url";
import { boundsDe, elegirParcela, type Bounds } from "./seleccion";
import { parcelasConPlano } from "../lib/catastro";
import type { ArchivoPlano, Nomenclatura, ParcelaFeature, Plano } from "../lib/types";

export default function App() {
  const [seleccion, setSeleccion] = useState<Nomenclatura | null>(null);
  const [selKey, setSelKey] = useState<string | null>(null);
  const [estados, setEstados] = useState(() => new Map<string, EstadoParcela>());
  const [pdf, setPdf] = useState<{ plano: Plano; archivo: ArchivoPlano } | null>(null);
  const [focus, setFocus] = useState<{ bounds: Bounds } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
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
    setAviso(null);
  }, []);

  const cerrar = useCallback(() => {
    setSeleccion(null);
    setSelKey(null);
    setAviso(null);
  }, []);

  const buscar = useCallback(async (q: Partial<Nomenclatura>) => {
    const n: Nomenclatura = {
      seccion: q.seccion ?? "",
      manzana: q.manzana ?? "",
      grafico: q.grafico ?? "",
      subdivision: q.subdivision ?? "",
      subparcela: q.subparcela ?? "",
    };
    setAviso(null);
    let parcelas: ParcelaFeature[];
    try {
      parcelas = await fetchManzana(n.seccion, n.manzana);
    } catch (e) {
      setSeleccion({ ...n, grafico: "", subdivision: "", subparcela: "" });
      setSelKey(null);
      setAviso(e instanceof Error ? e.message : "No se pudo buscar la manzana");
      return;
    }
    if (parcelas.length === 0) {
      setSeleccion({ ...n, grafico: "", subdivision: "", subparcela: "" });
      setSelKey(null);
      setAviso(`No se encontró la manzana ${n.manzana} de la sección ${n.seccion}`);
      return;
    }
    const p = elegirParcela(parcelas, n);
    if (p) {
      onSelect(p);
      const b = boundsDe([p]);
      if (b) setFocus({ bounds: b });
      return;
    }
    setSeleccion({ ...n, grafico: "", subdivision: "", subparcela: "" });
    setSelKey(null);
    if (n.grafico) setAviso(`No se encontró el gráfico ${n.grafico} en esta manzana`);
    const b = boundsDe(parcelas);
    if (b) setFocus({ bounds: b });
  }, [onSelect]);

  // Link compartible: al abrir con ?s=&m=&g= se busca esa parcela.
  useEffect(() => {
    const inicial = readSeleccion(window.location.search);
    if (inicial) void buscar(inicial);
  }, [buscar]);

  // La URL refleja la selección actual.
  useEffect(() => {
    const q = seleccion ? writeSeleccion(seleccion) : "";
    window.history.replaceState(null, "", `${window.location.pathname}${q}`);
  }, [seleccion]);

  const manzanaExtra = useMemo(() => manzana.parcelas, [manzana.parcelas]);

  return (
    <div className={`app${seleccion ? " app-con-panel" : ""}`}>
      <MapView estados={estados} seleccionada={selKey} manzanaExtra={manzanaExtra} focus={focus} onSelect={onSelect} />
      <div className="marca">
        <h1 className="marca-titulo">Planos de mensura · Rosario</h1>
        <p className="marca-ayuda">Tocá una parcela o buscala por su nomenclatura.</p>
        <SearchBar onBuscar={buscar} />
        <Legend />
      </div>
      <ParcelPanel parcela={seleccion} manzana={manzana} onVerPdf={(plano, archivo) => setPdf({ plano, archivo })} onClose={cerrar} aviso={aviso} />
      {pdf && <PdfViewer plano={pdf.plano} archivo={pdf.archivo} onClose={() => setPdf(null)} />}
    </div>
  );
}
