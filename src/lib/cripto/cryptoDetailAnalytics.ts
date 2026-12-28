import type { PuntoOhlcv } from "@/lib/iol/equityAnalytics";
import type { FearGreedResumen } from "@/lib/coingecko/mercadoGlobal";

/**
 * Capa pura de la ficha individual de cripto — todo lo que no es un fetch.
 * No duplica lo que ya existe en otros módulos puros de este mismo
 * directorio (`calcularFdvMcapRatio`/`UMBRAL_ALERTA_FDV_MCAP` en
 * `screenerAnalytics.ts`, `construirKpiDolarCriptoArs` en `kpis.ts`,
 * `calcularIndicadoresTecnicos`/`calcularSerieEma`/`calcularSma` en
 * `iol/equityAnalytics.ts`): solo lo nuevo que necesita esta ficha.
 */

/** Volumen 24h sobre market cap, en %: qué tan líquido es el activo respecto a su tamaño (no cuán "grande" es, para eso ya está el market cap). `null` si falta alguno de los dos o el market cap es 0. */
export function calcularLiquidezRatio(volumen24hUsd: number | null, marketCapUsd: number | null): number | null {
  if (volumen24hUsd == null || marketCapUsd == null || marketCapUsd <= 0) return null;
  return (volumen24hUsd / marketCapUsd) * 100;
}

export interface PuntoBase100 {
  fecha: string;
  activo: number | null;
  referencia: number | null;
}

/**
 * Indexa dos series OHLCV diarias a 100 en su primera fecha en común, para
 * compararlas en el mismo eje sin importar su precio absoluto ("Base 100
 * vs. BTC/ETH"). Se alinean por fecha calendario (`fecha` ya viene en
 * `YYYY-MM-DD` para velas diarias) — si una de las dos no tiene datos para
 * una fecha dada, ese punto queda en `null` en vez de arrastrar el último
 * valor conocido (no se inventa continuidad que no existe).
 */
export function calcularSerieBase100(serieActivo: PuntoOhlcv[], serieReferencia: PuntoOhlcv[]): PuntoBase100[] {
  if (serieActivo.length === 0 || serieReferencia.length === 0) return [];

  const porFechaActivo = new Map(serieActivo.map((p) => [p.fecha, p.cierre]));
  const porFechaReferencia = new Map(serieReferencia.map((p) => [p.fecha, p.cierre]));
  const fechas = [...new Set([...porFechaActivo.keys(), ...porFechaReferencia.keys()])].sort();

  const primeraFechaComun = fechas.find((fecha) => porFechaActivo.has(fecha) && porFechaReferencia.has(fecha));
  if (!primeraFechaComun) return [];

  const baseActivo = porFechaActivo.get(primeraFechaComun)!;
  const baseReferencia = porFechaReferencia.get(primeraFechaComun)!;

  return fechas
    .filter((fecha) => fecha >= primeraFechaComun)
    .map((fecha) => {
      const cierreActivo = porFechaActivo.get(fecha);
      const cierreReferencia = porFechaReferencia.get(fecha);
      return {
        fecha,
        activo: cierreActivo != null ? (cierreActivo / baseActivo) * 100 : null,
        referencia: cierreReferencia != null ? (cierreReferencia / baseReferencia) * 100 : null,
      };
    });
}

export type TonoCiclo = "alcista" | "bajista" | "neutral";
export interface TermometroCiclo {
  etiqueta: string;
  tono: TonoCiclo;
  detalle: string[];
}

/**
 * Lectura de ciclo de mercado a partir de 3 señales reales (ninguna
 * inventada): RSI del activo (sobrecompra/sobreventa), drawdown desde su
 * propio ATH, y el Fear & Greed Index — que es de TODO el mercado cripto,
 * no de este activo puntual, así que siempre se etiqueta como contexto
 * general, nunca como si fuera específico del símbolo. `null` solo si no
 * hay ninguna de las 3 señales disponibles.
 */
export function calcularTermometroCiclo({
  rsi14,
  drawdownDesdeAthPct,
  fearGreed,
}: {
  rsi14: number | null;
  drawdownDesdeAthPct: number | null;
  fearGreed: FearGreedResumen | null;
}): TermometroCiclo | null {
  if (rsi14 == null && drawdownDesdeAthPct == null && !fearGreed) return null;

  const detalle: string[] = [];
  let score = 0;

  if (rsi14 != null) {
    if (rsi14 >= 70) {
      score += 1;
      detalle.push(`RSI en ${rsi14.toFixed(0)}: zona de sobrecompra.`);
    } else if (rsi14 <= 30) {
      score -= 1;
      detalle.push(`RSI en ${rsi14.toFixed(0)}: zona de sobreventa.`);
    } else {
      detalle.push(`RSI en ${rsi14.toFixed(0)}: sin extremos.`);
    }
  }

  if (drawdownDesdeAthPct != null) {
    if (drawdownDesdeAthPct <= -50) {
      score -= 1;
      detalle.push(`${Math.abs(drawdownDesdeAthPct).toFixed(0)}% abajo de su ATH: corrección profunda.`);
    } else if (drawdownDesdeAthPct >= -10) {
      score += 1;
      detalle.push(`Solo ${Math.abs(drawdownDesdeAthPct).toFixed(0)}% abajo de su ATH: cerca de máximos.`);
    } else {
      detalle.push(`${Math.abs(drawdownDesdeAthPct).toFixed(0)}% abajo de su ATH.`);
    }
  }

  if (fearGreed) {
    if (fearGreed.puntaje >= 75) {
      score += 1;
      detalle.push(`Fear & Greed del mercado (no de este activo): ${fearGreed.puntaje} — ${fearGreed.clasificacion}.`);
    } else if (fearGreed.puntaje <= 25) {
      score -= 1;
      detalle.push(`Fear & Greed del mercado (no de este activo): ${fearGreed.puntaje} — ${fearGreed.clasificacion}.`);
    } else {
      detalle.push(`Fear & Greed del mercado (no de este activo): ${fearGreed.puntaje} — ${fearGreed.clasificacion}.`);
    }
  }

  const tono: TonoCiclo = score > 0 ? "alcista" : score < 0 ? "bajista" : "neutral";
  const etiqueta = tono === "alcista" ? "Zona de euforia / sobrecompra" : tono === "bajista" ? "Zona de pánico / sobreventa" : "Sin señales extremas";
  return { etiqueta, tono, detalle };
}
