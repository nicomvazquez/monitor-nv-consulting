import type { DatosPulsoCripto } from "@/lib/cripto/pulso";
import { formatPercent, formatPrice, formatVolumen } from "@/lib/format";
import { MiniSparkline } from "@/components/ui/MiniSparkline";
import { CeldaEstadoDato } from "./CeldaEstadoDato";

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
function Guia({ children }: { children: React.ReactNode }) {
  return <p className="mt-0.5 rounded-md bg-border/20 px-1.5 py-1 text-[0.65rem] leading-snug text-muted-foreground/90">{children}</p>;
}

function ArcoFearGreed({ puntaje }: { puntaje: number }) {
  const RADIO = 28;
  const circunferencia = Math.PI * RADIO;
  const avance = (puntaje / 100) * circunferencia;
  const color = puntaje >= 55 ? "stroke-emerald-400" : puntaje <= 45 ? "stroke-red-400" : "stroke-amber-400";

  return (
    <svg viewBox="0 0 68 36" className="h-8 w-16 flex-none" aria-hidden="true">
      <path d="M 4 34 A 28 28 0 0 1 64 34" fill="none" className="stroke-border" strokeWidth={6} strokeLinecap="round" />
      <path
        d="M 4 34 A 28 28 0 0 1 64 34"
        fill="none"
        className={color}
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray={`${avance} ${circunferencia}`}
      />
    </svg>
  );
}

function interpretacionFunding(pct: number): string {
  if (pct > 0.015) return "Apalancamiento largo recalentado";
  if (pct < -0.01) return "Cortos pagando — posible short squeeze";
  return "Apalancamiento equilibrado";
}

interface KpiStripPulsoProps {
  datos: DatosPulsoCripto;
  /** "ars": convierte los montos en USD (market cap, OI) a pesos vía el dólar cripto — el resto (%, dominancia, funding) no depende de la unidad. */
  unidad: "usd" | "ars";
  tasaArs: number | null;
  guiaDidactica: boolean;
}

export function KpiStripPulso({ datos, unidad, tasaArs, guiaDidactica }: KpiStripPulsoProps) {
  const { mercadoGlobal, fearGreed, dolarCriptoArs, derivados, basisAnualizadaPct } = datos;
  const prefijo = unidad === "ars" && tasaArs !== null ? "AR$" : "US$";
  const convertir = (montoUsd: number) => (unidad === "ars" && tasaArs !== null ? montoUsd * tasaArs : montoUsd);

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      <Tarjeta>
        <Etiqueta>Market cap global &amp; dominancia</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={mercadoGlobal} formatear={(v) => `${prefijo} ${formatVolumen(convertir(v.marketCapTotalUsd))}`} />
        </Valor>
        {mercadoGlobal.estado !== "missing" && mercadoGlobal.estado !== "error" ? (
          <>
            <Detalle>
              {formatPercent(mercadoGlobal.valor.variacion24hPct)} · BTC.D {mercadoGlobal.valor.dominanciaBtcPct.toFixed(1)}% · ETH.D{" "}
              {mercadoGlobal.valor.dominanciaEthPct.toFixed(1)}%
            </Detalle>
            {mercadoGlobal.valor.sparklineBtc7d && (
              <>
                <MiniSparkline puntos={mercadoGlobal.valor.sparklineBtc7d} positivo={mercadoGlobal.valor.variacion24hPct >= 0} />
                <p className="text-[0.6rem] text-muted-foreground/60">Tendencia BTC 7D (referencia)</p>
              </>
            )}
            {guiaDidactica && <Guia>Suma del market cap de las 30 monedas que seguimos (aprox. del total real) · BTC.D/ETH.D: qué parte de ese total es cada una.</Guia>}
          </>
        ) : (
          <Detalle>{mercadoGlobal.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Fear &amp; Greed Index</Etiqueta>
        <div className="flex items-center gap-2">
          <Valor>
            <CeldaEstadoDato dato={fearGreed} formatear={(v) => `${v.puntaje}`} />
          </Valor>
          {fearGreed.estado === "ok" && <ArcoFearGreed puntaje={fearGreed.valor.puntaje} />}
        </div>
        {fearGreed.estado === "ok" ? (
          <>
            <Detalle>
              {fearGreed.valor.clasificacion} · ayer {fearGreed.valor.ayer ?? "-"} · mes ant. {fearGreed.valor.mesAnterior ?? "-"}
            </Detalle>
            {guiaDidactica && <Guia>Encuesta de sentimiento de todo el mercado (alternative.me). Cerca de 0: pánico vendedor. Cerca de 100: euforia compradora.</Guia>}
          </>
        ) : (
          <Detalle>{fearGreed.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Dólar cripto (USDT/ARS)</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={dolarCriptoArs} formatear={(v) => formatPrice(v.mejorReferencia.venta)} />
        </Valor>
        {dolarCriptoArs.estado === "ok" ? (
          <>
            <Detalle>
              {dolarCriptoArs.valor.mejorReferencia.etiqueta} · vs. MEP {dolarCriptoArs.valor.brechaVsMepPct >= 0 ? "+" : ""}
              {dolarCriptoArs.valor.brechaVsMepPct.toFixed(2)}% · vs. CCL {dolarCriptoArs.valor.brechaVsCclPct >= 0 ? "+" : ""}
              {dolarCriptoArs.valor.brechaVsCclPct.toFixed(2)}%
            </Detalle>
            {guiaDidactica && <Guia>Mejor precio de venta de USDT en pesos entre los exchanges curados. La brecha mide cuánto más caro (o barato) sale contra el dólar MEP/CCL.</Guia>}
          </>
        ) : (
          <Detalle>{dolarCriptoArs.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Open interest (derivados)</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={derivados} formatear={(v) => `${prefijo} ${formatVolumen(convertir(v.oiTotalUsd))}`} />
        </Valor>
        {derivados.estado !== "missing" && derivados.estado !== "error" ? (
          <>
            <Detalle>
              {formatPercent(derivados.valor.oiVariacion24hPct)} · BTC {formatVolumen(convertir(derivados.valor.oiBtcUsd))} · ETH{" "}
              {formatVolumen(convertir(derivados.valor.oiEthUsd))} · Alts {formatVolumen(convertir(derivados.valor.oiAltcoinsUsd))}
            </Detalle>
            {guiaDidactica && <Guia>Plata total apostada en futuros (BTC, ETH + 6 altcoins líquidas, no &quot;todo el mercado&quot;). Sube = más apalancamiento nuevo entrando.</Guia>}
          </>
        ) : (
          <Detalle>{derivados.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Funding 8h &amp; basis anualizada</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={derivados} formatear={(v) => formatTasaFunding(v.fundingPromedioOiWeightedPct)} />
        </Valor>
        {derivados.estado !== "missing" && derivados.estado !== "error" ? (
          <>
            <Detalle title="Proxy: funding anualizado (3 pagos/día × 365) — no hay fuente gratuita de un futuro con vencimiento para una basis real.">
              {interpretacionFunding(derivados.valor.fundingPromedioOiWeightedPct)}
              {basisAnualizadaPct !== null && <> · basis≈ {basisAnualizadaPct >= 0 ? "+" : ""}{basisAnualizadaPct.toFixed(1)}%*</>}
            </Detalle>
            {guiaDidactica && (
              <Guia>Funding: lo que pagan los largos a los cortos (o viceversa) cada 8hs. Basis≈: ese funding anualizado — una aproximación, no la basis de un futuro con vencimiento.</Guia>
            )}
          </>
        ) : (
          <Detalle>{derivados.detalle}</Detalle>
        )}
      </Tarjeta>
    </div>
  );
}

function formatTasaFunding(pct: number): string {
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(4)}%`;
}
