import { calcularFdvMcapRatio, UMBRAL_ALERTA_FDV_MCAP } from "@/lib/cripto/screenerAnalytics";
import { formatVolumen } from "@/lib/format";

function BarraSupply({ etiqueta, valor, total, destacar = false }: { etiqueta: string; valor: number; total: number; destacar?: boolean }) {
  const pct = total > 0 ? Math.min(100, (valor / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{etiqueta}</span>
        <span className={`font-mono tabular-nums ${destacar ? "text-accent" : "text-foreground"}`}>
          {formatVolumen(valor)} ({pct.toFixed(1)}%)
        </span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-border/40">
        <div className={`h-full rounded-full ${destacar ? "bg-accent" : "bg-muted-foreground/40"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/**
 * Pestaña "Tokenomics & Unlocks": suministro circulante/total/máximo (barra
 * de progreso), ratio FDV/MCap con la misma alerta de dilución del screener,
 * y un bloque de unlocks explícitamente N/D — no hay ninguna fuente gratuita
 * conectada en esta app con el cronograma de vesting/desbloqueos por
 * proyecto (DefiLlama lo expone solo para un subconjunto, vía un endpoint
 * no integrado acá); mostrar fechas inventadas sería peor que no mostrar
 * nada, así que se aclara la ausencia en vez de aproximarla.
 */
export function TabTokenomicsCripto({
  supplyCirculante,
  supplyTotal,
  supplyMaximo,
  marketCapUsd,
  fdvUsd,
}: {
  supplyCirculante: number;
  supplyTotal: number | null;
  supplyMaximo: number | null;
  marketCapUsd: number;
  fdvUsd: number;
}) {
  const ratio = calcularFdvMcapRatio(fdvUsd, marketCapUsd);
  const alerta = ratio != null && ratio > UMBRAL_ALERTA_FDV_MCAP;
  const topeParaBarra = supplyMaximo ?? supplyTotal ?? supplyCirculante;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground">Suministro</h3>
        <BarraSupply etiqueta="Circulante" valor={supplyCirculante} total={topeParaBarra} destacar />
        {supplyTotal != null && <BarraSupply etiqueta="Total emitido" valor={supplyTotal} total={topeParaBarra} />}
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Suministro máximo</span>
          <span className="font-mono tabular-nums text-foreground">{supplyMaximo != null ? formatVolumen(supplyMaximo) : "Sin límite"}</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground">Dilución (FDV / Market Cap)</h3>
        <div className="rounded-xl border border-border/60 bg-card/40 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Market cap (circulante)</span>
            <span className="font-mono tabular-nums text-foreground">US$ {formatVolumen(marketCapUsd)}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">FDV (suministro máximo)</span>
            <span className="font-mono tabular-nums text-foreground">US$ {formatVolumen(fdvUsd)}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between border-t border-border/40 pt-1.5 text-xs">
            <span className="text-muted-foreground">Ratio FDV / MCap</span>
            <span className={`font-mono font-semibold tabular-nums ${alerta ? "text-amber-400" : "text-foreground"}`}>{ratio != null ? `${ratio.toFixed(2)}x` : "N/D"}</span>
          </div>
          {alerta && <p className="mt-2 text-[0.65rem] text-amber-400">Ratio por encima de {UMBRAL_ALERTA_FDV_MCAP}x: hay mucho más suministro por emitirse que circulando hoy.</p>}
        </div>

        <h3 className="text-sm font-semibold text-foreground">Unlocks / vesting</h3>
        <p className="rounded-xl border border-border/60 bg-card/40 p-3 text-xs text-muted-foreground">
          N/D — no hay una fuente gratuita conectada en esta app con el cronograma de desbloqueos de este proyecto. No se muestra para no inventar fechas o montos de unlock.
        </p>
      </div>
    </div>
  );
}
