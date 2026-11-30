const TRAZOS = {
  cerrar: "M6 6l12 12M18 6L6 18",
  menos: "M5 12h14",
  mas: "M12 5v14M5 12h14",
  abajo: "M6 9l6 6 6-6",
  lupa: "M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM20 20l-4-4",
  acercar: "M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM20 20l-4-4M11 8v6M8 11h6",
} as const;

export type NombreIcono = keyof typeof TRAZOS;

/** Íconos de trazo, del mismo grosor que los chevrones de rosario.gob.ar. */
export default function Icono({ nombre, tamano = 20 }: { nombre: NombreIcono; tamano?: number }) {
  return (
    <svg
      className="icono"
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
