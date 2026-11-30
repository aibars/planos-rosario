import { useEffect, useState } from "react";

const QUERY = "(max-width: 768px)";

export function useEsPantallaChica(): boolean {
  const mq = typeof window !== "undefined" && window.matchMedia ? window.matchMedia(QUERY) : null;
  const [chica, setChica] = useState(() => mq?.matches ?? false);
  useEffect(() => {
    if (!mq) return;
    const f = () => setChica(mq.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [mq]);
  return chica;
}
