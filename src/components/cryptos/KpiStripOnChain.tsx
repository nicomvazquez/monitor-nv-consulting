import { CeldaEstadoDato } from "@/components/cripto/CeldaEstadoDato";
import { MiniSparkline } from "@/components/ui/MiniSparkline";
import type { KpisOnChainCripto } from "@/lib/cripto/onChainKpis";
import { formatPercent, formatVolumen } from "@/lib/format";

function Tarjeta({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-[112px] flex-col gap-1.5 rounded-xl border border-border bg-card/40 px-3 py-2.5 transition-colors hover:border-accent/25">{children}</div>;
}
function Etiqueta({ children }: { children: React.ReactNode }) {
  return <p className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">{children}</p>;
}
function Valor({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-lg font-bold tabular-nums text-foreground">{children}</p>;
}
function Detalle({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <p className="text-[0.7rem] text-muted-foreground/80" title={title}>
      {children}
    </p>
  );
}

/** Franja de 4 KPIs On-Chain del Apartado 2 — TVL global, Fees/Revenue 24h, Supply de stablecoins (todos DefiLlama), y actividad de red (siempre N/D: sin fuente gratuita cross-chain). */
export function KpiStripOnChain({ kpis }: { kpis: KpisOnChainCripto }) {
  const { tvl, fees, stablecoins, actividadRed } = kpis;

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Tarjeta>
        <Etiqueta>TVL total (DeFi agregado)</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={tvl} formatear={(v) => `US$ ${formatVolumen(v.tvlTotalUsd)}`} />
        </Valor>
        {tvl.estado === "ok" ? (
          <>
            <Detalle>
              {formatPercent(tvl.valor.variacion7dPct)} 7D · líder {tvl.valor.lideres[0]?.chain ?? "—"}
            </Detalle>
            <MiniSparkline puntos={tvl.valor.sparkline30d} positivo={tvl.valor.variacion7dPct >= 0} />
          </>
        ) : (
          <Detalle>{tvl.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Transacciones diarias / actividad de red</Etiqueta>
        <Valor>N/D</Valor>
        <Detalle title={actividadRed.detalle}>Sin fuente gratuita cross-chain</Detalle>
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Fees / revenue de protocolos (24h)</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={fees} formatear={(v) => `US$ ${formatVolumen(v.total24hUsd)}`} />
        </Valor>
        {fees.estado === "ok" ? (
          <Detalle>
            vs. prom. 30D {formatPercent(fees.valor.variacionVs30dPct)} · top: {fees.valor.lideres.map((l) => l.nombre).join(", ") || "—"}
          </Detalle>
        ) : (
          <Detalle>{fees.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Stablecoin supply global</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={stablecoins} formatear={(v) => `US$ ${formatVolumen(v.totalUsd)}`} />
        </Valor>
        {stablecoins.estado === "ok" ? (
          <Detalle>
            {stablecoins.valor.variacion7dUsd >= 0 ? "+" : ""}
            {formatVolumen(stablecoins.valor.variacion7dUsd)} 7D ·{" "}
            {stablecoins.valor.lideres.map((l) => `${l.simbolo} ${formatVolumen(l.circulanteUsd)}`).join(" · ")}
          </Detalle>
        ) : (
          <Detalle>{stablecoins.detalle}</Detalle>
        )}
      </Tarjeta>
    </div>
  );
}
