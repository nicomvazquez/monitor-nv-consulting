import { formatPercent, formatPrice } from "@/lib/format";
import { formatearRecomendacion, type Rango52Semanas } from "@/lib/yahoofinance/stockDetailAnalytics";

function Kpi({ titulo, children, guia }: { titulo: string; children: React.ReactNode; guia?: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border/60 bg-card/40 p-3">
      <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">{titulo}</p>
      {children}
      {guia && <p className="text-[0.65rem] leading-snug text-muted-foreground/70">{guia}</p>}
    </div>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <span className="font-mono text-xs font-semibold tabular-nums text-foreground">{valor}</span>
    </div>
  );
}

/**
 * Franja de 5 KPIs ejecutivos que reemplaza la antigua grilla de 8 tarjetas
 * planas: agrupa por pregunta de negocio ("¿qué tan caro está? ¿rinde? ¿está
 * endeudado? ¿qué dicen los analistas?") en vez de por módulo de Yahoo.
 */
export function KpiStripAccion({
  rango52,
  trailingPE,
  evEbitda,
  peSectorPromedio,
  roe,
  margenEbitda,
  margenNeto,
  deudaPatrimonio,
  ratioCorriente,
  deudaNetaEbitda,
  recommendationKey,
  targetMeanPrice,
  numeroAnalistas,
  upsidePct,
  guiaDidactica,
}: {
  rango52: Rango52Semanas | null;
  trailingPE: number | null;
  evEbitda: number | null;
  peSectorPromedio: number | null;
  roe: number | null;
  margenEbitda: number | null;
  margenNeto: number | null;
  deudaPatrimonio: number | null;
  ratioCorriente: number | null;
  deudaNetaEbitda: number | null;
  recommendationKey: string | null;
  targetMeanPrice: number | null;
  numeroAnalistas: number | null;
  upsidePct: number | null;
  guiaDidactica: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <Kpi titulo="Rango 52 semanas" guia={guiaDidactica ? "Dónde está el precio dentro del rango del último año, y cuánto cayó desde el máximo." : undefined}>
        {rango52 ? (
          <>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/40">
              <div className="h-full rounded-full bg-accent" style={{ width: `${rango52.posicionPct ?? 0}%` }} />
            </div>
            <Dato etiqueta="Mínimo" valor={formatPrice(rango52.minimo)} />
            <Dato etiqueta="Máximo" valor={formatPrice(rango52.maximo)} />
            <Dato etiqueta="Drawdown" valor={rango52.drawdownPct != null ? `${rango52.drawdownPct.toFixed(1)}%` : "-"} />
          </>
        ) : (
          <p className="text-xs text-muted-foreground">Sin datos suficientes.</p>
        )}
      </Kpi>

      <Kpi titulo="Valuación relativa" guia={guiaDidactica ? "P/E: veces que se paga la ganancia anual. EV/EBITDA: idem, pero sin depender de cómo se financia la empresa." : undefined}>
        <Dato etiqueta="P/E (trailing)" valor={trailingPE != null ? trailingPE.toFixed(1) : "-"} />
        <Dato etiqueta="EV / EBITDA" valor={evEbitda != null ? evEbitda.toFixed(1) : "-"} />
        <Dato etiqueta="P/E prom. sector" valor={peSectorPromedio != null ? peSectorPromedio.toFixed(1) : "-"} />
      </Kpi>

      <Kpi titulo="Rentabilidad" guia={guiaDidactica ? "Qué tan eficiente es la empresa generando ganancias sobre lo que tiene invertido y sobre lo que factura." : undefined}>
        <Dato etiqueta="ROE" valor={roe != null ? formatPercent(roe * 100) : "-"} />
        <Dato etiqueta="Margen EBITDA" valor={margenEbitda != null ? formatPercent(margenEbitda * 100) : "-"} />
        <Dato etiqueta="Margen neto" valor={margenNeto != null ? formatPercent(margenNeto * 100) : "-"} />
      </Kpi>

      <Kpi titulo="Solvencia y endeudamiento" guia={guiaDidactica ? "Qué tan comprometida está la empresa con su deuda, y si puede pagar sus obligaciones de corto plazo." : undefined}>
        <Dato etiqueta="Deuda / patrimonio" valor={deudaPatrimonio != null ? deudaPatrimonio.toFixed(2) : "-"} />
        <Dato etiqueta="Ratio corriente" valor={ratioCorriente != null ? ratioCorriente.toFixed(2) : "-"} />
        <Dato etiqueta="Deuda neta / EBITDA" valor={deudaNetaEbitda != null ? `${deudaNetaEbitda.toFixed(1)}x` : "-"} />
      </Kpi>

      <Kpi titulo="Consenso de analistas" guia={guiaDidactica ? "Lo que opinan los analistas que cubren el papel, y cuánto creen que puede subir o bajar el precio." : undefined}>
        <Dato etiqueta="Recomendación" valor={formatearRecomendacion(recommendationKey)} />
        <Dato etiqueta="Precio objetivo" valor={targetMeanPrice != null ? formatPrice(targetMeanPrice) : "-"} />
        <Dato etiqueta="Upside" valor={upsidePct != null ? formatPercent(upsidePct) : "-"} />
        <Dato etiqueta="Analistas" valor={numeroAnalistas ?? "-"} />
      </Kpi>
    </div>
  );
}
