const ANCHO = 100;
const ALTO = 32;

/** Línea sola, sin ejes ni grilla: para la franja de KPIs, donde el detalle va en `GraficoIndicador` más abajo, no acá. */
export function MiniSparkline({ puntos, positivo }: { puntos: number[]; positivo: boolean }) {
  if (puntos.length < 2) return null;

  const min = Math.min(...puntos);
  const max = Math.max(...puntos);
  const rango = max - min || Math.abs(max) * 0.05 || 1;

  const coords = puntos.map((valor, indice) => {
    const x = (indice / (puntos.length - 1)) * ANCHO;
    const y = ALTO - ((valor - min) / rango) * ALTO;
    return `${x},${y}`;
  });

  return (
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className="h-8 w-full" aria-hidden="true">
      <polyline
        points={coords.join(" ")}
        fill="none"
        className={positivo ? "stroke-emerald-400" : "stroke-red-400"}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
