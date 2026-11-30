import { BASE, BASE_ALT, UA } from "../lib/municipio.js";
import { rateLimit } from "../lib/http.js";

type Check = { ok: boolean; status: number | null; ms: number; error?: string };

async function check(url: string, init: RequestInit, esperado: string): Promise<Check> {
  const t0 = Date.now();
  try {
    const r = await fetch(url, {
      ...init,
      headers: { "User-Agent": UA, ...(init.headers ?? {}) },
      signal: AbortSignal.timeout(15000),
    });
    const ct = r.headers.get("content-type") ?? "";
    await r.body?.cancel();
    return { ok: r.ok && ct.includes(esperado), status: r.status, ms: Date.now() - t0 };
  } catch (e) {
    return { ok: false, status: null, ms: Date.now() - t0, error: String(e) };
  }
}

export async function GET(req: Request): Promise<Response> {
  // Cada chequeo dispara 4 consultas sin caché al municipio: límite propio, más estricto.
  const limitado = rateLimit(req, 5);
  if (limitado) return limitado;
  const pdfPath = "emapa/servlets/verArchivo?path=pl_mens/1953/2808.pdf";
  const [wfs, planos, pdf, pdfAlt] = await Promise.all([
    check(
      `${BASE}/wms/planobase?SERVICE=WFS&VERSION=1.0.0&REQUEST=GetFeature&TYPENAME=Parcelas&MAXFEATURES=1&BBOX=5438500,6355500,5438700,6355700`,
      {},
      "xml",
    ),
    check(
      `${BASE}/emapa/planos/mensura/buscarPorCatastral.htm`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "seccion=8&manzana=186&grafico=&division=&subDiv=",
      },
      "json",
    ),
    check(`${BASE}/${pdfPath}`, {}, "application/pdf"),
    check(`${BASE_ALT}/${pdfPath}`, {}, "application/pdf"),
  ]);
  const ok = wfs.ok && planos.ok && (pdf.ok || pdfAlt.ok);
  return new Response(JSON.stringify({ ok, wfs, planos, pdf, pdfAlt }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
