import "leaflet/dist/leaflet.css";
import "./styles.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import MapView, { type EstadoParcela } from "./components/MapView";
import ParcelPanel from "./components/ParcelPanel";
import PdfViewer from "./components/PdfViewer";
import Legend from "./components/Legend";
import SearchBar from "./components/SearchBar";
import { useManzana } from "./useManzana";
import { readSeleccion, writeSeleccion } from "./url";
import { resolverBusqueda, type Bounds } from "./seleccion";
import { parcelasConPlano } from "../lib/catastro";
import type { ArchivoPlano, Nomenclatura, ParcelaFeature, Plano } from "../lib/types";

export default function App() {
  // Al abrir un link compartido (?s=&m=&g=), la selección arranca con lo pedido y se resuelve al cargar la manzana.
  const [seleccion, setSeleccion] = useState<Nomenclatura | null>(() => readSeleccion(window.location.search));
  const [pedido, setPedido] = useState<Nomenclatura | null>(() => readSeleccion(window.location.search));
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
    setPedido(null); // un click gana sobre una búsqueda todavía pendiente
  }, []);

  const cerrar = useCallback(() => {
    setSeleccion(null);
    setSelKey(null);
    setAviso(null);
    setPedido(null);
  }, []);

  // Buscar = seleccionar lo pedido ya (el panel muestra "Buscando planos…" o el error con "Reintentar")
  // y resolver la parcela exacta cuando llegan las parcelas de la manzana.
  const buscar = useCallback((q: Partial<Nomenclatura>) => {
    const n: Nomenclatura = {
      seccion: q.seccion ?? "",
      manzana: q.manzana ?? "",
      grafico: q.grafico ?? "",
      subdivision: q.subdivision ?? "",
      subparcela: q.subparcela ?? "",
    };
    setSeleccion(n);
    setSelKey(null);
    setAviso(null);
    setPedido(n);
  }, []);

  useEffect(() => {
    if (!pedido || manzana.status !== "ok") return;
    const r = resolverBusqueda(pedido, manzana.parcelas);
    setPedido(null);
    setSeleccion(r.seleccion);
    setSelKey(r.key);
    setAviso(r.aviso);
    if (r.bounds) setFocus({ bounds: r.bounds });
  }, [pedido, manzana.status, manzana.parcelas]);

  // La URL refleja la selección actual.
  useEffect(() => {
    const q = seleccion ? writeSeleccion(seleccion) : "";
    window.history.replaceState(null, "", `${window.location.pathname}${q}`);
  }, [seleccion]);

  const manzanaExtra = useMemo(() => manzana.parcelas, [manzana.parcelas]);

  return (
    <div className={`app${seleccion ? " app-con-panel" : ""}`}>
      <header className="cabecera">
        <h1 className="cabecera-nombre">
          Planos de mensura · Rosario
        </h1>
        <p className="cabecera-aviso">
          <strong className="cabecera-largo">Herramienta no oficial</strong>
          <strong className="cabecera-corto">No oficial</strong>
          <span className="cabecera-fuente"> · usa datos públicos del infomapa municipal</span>
        </p>
      </header>
      <section className="busqueda" aria-labelledby="busqueda-titulo">
        <div className="busqueda-texto">
          <h2 className="busqueda-titulo" id="busqueda-titulo">¿Qué parcela buscás?</h2>
          <p className="busqueda-ayuda">Ingresá su nomenclatura o tocala en el mapa.</p>
          <p className="busqueda-ayuda-corta">Ingresá Sec / Mz / Gr / Sd o tocá el mapa</p>
        </div>
        <SearchBar onBuscar={buscar} />
      </section>
      <div className="trabajo">
        <MapView estados={estados} seleccionada={selKey} manzanaExtra={manzanaExtra} focus={focus} onSelect={onSelect} />
        <Legend />
        <ParcelPanel parcela={seleccion} manzana={manzana} onVerPdf={(plano, archivo) => setPdf({ plano, archivo })} onClose={cerrar} aviso={aviso} />
      </div>
      {pdf && <PdfViewer plano={pdf.plano} archivo={pdf.archivo} onClose={() => setPdf(null)} />}
    </div>
  );
}
