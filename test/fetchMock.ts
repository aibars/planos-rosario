import { vi } from "vitest";

export type Respuesta = { status?: number; body?: string | Uint8Array; type?: string } | Error;

/** Mockea globalThis.fetch: cada llamada consume la siguiente respuesta (la última se repite). */
export function mockFetch(...respuestas: Respuesta[]) {
  let i = 0;
  const fn = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => {
    const r = respuestas[Math.min(i++, respuestas.length - 1)];
    if (r instanceof Error) throw r;
    return new Response((r.body ?? "") as BodyInit, {
      status: r.status ?? 200,
      headers: r.type ? { "content-type": r.type } : {},
    });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

export const urlDe = (fn: ReturnType<typeof mockFetch>, n = 0) => String(fn.mock.calls[n][0]);
export const req = (path: string, ip = "1.1.1.1") =>
  new Request(`http://localhost${path}`, { headers: { "x-forwarded-for": ip } });
