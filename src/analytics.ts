import type { PostHog } from "posthog-js";
import type { Nomenclatura } from "../lib/types";

type Eventos = {
  parcela_seleccionada: { origen: "mapa" | "nomenclatura" } & Pick<Nomenclatura, "seccion" | "manzana">;
  direccion_elegida: Record<string, never>;
  plano_visto: { numero: number; anio: string };
  plano_abierto_en_pestana: { numero: number; anio: string };
  plano_descargado: { numero: number; anio: string };
};

let posthog: PostHog | null = null;
/** Eventos que llegan antes de que termine de cargar posthog-js; null = analytics apagado. */
let pendientes: [string, object][] | null = null;

/** Sin VITE_POSTHOG_KEY (dev local, tests) no se carga ni se manda nada. */
export function iniciarAnalytics(key: string | undefined = import.meta.env.VITE_POSTHOG_KEY) {
  if (!key || pendientes) return;
  pendientes = [];
  // Import dinámico: posthog-js pesa ~125 kB gzip y no tiene que demorar el mapa.
  void import("posthog-js").then(({ default: ph }) => {
    ph.init(key, {
      // Proxy de vercel.json: con el dominio propio los bloqueadores no cortan los eventos.
      api_host: "/ingest",
      ui_host: "https://us.posthog.com",
      defaults: "2026-08-30",
      // La URL cambia con cada selección (replaceState): con 'history_change' cada parcela sería un pageview.
      capture_pageview: true,
      autocapture: false,
      disable_session_recording: true,
      person_profiles: "identified_only",
    });
    posthog = ph;
    for (const [evento, props] of pendientes ?? []) ph.capture(evento, props);
    pendientes = [];
  });
}

export function track<E extends keyof Eventos>(evento: E, props: Eventos[E]) {
  if (posthog) posthog.capture(evento, props);
  else pendientes?.push([evento, props]);
}
