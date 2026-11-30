import "leaflet/dist/leaflet.css";
import "./styles.css";
import MapView, { type EstadoParcela } from "./components/MapView";
import type { ParcelaFeature } from "../lib/types";

const vacio = new Map<string, EstadoParcela>();

export default function App() {
  return (
    <div className="app">
      <MapView
        estados={vacio}
        seleccionada={null}
        manzanaExtra={[]}
        focus={null}
        onSelect={(p: ParcelaFeature) => console.log("[planos] seleccionada", p.properties)}
      />
    </div>
  );
}
