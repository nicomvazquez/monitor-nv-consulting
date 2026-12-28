import { formatPrice } from "@/lib/format";
import { ajustarCurva, desvioEstandar, evaluarCurva, media, r2, type Punto } from "@/lib/regresion";

export interface PuntoCurva extends Punto {
  ticker: string;
}

const ANCHO = 640;
const ALTO = 340;
const PADDING_IZQ = 48;
const PADDING_DER = 24;
const PADDING_ARRIBA = 24;
const PADDING_ABAJO = 40;
const CANTIDAD_GRIDLINES = 4;
const MUESTRAS_CURVA = 48;

function escalar(valor: number, min: number, max: number, destinoMin: number, destinoMax: number): number {
  if (max === min) return (destinoMin + destinoMax) / 2;
  return destinoMin + ((valor - min) / (max - min)) * (destinoMax - destinoMin);
}

interface CurvaRendimientoChartProps {
  puntos: PuntoCurva[];
  /** Ej. "Duration (años)" (bonos), "Días al vencimiento" (LECAPs). */
  etiquetaEjeX: string;
  /** Formatea la etiqueta de cada punto sobre el eje X. Por defecto, un decimal. */
  formatoEjeX?: (x: number) => string;
  ariaLabel: string;
  /** Texto de la leyenda para puntos que rinden por encima de la curva — varía en género según el instrumento ("bonos" vs. "letras"). */
  etiquetaBarato?: string;
  etiquetaCaro?: string;
  etiquetaBaratosCaros?: string;
}

/**
 * Curva de rendimientos genérica (TIR/tasa vs. duration o plazo): un punto
 * por instrumento más la curva de regresión ajustada por mínimos cuadrados
 * (`lib/regresion.ts`), para leer qué instrumentos rinden por encima o por
 * debajo de lo que "debería" dado su plazo (relativamente baratos/caros).
 * Generalizado a partir de los gráficos que ya existían por separado para
 * bonos soberanos y LECAPs — mismo SVG a mano, ahora reutilizable también
 * para CER y dólar linked.
 */
export function CurvaRendimientoChart({
  puntos,
  etiquetaEjeX,
  formatoEjeX = (x) => x.toFixed(1),
  ariaLabel,
  etiquetaBarato = "Rinde sobre la curva (relativamente barato)",
  etiquetaCaro = "Rinde bajo la curva (relativamente caro)",
  etiquetaBaratosCaros = "Baratos / caros",
}: CurvaRendimientoChartProps) {
  const ordenados = [...puntos].sort((a, b) => a.x - b.x);

  if (ordenados.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-border/50 p-5 sm:p-8">
        <p className="text-sm text-muted-foreground">No hay datos para graficar la curva.</p>
      </div>
    );
  }

  const coeficientes = ajustarCurva(ordenados);
  const bondadAjuste = r2(ordenados, coeficientes);
  const tirPromedio = media(ordenados.map((p) => p.y));
  const dispersion = desvioEstandar(ordenados.map((p) => p.y));
  const baratos = ordenados.filter((p) => p.y > evaluarCurva(coeficientes, p.x)).length;
  const caros = ordenados.length - baratos;

  const xs = ordenados.map((p) => p.x);
  const ys = ordenados.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  // Margen para que los puntos extremos no queden pegados al borde del gráfico.
  const margenY = (maxY - minY) * 0.15 || 1;
  const yDesde = minY - margenY;
  const yHasta = maxY + margenY;

  const escalarX = (x: number) => escalar(x, minX, maxX, PADDING_IZQ, ANCHO - PADDING_DER);
  const escalarY = (y: number) => escalar(y, yDesde, yHasta, ALTO - PADDING_ABAJO, PADDING_ARRIBA);

  const coords = ordenados.map((p) => ({
    ...p,
    cx: escalarX(p.x),
    cy: escalarY(p.y),
    curvaY: escalarY(evaluarCurva(coeficientes, p.x)),
    barato: p.y > evaluarCurva(coeficientes, p.x),
  }));

  const curvaPath = Array.from({ length: MUESTRAS_CURVA + 1 }, (_, i) => {
    const x = minX + ((maxX - minX) * i) / MUESTRAS_CURVA;
    return `${i === 0 ? "M" : "L"}${escalarX(x)},${escalarY(evaluarCurva(coeficientes, x))}`;
  }).join(" ");

  const gridY = Array.from({ length: CANTIDAD_GRIDLINES + 1 }, (_, i) => {
    const valor = yDesde + ((yHasta - yDesde) * i) / CANTIDAD_GRIDLINES;
    return { valor, y: escalarY(valor) };
  });

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border/50 p-2 sm:p-4">
      <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {gridY.map(({ valor, y }) => (
          <g key={valor}>
            <line x1={PADDING_IZQ} y1={y} x2={ANCHO - PADDING_DER} y2={y} className="stroke-border" strokeWidth={1} />
            <text x={PADDING_IZQ - 8} y={y} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground text-[0.6rem]">
              {valor.toFixed(1)}%
            </text>
          </g>
        ))}

        <line x1={PADDING_IZQ} y1={ALTO - PADDING_ABAJO} x2={ANCHO - PADDING_DER} y2={ALTO - PADDING_ABAJO} className="stroke-border" strokeWidth={1} />

        {/* curva de regresión */}
        <path d={curvaPath} fill="none" className="stroke-accent" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />

        {/* instrumentos: línea punteada hasta la curva (residuo) + punto coloreado según barato/caro + etiquetas */}
        {coords.map((c) => (
          <g key={c.ticker}>
            <line x1={c.cx} y1={c.cy} x2={c.cx} y2={c.curvaY} className="stroke-border" strokeWidth={1} strokeDasharray="2,2" />
            <circle
              cx={c.cx}
              cy={c.cy}
              r={4.5}
              className={c.barato ? "fill-foreground stroke-background" : "fill-muted-foreground stroke-background"}
              strokeWidth={1.5}
            />
            <text x={c.cx} y={c.cy - 11} textAnchor="middle" className="fill-foreground text-[0.65rem] font-semibold">
              {c.ticker}
            </text>
            <text x={c.cx} y={ALTO - PADDING_ABAJO + 16} textAnchor="middle" className="fill-muted-foreground text-[0.6rem]">
              {formatoEjeX(c.x)}
            </text>
          </g>
        ))}

        <text x={(PADDING_IZQ + ANCHO - PADDING_DER) / 2} y={ALTO - 6} textAnchor="middle" className="fill-muted-foreground text-[0.6rem]">
          {etiquetaEjeX}
        </text>
      </svg>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.7rem] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-foreground" /> {etiquetaBarato}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-muted-foreground" /> {etiquetaCaro}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-accent" /> Curva de regresión
        </span>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border/40 pt-3">
        <div>
          <p className="text-[0.7rem] text-muted-foreground">R² del ajuste</p>
          <p className="font-mono text-sm font-semibold text-foreground">{formatPrice(bondadAjuste * 100)}%</p>
        </div>
        <div>
          <p className="text-[0.7rem] text-muted-foreground">TIR promedio</p>
          <p className="font-mono text-sm font-semibold text-foreground">{formatPrice(tirPromedio)}%</p>
        </div>
        <div>
          <p className="text-[0.7rem] text-muted-foreground">Desvío estándar</p>
          <p className="font-mono text-sm font-semibold text-foreground">{formatPrice(dispersion)} pp</p>
        </div>
        <div>
          <p className="text-[0.7rem] text-muted-foreground">{etiquetaBaratosCaros}</p>
          <p className="font-mono text-sm font-semibold text-foreground">
            {baratos} / {caros}
          </p>
        </div>
      </div>
    </div>
  );
}
