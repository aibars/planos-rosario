import { useEffect, useRef, useState } from "react";
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import type { Direccion, ParcelaFeature } from "../../lib/types";
import { tilesForBounds } from "../../lib/geo";
import { fetchTile } from "../api";
import Icono from "./Icono";

export const CENTRO_ROSARIO: [number, number] = [-32.9468, -60.6393];
export const ZOOM_INICIAL = 14;
export const MIN_ZOOM_PARCELAS = 17;

export type EstadoParcela = "con" | "sin";

export interface MapViewProps {
  estados: Map<string, EstadoParcela>;
  seleccionada: string | null;
  manzanaExtra: ParcelaFeature[];
  focus: { bounds: [[number, number], [number, number]] } | null;
  onSelect: (p: ParcelaFeature) => void;
  /** Dirección buscada: se marca en el mapa, sin tapar los clicks a las parcelas. */
  marcador?: Direccion | null;
}

// Paleta de rosario.gob.ar (ver src/styles.css).
const COLOR = {
  tinta: "#00264D",
  con: "#7CD6B5",
  conBorde: "#2A8C6C",
  sin: "#B1B4B6",
  sinBorde: "#58595B",
  seleccion: "#0066CC",
  blanco: "#FFFFFF",
};

function estilo(key: string, estados: Map<string, EstadoParcela>, seleccionada: string | null): L.PathOptions {
  const e = estados.get(key);
  const base: L.PathOptions = {
    color: COLOR.tinta,
    weight: 0.8,
    opacity: 0.55,
    fillOpacity: 0.04,
    fillColor: COLOR.tinta,
  };
  if (e === "con") Object.assign(base, { fillColor: COLOR.con, fillOpacity: 0.6, color: COLOR.conBorde, opacity: 0.9 });
  if (e === "sin") Object.assign(base, { fillColor: COLOR.sin, fillOpacity: 0.45, color: COLOR.sinBorde, opacity: 0.8 });
  if (key === seleccionada) Object.assign(base, { color: COLOR.seleccion, weight: 3.5, opacity: 1 });
  return base;
}

type Problema = "lejos" | "error" | null;

function Parcelas({ estados, seleccionada, manzanaExtra, focus, onSelect, onZoom, onCargando, onProblema }: MapViewProps & {
  onZoom: (z: number) => void;
  onCargando: (n: number) => void;
  onProblema: (p: Problema) => void;
}) {
  const map = useMap();
  const capa = useRef<L.GeoJSON | null>(null);
  const capasPorKey = useRef(new Map<string, L.Path>());
  const props = useRef({ estados, seleccionada, onSelect });
  props.current = { estados, seleccionada, onSelect };

  // Capa única, imperativa: puede tener miles de polígonos.
  useEffect(() => {
    const renderer = L.canvas({ padding: 0.5 });
    const g = L.geoJSON(undefined, {
      renderer,
      style: (f) => {
        const k = (f as unknown as ParcelaFeature).properties.key;
        return estilo(k, props.current.estados, props.current.seleccionada);
      },
      onEachFeature: (f, layer) => {
        const pf = f as unknown as ParcelaFeature;
        capasPorKey.current.set(pf.properties.key, layer as L.Path);
        layer.on("click", (ev) => {
          L.DomEvent.stopPropagation(ev);
          props.current.onSelect(pf);
        });
      },
    } as L.GeoJSONOptions);
    capa.current = g;
    return () => {
      g.remove();
      capasPorKey.current.clear();
    };
  }, []);

  const agregar = (feats: ParcelaFeature[]) => {
    const g = capa.current;
    if (!g) return;
    const nuevas = feats.filter((f) => !capasPorKey.current.has(f.properties.key));
    if (nuevas.length) g.addData({ type: "FeatureCollection", features: nuevas } as never);
  };

  const cargarVisibles = () => {
    const z = map.getZoom();
    onZoom(z);
    const g = capa.current;
    if (!g) return;
    if (z < MIN_ZOOM_PARCELAS) {
      g.remove();
      return;
    }
    if (!map.hasLayer(g)) g.addTo(map);
    const b = map.getBounds();
    const tiles = tilesForBounds({ west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() });
    onProblema(tiles.length === 0 ? "lejos" : null);
    let pendientes = tiles.length;
    onCargando(pendientes);
    for (const { tx, ty } of tiles) {
      fetchTile(tx, ty)
        .then(agregar)
        .catch(() => onProblema("error")) // fetchTile no cachea errores: se reintenta al mover el mapa
        .finally(() => onCargando(--pendientes));
    }
  };

  useMapEvents({ moveend: cargarVisibles, zoomend: cargarVisibles });
  useEffect(() => {
    cargarVisibles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => agregar(manzanaExtra), [manzanaExtra]);

  useEffect(() => {
    for (const [k, layer] of capasPorKey.current) layer.setStyle(estilo(k, estados, seleccionada));
    if (seleccionada) capasPorKey.current.get(seleccionada)?.bringToFront();
  }, [estados, seleccionada]);

  useEffect(() => {
    if (!focus) return;
    // En celular el panel es una hoja inferior de hasta 60vh: encuadrar en la parte visible.
    // Arriba, el buscador de dirección (y la leyenda sin panel) ocupan todo el ancho en celular.
    const chica = window.matchMedia?.("(max-width: 768px)").matches;
    const contenedor = map.getContainer();
    const conPanel = !!contenedor.closest(".app-con-panel");
    const superior = contenedor.closest(".trabajo")?.querySelector(".mapa-superior")?.getBoundingClientRect().height ?? 0;
    const abajo = chica && conPanel ? Math.round(window.innerHeight * 0.6) + 24 : 40;
    const arriba = chica ? Math.round(superior) + 24 : 40;
    map.fitBounds(focus.bounds, { maxZoom: 18, paddingTopLeft: [24, arriba], paddingBottomRight: [24, abajo] });
  }, [focus, map]);

  // El panel lateral cambia el ancho del contenedor: Leaflet tiene que recalcular su tamaño.
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);

  return null;
}

export default function MapView(props: MapViewProps) {
  const [zoom, setZoom] = useState(ZOOM_INICIAL);
  const [cargando, setCargando] = useState(0);
  const [problema, setProblema] = useState<Problema>(null);
  return (
    <div className="mapa">
      <MapContainer center={CENTRO_ROSARIO} zoom={ZOOM_INICIAL} maxZoom={19} zoomControl={false} className="mapa-leaflet">
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Parcelas y planos: Municipalidad de Rosario · Desarrollado por <a href="https://api.whatsapp.com/send?phone=5493434667917" target="_blank" rel="noopener noreferrer">Agustín Ibars</a>'
          maxZoom={19}
        />
        <Parcelas {...props} onZoom={setZoom} onCargando={setCargando} onProblema={setProblema} />
        {props.marcador && (
          <CircleMarker
            key={`${props.marcador.lat},${props.marcador.lon}`}
            center={[props.marcador.lat, props.marcador.lon]}
            radius={7}
            interactive={false}
            pathOptions={{ color: COLOR.blanco, weight: 3, fillColor: COLOR.seleccion, fillOpacity: 1 }}
          >
            <Tooltip permanent direction="top" offset={[0, -10]} className="mapa-marcador">
              {props.marcador.nombre}
            </Tooltip>
          </CircleMarker>
        )}
      </MapContainer>
      {zoom < MIN_ZOOM_PARCELAS && (
        <p className="mapa-aviso" role="status">
          <Icono nombre="acercar" tamano={18} />
          Acercate para ver las parcelas
        </p>
      )}
      {zoom >= MIN_ZOOM_PARCELAS && problema === "lejos" && (
        <p className="mapa-aviso" role="status">
          <Icono nombre="acercar" tamano={18} />
          Acercate un poco más para ver las parcelas
        </p>
      )}
      {zoom >= MIN_ZOOM_PARCELAS && problema === "error" && cargando === 0 && (
        <p className="mapa-aviso" role="status">No se pudieron cargar algunas parcelas. Mové el mapa para reintentar.</p>
      )}
      {zoom >= MIN_ZOOM_PARCELAS && !problema && cargando > 0 && (
        <p className="mapa-aviso" role="status">Cargando parcelas…</p>
      )}
    </div>
  );
}
