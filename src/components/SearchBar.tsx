import { useState, type FormEvent } from "react";
import type { Nomenclatura } from "../../lib/types";
import { normManzana, normNum } from "../../lib/catastro";

interface Props {
  onBuscar: (n: Pick<Nomenclatura, "seccion" | "manzana" | "grafico" | "subdivision">) => void;
}

const CAMPOS = [
  ["seccion", "Sección", "Sec"],
  ["manzana", "Manzana", "Mz"],
  ["grafico", "Gráfico", "Gr"],
  ["subdivision", "Subdivisión", "Sd"],
] as const;

export default function SearchBar({ onBuscar }: Props) {
  const [v, setV] = useState({ seccion: "", manzana: "", grafico: "", subdivision: "" });
  const [error, setError] = useState<string | null>(null);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const n = {
      seccion: normNum(v.seccion),
      manzana: normManzana(v.manzana),
      grafico: normNum(v.grafico),
      subdivision: normNum(v.subdivision),
    };
    if (!n.seccion || !n.manzana) {
      setError("Completá sección y manzana");
      return;
    }
    setError(null);
    onBuscar(n);
  };

  return (
    <form className="buscador" onSubmit={enviar} aria-label="Buscar por nomenclatura catastral">
      <div className="buscador-campos">
        {CAMPOS.map(([k, label, corto]) => (
          <label key={k} className="buscador-campo">
            <span className="buscador-label" aria-hidden="true">{corto}</span>
            <input
              aria-label={label}
              inputMode="numeric"
              maxLength={6}
              value={v[k]}
              onChange={(e) => setV({ ...v, [k]: e.target.value.replace(/[^\d]/g, "") })}
            />
          </label>
        ))}
        <button type="submit" className="boton boton-accion">
          Buscar
        </button>
      </div>
      {error && <p className="buscador-error" role="alert">{error}</p>}
    </form>
  );
}
