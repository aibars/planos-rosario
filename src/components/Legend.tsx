export default function Legend() {
  return (
    <ul className="leyenda" aria-label="Referencias del mapa">
      <li><span className="muestra muestra-con" aria-hidden="true" />Tiene plano asociado</li>
      <li><span className="muestra muestra-sin" aria-hidden="true" />Ningún plano la cita directamente</li>
      <li><span className="muestra muestra-nada" aria-hidden="true" />Sin consultar</li>
    </ul>
  );
}
