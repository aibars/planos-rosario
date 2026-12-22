import type { Nomenclatura } from "../lib/types";
import { normManzana, normNum } from "../lib/catastro";

const PARAMS: [keyof Nomenclatura, string][] = [
  ["seccion", "s"],
  ["manzana", "m"],
  ["grafico", "g"],
  ["subdivision", "sd"],
  ["subparcela", "sp"],
];

export function readSeleccion(search: string): Nomenclatura | null {
  const q = new URLSearchParams(search);
  const n = Object.fromEntries(PARAMS.map(([k, p]) => [k, (k === "manzana" ? normManzana : normNum)(q.get(p))])) as unknown as Nomenclatura;
  return n.seccion && n.manzana ? n : null;
}

export function writeSeleccion(n: Partial<Nomenclatura>): string {
  const q = new URLSearchParams();
  for (const [k, p] of PARAMS) if (n[k]) q.set(p, n[k] as string);
  const s = q.toString();
  return s ? `?${s}` : "";
}
