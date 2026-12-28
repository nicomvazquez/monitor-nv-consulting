import type { LongShortRatio, OiFundingSimbolo } from "@/lib/binanceFutures/derivados";
import { formatTasa, formatVolumen } from "@/lib/format";

function Celda({ etiqueta, valor }: { etiqueta: string; valor: React.ReactNode }) {
  return (
    <div>
      <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">{etiqueta}</p>
      <p className="font-mono text-sm font-semibold tabular-nums text-foreground">{valor}</p>
    </div>
  );
}

/** Derivados de un símbolo puntual: OI/funding (Binance Futures) + long/short — "—" si el par no tiene futuro USDT-M (no todas las 30 lo tienen igual de líquido). */
export function BloqueDerivadosCripto({ oiFunding, longShort }: { oiFunding: OiFundingSimbolo | null; longShort: LongShortRatio | null }) {
  if (!oiFunding) {
    return <p className="text-sm text-muted-foreground">Esta moneda no tiene futuro USDT-M en Binance, o no se pudo obtener el dato.</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4">
      <Celda etiqueta="Open interest" valor={`US$ ${formatVolumen(oiFunding.oiUsd)}`} />
      <Celda etiqueta="OI 24h" valor={formatTasa(oiFunding.oiVariacion24hPct)} />
      <Celda etiqueta="Funding rate" valor={`${oiFunding.fundingRatePct >= 0 ? "+" : ""}${oiFunding.fundingRatePct.toFixed(4)}%`} />
      <Celda etiqueta="Long / Short" valor={longShort ? `${longShort.longPct.toFixed(0)}% / ${longShort.shortPct.toFixed(0)}%` : "—"} />
    </div>
  );
}
