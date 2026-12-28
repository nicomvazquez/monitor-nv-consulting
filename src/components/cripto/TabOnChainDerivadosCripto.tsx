import type { LongShortRatio, OiFundingSimbolo } from "@/lib/binanceFutures/derivados";
import { BloqueDerivadosCripto } from "./BloqueDerivadosCripto";
import { BloqueOnChainCripto } from "./BloqueOnChainCripto";

/** Pestaña "On-Chain & Derivados": reusa los dos bloques que ya mostraba la ficha vieja (`BloqueOnChainCripto`, `BloqueDerivadosCripto`), ahora agrupados en una sola pestaña en vez de dos tarjetas sueltas en la grilla plana. */
export function TabOnChainDerivadosCripto({
  fdvUsd,
  marketCapUsd,
  tvlUsd,
  fees24hUsd,
  circulantePct,
  oiFunding,
  longShort,
}: {
  fdvUsd: number;
  marketCapUsd: number;
  tvlUsd: number | null;
  fees24hUsd: number | null;
  circulantePct: number | null;
  oiFunding: OiFundingSimbolo | null;
  longShort: LongShortRatio | null;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">On-chain</h3>
        <BloqueOnChainCripto fdvUsd={fdvUsd} marketCapUsd={marketCapUsd} tvlUsd={tvlUsd} fees24hUsd={fees24hUsd} circulantePct={circulantePct} />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Derivados (Binance Futures)</h3>
        <BloqueDerivadosCripto oiFunding={oiFunding} longShort={longShort} />
      </div>
    </div>
  );
}
