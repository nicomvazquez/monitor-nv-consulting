const TAMANIO = 72;
const GROSOR = 7;
const RADIO = (TAMANIO - GROSOR) / 2;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

/** Anillo de progreso para una tasa 0-100 (EPH: actividad, empleo, desocupación, pobreza, indigencia). */
export function AnilloIndicador({
  valor,
  etiqueta,
  colorClassName = "stroke-accent",
}: {
  /** Porcentaje, 0-100. */
  valor: number;
  etiqueta: string;
  colorClassName?: string;
}) {
  const fraccion = Math.min(Math.max(valor, 0), 100) / 100;
  const desplazamiento = CIRCUNFERENCIA * (1 - fraccion);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg width={TAMANIO} height={TAMANIO} viewBox={`0 0 ${TAMANIO} ${TAMANIO}`} role="img" aria-label={`${etiqueta}: ${valor}%`}>
        <circle cx={TAMANIO / 2} cy={TAMANIO / 2} r={RADIO} fill="none" className="stroke-border" strokeWidth={GROSOR} />
        <circle
          cx={TAMANIO / 2}
          cy={TAMANIO / 2}
          r={RADIO}
          fill="none"
          className={colorClassName}
          strokeWidth={GROSOR}
          strokeLinecap="round"
          strokeDasharray={CIRCUNFERENCIA}
          strokeDashoffset={desplazamiento}
          transform={`rotate(-90 ${TAMANIO / 2} ${TAMANIO / 2})`}
        />
        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground text-[0.95rem] font-bold tabular-nums">
          {valor.toLocaleString("es-AR", { maximumFractionDigits: 1 })}%
        </text>
      </svg>
      <p className="max-w-20 text-center text-[0.65rem] leading-tight text-muted-foreground">{etiqueta}</p>
    </div>
  );
}
