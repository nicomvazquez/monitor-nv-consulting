import { formatPercent, formatPrice } from "@/lib/format";
import type { CriptoResumen } from "@/lib/resumenDia/datos";

export function CriptoHoyResumenDia({ cripto }: { cripto: CriptoResumen }) {
  const { btcVariacion24hPct, fearGreed, dolarCripto } = cripto;

  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold text-foreground">Cripto hoy</h4>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <p>
          BTC 24h:{" "}
          {btcVariacion24hPct !== null ? (
            <span className={`font-mono font-semibold tabular-nums ${btcVariacion24hPct >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {formatPercent(btcVariacion24hPct)}
            </span>
          ) : (
            <span className="text-muted-foreground/50">N/D</span>
          )}
        </p>
        <p>
          Fear &amp; Greed:{" "}
          {fearGreed ? (
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {fearGreed.puntaje} ({fearGreed.clasificacion})
            </span>
          ) : (
            <span className="text-muted-foreground/50">N/D</span>
          )}
        </p>
      </div>
      {dolarCripto.estado === "ok" ? (
        <p className="text-xs text-muted-foreground">
          Dólar cripto {formatPrice(dolarCripto.valor.mejorReferencia.venta)} ({dolarCripto.valor.mejorReferencia.etiqueta}) · vs. MEP{" "}
          <span className="font-mono tabular-nums">{formatPercent(dolarCripto.valor.brechaVsMepPct)}</span> · vs. CCL{" "}
          <span className="font-mono tabular-nums">{formatPercent(dolarCripto.valor.brechaVsCclPct)}</span>
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">{dolarCripto.detalle}</p>
      )}
    </div>
  );
}
