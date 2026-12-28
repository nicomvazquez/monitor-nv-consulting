import { calcularFdvMcapRatio, UMBRAL_ALERTA_FDV_MCAP } from "@/lib/cripto/screenerAnalytics";
import type { TermometroCiclo } from "@/lib/cripto/cryptoDetailAnalytics";
import type { EstadoDato } from "@/lib/cripto/estado";
import { formatTasa, formatVolumen } from "@/lib/format";

function Kpi({ titulo, estadoBadge, children, guia }: { titulo: string; estadoBadge?: React.ReactNode; children: React.ReactNode; guia?: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border/60 bg-card/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">{titulo}</p>
        {estadoBadge}
      </div>
      {children}
      {guia && <p className="text-[0.65rem] leading-snug text-muted-foreground/70">{guia}</p>}
    </div>
  );
}

function Dato({ etiqueta, valor, alerta = false }: { etiqueta: string; valor: React.ReactNode; alerta?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <span className={`font-mono text-xs font-semibold tabular-nums ${alerta ? "text-amber-400" : "text-foreground"}`}>{valor}</span>
    </div>
  );
}

/** Para "stale"/"partial"/"missing"/"error" — "ok" no se marca (es el caso default, sin ruido visual). */
function EstadoBadge({ dato }: { dato: EstadoDato<unknown> }) {
  if (dato.estado === "ok") return null;
  const estilos: Record<string, string> = {
    stale: "border-amber-400/25 bg-amber-400/10 text-amber-400",
    partial: "border-amber-400/25 bg-amber-400/10 text-amber-400",
    missing: "border-border bg-white/5 text-muted-foreground/70",
    error: "border-red-400/25 bg-red-400/10 text-red-400",
  };
  const etiquetas: Record<string, string> = { stale: "Desactualizado", partial: "Parcial", missing: "N/D", error: "Error" };
  return (
    <span title={dato.detalle} className={`rounded-full border px-1.5 py-0.5 text-[0.6rem] font-medium ${estilos[dato.estado]}`}>
      {etiquetas[dato.estado]}
    </span>
  );
}

export interface KpiMcapFdv {
  marketCapUsd: number;
  fdvUsd: number;
}
export interface KpiLiquidez {
  volumen24hUsd: number;
  ratioPct: number | null;
}
export interface KpiDerivadosSimbolo {
  oiUsd: number;
  oiVariacion24hPct: number;
  fundingRatePct: number;
}
export interface KpiOnChainSimbolo {
  tvlUsd: number | null;
  fees24hUsd: number | null;
}

/**
 * Franja de 5 KPIs ejecutivos de la ficha de cripto: dilución (MCap/FDV),
 * liquidez, derivados, on-chain y una lectura de ciclo — cada uno con su
 * propio estado explícito (`EstadoDato`) en vez de limitarse a mostrar
 * "N/D" sin explicar por qué falta.
 */
export function KpiStripCripto({
  mcapFdv,
  liquidez,
  derivados,
  onChain,
  termometro,
  guiaDidactica,
}: {
  mcapFdv: EstadoDato<KpiMcapFdv>;
  liquidez: EstadoDato<KpiLiquidez>;
  derivados: EstadoDato<KpiDerivadosSimbolo>;
  onChain: EstadoDato<KpiOnChainSimbolo>;
  termometro: TermometroCiclo | null;
  guiaDidactica: boolean;
}) {
  const ratioFdv = mcapFdv.estado === "ok" ? calcularFdvMcapRatio(mcapFdv.valor.fdvUsd, mcapFdv.valor.marketCapUsd) : null;
  const alertaDilucion = ratioFdv != null && ratioFdv > UMBRAL_ALERTA_FDV_MCAP;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <Kpi titulo="Market cap / FDV" estadoBadge={<EstadoBadge dato={mcapFdv} />} guia={guiaDidactica ? "FDV: cuánto valdría si estuviera en circulación todo el suministro máximo. FDV/MCap alto implica dilución futura." : undefined}>
        {mcapFdv.estado === "ok" ? (
          <>
            <Dato etiqueta="Market cap" valor={`US$ ${formatVolumen(mcapFdv.valor.marketCapUsd)}`} />
            <Dato etiqueta="FDV" valor={`US$ ${formatVolumen(mcapFdv.valor.fdvUsd)}`} />
            <Dato etiqueta="FDV / MCap" valor={ratioFdv != null ? `${ratioFdv.toFixed(2)}x` : "—"} alerta={alertaDilucion} />
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{mcapFdv.detalle ?? "Sin datos."}</p>
        )}
      </Kpi>

      <Kpi titulo="Liquidez 24h" estadoBadge={<EstadoBadge dato={liquidez} />} guia={guiaDidactica ? "Volumen/MCap: qué tan fácil es entrar o salir de una posición grande sin mover mucho el precio." : undefined}>
        {liquidez.estado === "ok" ? (
          <>
            <Dato etiqueta="Volumen 24h" valor={`US$ ${formatVolumen(liquidez.valor.volumen24hUsd)}`} />
            <Dato etiqueta="Vol. / MCap" valor={liquidez.valor.ratioPct != null ? formatTasa(liquidez.valor.ratioPct) : "—"} />
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{liquidez.detalle ?? "Sin datos."}</p>
        )}
      </Kpi>

      <Kpi titulo="Derivados (OI y funding)" estadoBadge={<EstadoBadge dato={derivados} />} guia={guiaDidactica ? "Funding positivo: los long pagan a los short (sesgo alcista en el mercado de futuros), y viceversa." : undefined}>
        {derivados.estado === "ok" ? (
          <>
            <Dato etiqueta="Open interest" valor={`US$ ${formatVolumen(derivados.valor.oiUsd)}`} />
            <Dato etiqueta="OI 24h" valor={formatTasa(derivados.valor.oiVariacion24hPct)} />
            <Dato etiqueta="Funding rate" valor={`${derivados.valor.fundingRatePct >= 0 ? "+" : ""}${derivados.valor.fundingRatePct.toFixed(4)}%`} />
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{derivados.detalle ?? "Sin futuro USDT-M en Binance."}</p>
        )}
      </Kpi>

      <Kpi titulo="On-chain (TVL y fees)" estadoBadge={<EstadoBadge dato={onChain} />} guia={guiaDidactica ? "TVL: valor total bloqueado en los contratos del protocolo. No aplica a monedas sin contratos propios (ej. Bitcoin)." : undefined}>
        {onChain.estado === "ok" ? (
          <>
            <Dato etiqueta="TVL" valor={onChain.valor.tvlUsd != null ? `US$ ${formatVolumen(onChain.valor.tvlUsd)}` : "—"} />
            <Dato etiqueta="Fees 24h" valor={onChain.valor.fees24hUsd != null ? `US$ ${formatVolumen(onChain.valor.fees24hUsd)}` : "—"} />
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{onChain.detalle ?? "No aplica a este activo."}</p>
        )}
      </Kpi>

      <Kpi
        titulo="Termómetro / ciclo"
        guia={guiaDidactica ? "Combina RSI propio, drawdown desde el ATH propio y el Fear & Greed del mercado general — una lectura de contexto, no una señal de compra/venta." : undefined}
      >
        {termometro ? (
          <>
            <p
              className={`text-xs font-semibold ${termometro.tono === "alcista" ? "text-emerald-400" : termometro.tono === "bajista" ? "text-red-400" : "text-muted-foreground"}`}
            >
              {termometro.etiqueta}
            </p>
            <ul className="flex flex-col gap-0.5 text-[0.65rem] text-muted-foreground">
              {termometro.detalle.map((linea) => (
                <li key={linea}>• {linea}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">Sin señales suficientes.</p>
        )}
      </Kpi>
    </div>
  );
}
