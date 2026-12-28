import { calcularFdvMcapRatio, UMBRAL_ALERTA_FDV_MCAP } from "@/lib/cripto/screenerAnalytics";
import { formatTasa, formatVolumen } from "@/lib/format";

function Celda({ etiqueta, valor, alerta = false }: { etiqueta: string; valor: React.ReactNode; alerta?: boolean }) {
  return (
    <div>
      <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">{etiqueta}</p>
      <p className={`font-mono text-sm font-semibold tabular-nums ${alerta ? "text-amber-400" : "text-foreground"}`}>{valor}</p>
    </div>
  );
}

/** FDV/MCap ya sale de `perfil` (CoinGecko, sin pedido nuevo); TVL/Fees solo si el símbolo mapea a una chain/protocolo en DefiLlama — "—" si no aplica. */
export function BloqueOnChainCripto({
  fdvUsd,
  marketCapUsd,
  tvlUsd,
  fees24hUsd,
  circulantePct,
}: {
  fdvUsd: number;
  marketCapUsd: number;
  tvlUsd: number | null;
  fees24hUsd: number | null;
  circulantePct: number | null;
}) {
  const ratio = calcularFdvMcapRatio(fdvUsd, marketCapUsd);
  const alerta = ratio != null && ratio > UMBRAL_ALERTA_FDV_MCAP;

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4">
      <Celda etiqueta="FDV / Market Cap" valor={ratio != null ? `${ratio.toFixed(2)}x` : "—"} alerta={alerta} />
      <Celda etiqueta="TVL" valor={tvlUsd != null ? `US$ ${formatVolumen(tvlUsd)}` : "—"} />
      <Celda etiqueta="Fees / revenue 24h" valor={fees24hUsd != null ? `US$ ${formatVolumen(fees24hUsd)}` : "—"} />
      <Celda etiqueta="% circulante" valor={circulantePct != null ? formatTasa(circulantePct) : "—"} />
    </div>
  );
}
