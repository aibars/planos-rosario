import { useCallback, useEffect, useState } from "react";
import type { ParcelaFeature, Plano } from "../lib/types";
import { manzanaKey } from "../lib/catastro";
import { fetchManzana, fetchPlanos } from "./api";

export interface EstadoManzana {
  status: "idle" | "loading" | "ok" | "error";
  parcelas: ParcelaFeature[];
  planos: Plano[];
  error: string | null;
  retry: () => void;
}

type Datos = { parcelas: ParcelaFeature[]; planos: Plano[] };
const cache = new Map<string, Datos>();

export function _resetManzanas(): void {
  cache.clear();
}

const VACIO: Datos = { parcelas: [], planos: [] };

export function useManzana(s: string | null, m: string | null): EstadoManzana {
  const key = s && m ? manzanaKey(s, m) : null;
  const [intento, setIntento] = useState(0);
  const [estado, setEstado] = useState<{ key: string | null; status: EstadoManzana["status"]; datos: Datos; error: string | null }>(
    () => ({ key, status: key ? (cache.has(key) ? "ok" : "loading") : "idle", datos: (key && cache.get(key)) || VACIO, error: null }),
  );

  useEffect(() => {
    if (!key || !s || !m) {
      setEstado({ key, status: "idle", datos: VACIO, error: null });
      return;
    }
    const enCache = cache.get(key);
    if (enCache) {
      setEstado({ key, status: "ok", datos: enCache, error: null });
      return;
    }
    let vigente = true;
    setEstado({ key, status: "loading", datos: VACIO, error: null });
    Promise.all([fetchManzana(s, m), fetchPlanos(s, m)])
      .then(([parcelas, planos]) => {
        const datos = { parcelas, planos };
        cache.set(key, datos);
        if (vigente) setEstado({ key, status: "ok", datos, error: null });
      })
      .catch((e: unknown) => {
        if (vigente)
          setEstado({ key, status: "error", datos: VACIO, error: e instanceof Error ? e.message : "No se pudo consultar" });
      });
    return () => {
      vigente = false;
    };
  }, [key, s, m, intento]);

  const retry = useCallback(() => setIntento((n) => n + 1), []);

  // Mientras el efecto no corrió para una key nueva, no mostrar datos de la anterior.
  const actual = estado.key === key ? estado : { key, status: key ? "loading" : "idle", datos: VACIO, error: null };
  return {
    status: actual.status as EstadoManzana["status"],
    parcelas: actual.datos.parcelas,
    planos: actual.datos.planos,
    error: actual.error,
    retry,
  };
}
