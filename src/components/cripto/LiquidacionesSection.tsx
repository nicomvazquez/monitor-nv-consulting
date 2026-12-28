import Link from "next/link";
import type { LongShortRatio } from "@/lib/binanceFutures/derivados";
import type { EstadoDato } from "@/lib/cripto/estado";
import type { CrowdedTrade } from "@/lib/cripto/pulsoAnalytics";

const COLORES = { long: "bg-emerald-400", short: "bg-red-400" } as const;
const TONO_NIVEL: Record<CrowdedTrade["nivel"], string> = {
  alto: "border-red-500/30 bg-red-500/10 text-red-200",
  medio: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  bajo: "border-border bg-card/40 text-foreground/70",
};
const ETIQUETA_NIVEL: Record<CrowdedTrade["nivel"], string> = { alto: "Crowded", medio: "Parcial", bajo: "Sin consenso" };

function BarraRatio({ etiqueta, longPct, shortPct }: { etiqueta: string; longPct: number; shortPct: number }) {
  return (
    <div className="flex items-center gap-2 text-[0.7rem]">
      <span className="w-20 flex-none text-muted-foreground">{etiqueta}</span>
      <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-border/40">
        <div className={COLORES.long} style={{ width: `${longPct}%` }} />
        <div className={COLORES.short} style={{ width: `${shortPct}%` }} />
      </div>
      <span className="w-20 flex-none text-right font-mono tabular-nums text-muted-foreground">
        <span className="text-emerald-400">{longPct.toFixed(0)}%</span>/<span className="text-red-400">{shortPct.toFixed(0)}%</span>
      </span>
    </div>
  );
}

function FilaSimbolo({ simbolo, cuentas, topTraders }: { simbolo: string; cuentas?: LongShortRatio; topTraders?: LongShortRatio }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border/30 pb-2 last:border-0 last:pb-0">
      <Link href={`/tokenomics/${simbolo.toLowerCase()}`} className="text-xs font-medium text-foreground underline-offset-2 hover:text-accent hover:underline">
        {simbolo}
      </Link>
      {cuentas && <BarraRatio etiqueta="Cuentas" longPct={cuentas.longPct} shortPct={cuentas.shortPct} />}
      {topTraders && <BarraRatio etiqueta="Top traders" longPct={topTraders.longPct} shortPct={topTraders.shortPct} />}
    </div>
  );
}

interface LiquidacionesSectionProps {
  longShortRatio: EstadoDato<LongShortRatio[]>;
  topLongShortRatio: EstadoDato<LongShortRatio[]>;
  crowdedTrades: CrowdedTrade[];
  motivoLiquidaciones: string;
  guiaDidactica: boolean;
}

/**
 * El bloque de liquidaciones 24h queda deliberadamente sin dato: Binance no
 * expone un REST público con el total agregado del mercado (ver
 * `lib/cripto/pulso.ts`) — mostrar una cifra ahí sería inventarla. Los dos
 * long/short ratio (cuentas globales y top traders) sí son reales (Binance
 * Futures); el "radar de crowded trades" es una regla pura sobre esos datos,
 * no un pronóstico.
 */
export function LiquidacionesSection({ longShortRatio, topLongShortRatio, crowdedTrades, motivoLiquidaciones, guiaDidactica }: LiquidacionesSectionProps) {
  const porSimbolo = (lista: EstadoDato<LongShortRatio[]>, simbolo: string) =>
    lista.estado !== "missing" && lista.estado !== "error" ? lista.valor.find((r) => r.simbolo === simbolo) : undefined;

  const simbolos = Array.from(
    new Set([
      ...(longShortRatio.estado !== "missing" && longShortRatio.estado !== "error" ? longShortRatio.valor.map((r) => r.simbolo) : []),
      ...(topLongShortRatio.estado !== "missing" && topLongShortRatio.estado !== "error" ? topLongShortRatio.valor.map((r) => r.simbolo) : []),
    ]),
  );

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Liquidaciones 24h</h3>
        <p className="mt-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200" title={motivoLiquidaciones}>
          N/D — sin fuente gratuita confiable de liquidaciones agregadas del mercado.
        </p>
      </div>

      <div>
        <h3 className="mb-1.5 text-sm font-semibold text-foreground">Long / short ratio — cuentas vs. top traders</h3>
        {simbolos.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {simbolos.map((simbolo) => (
              <FilaSimbolo key={simbolo} simbolo={simbolo} cuentas={porSimbolo(longShortRatio, simbolo)} topTraders={porSimbolo(topLongShortRatio, simbolo)} />
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {(longShortRatio.estado === "missing" || longShortRatio.estado === "error" ? longShortRatio.detalle : undefined) ??
              (topLongShortRatio.estado === "missing" || topLongShortRatio.estado === "error" ? topLongShortRatio.detalle : undefined) ??
              "Sin datos de long/short ratio."}
          </p>
        )}
        {guiaDidactica && (
          <p className="mt-1.5 rounded-md bg-border/20 px-2 py-1 text-[0.7rem] leading-snug text-muted-foreground/90">
            &quot;Cuentas&quot;: % de cuentas largas/cortas (retail incluido). &quot;Top traders&quot;: ponderado por tamaño de posición — más representativo de la plata
            grande. Cuando difieren mucho, retail y los grandes están posicionados distinto.
          </p>
        )}
      </div>

      <div>
        <h3 className="mb-1.5 text-sm font-semibold text-foreground">Radar de crowded trades</h3>
        {crowdedTrades.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            {crowdedTrades.map((c) => (
              <div key={c.simbolo} className={"flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-xs " + TONO_NIVEL[c.nivel]}>
                <span className="flex-none font-semibold">{c.simbolo}</span>
                <span className="flex-none rounded-full bg-black/20 px-1.5 py-0.5 text-[0.65rem] font-medium">{ETIQUETA_NIVEL[c.nivel]}</span>
                <span className="text-foreground/80">{c.motivo}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Faltan datos de long/short u open interest para evaluar consenso.</p>
        )}
        {guiaDidactica && (
          <p className="mt-1.5 rounded-md bg-border/20 px-2 py-1 text-[0.7rem] leading-snug text-muted-foreground/90">
            Regla simple, no una señal de trading: mayoría de cuentas de un lado + funding que lo confirma + OI en alza = apalancamiento nuevo en consenso, más propenso
            a una cascada de liquidaciones si el precio se mueve en contra.
          </p>
        )}
      </div>
    </div>
  );
}
