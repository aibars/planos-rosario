import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { Calle, Direccion, ResultadoDirecciones } from "../../lib/types";
import { fetchDirecciones } from "../api";
import Icono from "./Icono";

interface Props {
  onElegir: (d: Direccion) => void;
  onLimpiar: () => void;
}

type Opcion = { tipo: "direccion"; d: Direccion } | { tipo: "calle"; c: Calle };

export const ESPERA_MS = 250;
const MINIMO = 3;
const limpio = (s: string) => s.replace(/\s+/g, " ").trim();
const altura = (s: string) => /\d+\s*$/.exec(s)?.[0].trim() ?? "";
/** En una esquina, lo escrito hasta la segunda calle: "cordoba y oro" → "cordoba y ". */
const primeraCalle = (s: string) => /^(.*\s+y\s+)/i.exec(s)?.[1] ?? "";

function opcionesDe(r: ResultadoDirecciones): Opcion[] {
  return [
    ...r.direcciones.map((d) => ({ tipo: "direccion", d }) as const),
    ...r.calles.map((c) => ({ tipo: "calle", c }) as const),
  ];
}

/**
 * Typeahead de direcciones y esquinas (patrón combobox de ARIA). Mientras se escribe sugiere
 * direcciones con ubicación y calles para autocompletar el nombre; al elegir una dirección, el mapa va hasta ahí.
 */
export default function BuscadorDireccion({ onElegir, onLimpiar }: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const consulta = useRef(0); // descarta respuestas viejas si llegan desordenadas
  const [texto, setTexto] = useState("");
  const [opciones, setOpciones] = useState<Opcion[]>([]);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [activa, setActiva] = useState(-1);

  useEffect(() => () => clearTimeout(timer.current), []);

  const consultar = async (q: string): Promise<Opcion[] | null> => {
    const n = ++consulta.current;
    setBuscando(true);
    try {
      const r = await fetchDirecciones(q);
      if (n !== consulta.current) return null;
      const ops = opcionesDe(r);
      setOpciones(ops);
      setActiva(-1);
      setMensaje(
        !ops.length
          ? "No encontramos esa dirección en Rosario"
          : !r.direcciones.length && altura(q) && !primeraCalle(q)
            ? "No encontramos esa altura: revisá el número o elegí la calle"
            : null,
      );
      return ops;
    } catch (err) {
      if (n !== consulta.current) return null;
      setOpciones([]);
      setMensaje(err instanceof Error ? err.message : "No se pudo buscar la dirección");
      return [];
    } finally {
      if (n === consulta.current) setBuscando(false);
    }
  };

  /** Programa la consulta del typeahead para cuando se deja de escribir. */
  const programar = (valor: string) => {
    clearTimeout(timer.current);
    const q = limpio(valor);
    if (q.length < MINIMO) {
      consulta.current++;
      setOpciones([]);
      setMensaje(null);
      setBuscando(false);
      return;
    }
    setAbierto(true);
    timer.current = setTimeout(() => void consultar(q), ESPERA_MS);
  };

  const cambiar = (valor: string) => {
    setTexto(valor);
    programar(valor);
  };

  const elegir = (o: Opcion) => {
    clearTimeout(timer.current);
    if (o.tipo === "direccion") {
      consulta.current++;
      setTexto(o.d.nombre);
      setAbierto(false);
      setOpciones([]);
      setMensaje(null);
      setBuscando(false);
      onElegir(o.d);
      return;
    }
    // Calle: completar el nombre y seguir escribiendo. En una esquina se completa la segunda calle
    // y ya se busca; si no, se conserva la altura si estaba escrita o se pide.
    const esquina = primeraCalle(texto);
    const h = esquina ? "" : altura(texto);
    const nuevo = esquina ? `${esquina}${o.c.texto}` : h ? `${o.c.texto} ${h}` : `${o.c.texto} `;
    cambiar(nuevo);
    if (!esquina && !h) {
      clearTimeout(timer.current);
      consulta.current++;
      setOpciones([]);
      setBuscando(false);
      setMensaje(`Agregá la altura, por ejemplo: ${o.c.texto} 1200`);
    }
    inputRef.current?.focus();
  };

  // Enter: la opción marcada; si no hay, la primera dirección (consultando ya, sin esperar el typeahead).
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (abierto && activa >= 0 && opciones[activa]) return elegir(opciones[activa]);
    const q = limpio(texto);
    if (q.length < MINIMO) {
      setAbierto(true);
      setMensaje("Escribí una calle y altura, por ejemplo: Córdoba 1500");
      return;
    }
    clearTimeout(timer.current);
    setAbierto(true);
    const ops = await consultar(q);
    const primera = ops?.find((o) => o.tipo === "direccion");
    if (primera) elegir(primera);
    else if (ops?.length) setMensaje("Agregá la altura o elegí una calle");
  };

  const teclas = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!opciones.length) return;
      e.preventDefault();
      if (!abierto) return setAbierto(true);
      const paso = e.key === "ArrowDown" ? 1 : -1;
      // Recorre -1 (ninguna, se ve lo escrito) … última, en ciclo.
      const n = opciones.length + 1;
      setActiva((a) => ((a + 1 + paso + n) % n) - 1);
    } else if (e.key === "Escape") {
      if (abierto) {
        e.preventDefault();
        setAbierto(false);
        setActiva(-1);
      }
    }
  };

  const borrar = () => {
    clearTimeout(timer.current);
    consulta.current++;
    setTexto("");
    setOpciones([]);
    setMensaje(null);
    setBuscando(false);
    setAbierto(false);
    onLimpiar();
    inputRef.current?.focus();
  };

  const listaId = `${id}-opciones`;
  const opcionId = (i: number) => `${id}-op-${i}`;
  const verLista = abierto && opciones.length > 0;
  const estado = abierto ? (mensaje ?? (buscando && !opciones.length ? "Buscando…" : null)) : null;

  return (
    <form className="direccion" role="search" aria-label="Buscar por dirección" onSubmit={enviar}>
      <div className="direccion-barra">
        <input
          ref={inputRef}
          className="direccion-input"
          type="text"
          role="combobox"
          aria-label="Dirección"
          aria-autocomplete="list"
          aria-expanded={verLista}
          aria-controls={listaId}
          aria-activedescendant={verLista && activa >= 0 ? opcionId(activa) : undefined}
          placeholder="Buscar dirección o esquina"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          maxLength={80}
          value={texto}
          onChange={(e) => cambiar(e.target.value)}
          onKeyDown={teclas}
          onFocus={() => (opciones.length || mensaje) && setAbierto(true)}
          onBlur={() => setAbierto(false)}
        />
        {texto && (
          <button type="button" className="boton-icono direccion-limpiar" aria-label="Borrar dirección" onClick={borrar}>
            <Icono nombre="cerrar" tamano={18} />
          </button>
        )}
        <button type="submit" className="direccion-buscar" aria-label="Buscar dirección">
          <Icono nombre="lupa" tamano={20} />
        </button>
      </div>
      <ul className="direccion-opciones" id={listaId} role="listbox" aria-label="Sugerencias" hidden={!verLista}>
        {verLista &&
          opciones.map((o, i) => (
            <li
              key={o.tipo === "direccion" ? `d|${o.d.nombre}|${o.d.lat}|${o.d.lon}` : `c|${o.c.nombre}`}
              id={opcionId(i)}
              role="option"
              aria-selected={i === activa}
              className={`direccion-opcion direccion-opcion-${o.tipo}`}
              // mousedown para que el input no pierda el foco (y cierre la lista) antes del click
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => elegir(o)}
              onMouseEnter={() => setActiva(i)}
            >
              {o.tipo === "direccion" ? (
                o.d.nombre
              ) : (
                <>
                  <span>{o.c.nombre}</span>
                  <span className="direccion-opcion-nota">{primeraCalle(texto) ? "Calle · esquina" : "Calle · agregá la altura"}</span>
                </>
              )}
            </li>
          ))}
      </ul>
      <p className="direccion-estado" role="status" hidden={!estado}>
        {estado}
      </p>
    </form>
  );
}
