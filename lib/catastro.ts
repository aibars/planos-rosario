import type { Nomenclatura, Plano } from "./types.js";

/** Normaliza un componente de nomenclatura: sin espacios ni ceros a la izquierda; "0"/vacío → "". */
export function normNum(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  const s = String(v).trim();
  if (s === "") return "";
  if (/^\d+$/.test(s)) {
    const n = s.replace(/^0+/, "");
    return n;
  }
  return s.toUpperCase();
}

/** Como normNum, pero la manzana 0 es un código real (p. ej. Sec 7 - Mz 0), no un vacío. */
export function normManzana(v: string | number | null | undefined): string {
  return /^0+$/.test(String(v ?? "").trim()) ? "0" : normNum(v);
}

export function parcelaKey(n: Nomenclatura): string {
  return [n.seccion, n.manzana, n.grafico, n.subdivision, n.subparcela].join("|");
}

export function manzanaKey(seccion: string, manzana: string): string {
  return `${seccion}|${manzana}`;
}

/** ¿El catastral `c` de un plano cita a la parcela `p`? (la subparcela no filtra) */
export function citaParcela(c: Nomenclatura, p: Nomenclatura): boolean {
  if (c.grafico === "") return false;
  if (c.seccion !== p.seccion || c.manzana !== p.manzana || c.grafico !== p.grafico) return false;
  return c.subdivision === "" || c.subdivision === p.subdivision;
}

const planoCita = (plano: Plano, p: Nomenclatura) => plano.catastrales.some((c) => citaParcela(c, p));

export function planosDeParcela(p: Nomenclatura, planos: Plano[]): Plano[] {
  return planos.filter((plano) => planoCita(plano, p));
}

export function parcelasConPlano(parcelas: Nomenclatura[], planos: Plano[]): Set<string> {
  const out = new Set<string>();
  for (const p of parcelas) if (planos.some((plano) => planoCita(plano, p))) out.add(parcelaKey(p));
  return out;
}

export function otrosPlanosDeManzana(parcelas: Nomenclatura[], planos: Plano[]): Plano[] {
  return planos.filter((plano) => !parcelas.some((p) => planoCita(plano, p)));
}

export function formatNomenclatura(n: Partial<Nomenclatura>): string {
  const partes: string[] = [];
  if (n.seccion) partes.push(`Sec ${n.seccion}`);
  if (n.manzana) partes.push(`Mz ${n.manzana}`);
  if (n.grafico) partes.push(`Gr ${n.grafico}`);
  if (n.subdivision) partes.push(`Sd ${n.subdivision}`);
  if (n.subparcela) partes.push(`Sp ${n.subparcela}`);
  return partes.join(" - ");
}
