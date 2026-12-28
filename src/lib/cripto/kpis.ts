import type { OiFundingSimbolo } from "@/lib/binanceFutures/derivados";
import type { DolarCriptoArs } from "@/lib/criptoya/ars";
import type { FearGreedResumen, MercadoGlobal } from "@/lib/coingecko/mercadoGlobal";
import { datoFaltante, datoOk, type EstadoDato } from "./estado";

export type KpiMercadoGlobal = MercadoGlobal;
export function construirKpiMercadoGlobal(mercado: MercadoGlobal | null): EstadoDato<KpiMercadoGlobal> {
  return mercado ? datoOk(mercado) : datoFaltante("No se pudo cargar el market cap global (CoinGecko).");
}

export type KpiFearGreed = FearGreedResumen;
export function construirKpiFearGreed(fearGreed: FearGreedResumen | null): EstadoDato<KpiFearGreed> {
  return fearGreed ? datoOk(fearGreed) : datoFaltante("No se pudo cargar el Fear & Greed Index (alternative.me).");
}

export interface KpiDolarCriptoArs {
  mejorReferencia: { etiqueta: string; venta: number };
  brechaVsMepPct: number;
  brechaVsCclPct: number;
}

/** Brecha = (dólar cripto / dólar fiat − 1) × 100 — positivo: el cripto cotiza más caro que el fiat equivalente. */
export function construirKpiDolarCriptoArs(dolarCripto: DolarCriptoArs | null, mep: number | null, ccl: number | null): EstadoDato<KpiDolarCriptoArs> {
  if (!dolarCripto?.mejorReferencia || mep === null || mep <= 0 || ccl === null || ccl <= 0) {
    return datoFaltante("Falta el dólar cripto (CriptoYa) o el MEP/CCL (dolarapi).");
  }
  const venta = dolarCripto.mejorReferencia.venta;
  return datoOk({
    mejorReferencia: dolarCripto.mejorReferencia,
    brechaVsMepPct: (venta / mep - 1) * 100,
    brechaVsCclPct: (venta / ccl - 1) * 100,
  });
}

export interface KpiDerivados {
  oiTotalUsd: number;
  oiVariacion24hPct: number;
  oiBtcUsd: number;
  oiEthUsd: number;
  oiAltcoinsUsd: number;
  fundingPromedioOiWeightedPct: number;
}

/** OI y funding "agregado" = suma/promedio ponderado de los símbolos de `SIMBOLOS_DERIVADOS_TODOS` (BTC, ETH + 6 altcoins líquidas) — no todo el mercado de futuros, ver `binanceFutures/config.ts`. */
export function construirKpiDerivados(porSimbolo: OiFundingSimbolo[]): EstadoDato<KpiDerivados> {
  if (porSimbolo.length === 0) return datoFaltante("No se pudo cargar Open Interest / funding (Binance Futures).");

  const oiTotalUsd = porSimbolo.reduce((acc, s) => acc + s.oiUsd, 0);
  const oiAyerTotalUsd = porSimbolo.reduce((acc, s) => acc + s.oiUsd / (1 + s.oiVariacion24hPct / 100), 0);
  const oiBtcUsd = porSimbolo.find((s) => s.simbolo === "BTC")?.oiUsd ?? 0;
  const oiEthUsd = porSimbolo.find((s) => s.simbolo === "ETH")?.oiUsd ?? 0;
  const fundingPromedioOiWeightedPct = porSimbolo.reduce((acc, s) => acc + s.fundingRatePct * s.oiUsd, 0) / oiTotalUsd;

  const valor: KpiDerivados = {
    oiTotalUsd,
    oiVariacion24hPct: oiAyerTotalUsd > 0 ? ((oiTotalUsd - oiAyerTotalUsd) / oiAyerTotalUsd) * 100 : 0,
    oiBtcUsd,
    oiEthUsd,
    oiAltcoinsUsd: oiTotalUsd - oiBtcUsd - oiEthUsd,
    fundingPromedioOiWeightedPct,
  };
  const incompleto = porSimbolo.length < 8;
  return incompleto ? { estado: "partial", valor, detalle: `Solo ${porSimbolo.length} de 8 símbolos respondieron.` } : datoOk(valor);
}
