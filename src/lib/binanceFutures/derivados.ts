import { BINANCE_FAPI_URL, REVALIDATE_SECONDS_DERIVADOS, SIMBOLOS_DERIVADOS_TODOS } from "./config";
import type {
  BinanceFundingRateHistPoint,
  BinanceLongShortRatioPoint,
  BinanceOpenInterestHistPoint,
  BinancePremiumIndex,
} from "./types";

async function fapiFetch<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${BINANCE_FAPI_URL}${path}`, { next: { revalidate: REVALIDATE_SECONDS_DERIVADOS } });
    if (!response.ok) {
      console.error(`[binance-futures] ${path} → ${response.status} ${response.statusText}`);
      return null;
    }
    return (await response.json()) as T;
  } catch (cause) {
    console.error(`[binance-futures] ${path}`, cause);
    return null;
  }
}

export interface OiFundingSimbolo {
  simbolo: string;
  oiUsd: number;
  oiVariacion24hPct: number;
  fundingRatePct: number;
}

/** De "1000SHIBUSDT" a "SHIB", de "BTCUSDT" a "BTC" — para mostrar el ticker real, nunca el símbolo reescalado del contrato. */
function simboloMostrable(symbolFuturos: string): string {
  return symbolFuturos.replace(/^1000/, "").replace("USDT", "");
}

/**
 * Open Interest (USD, vía `sumOpenInterestValue`) y funding vigente de cada
 * símbolo — `null` por símbolo si falla, no tira abajo a los demás.
 * `period=1d&limit=2` trae hoy y ayer en un solo pedido, así se deriva el
 * `% 24h` del OI sin pedir dos veces. `symbols` son símbolos de futuros
 * reales (ej. "BTCUSDT", "1000SHIBUSDT") — default: los 8 fijos del
 * Apartado 1, sin cambiar su KPI ya shippeado.
 */
export async function getOiFundingPorSimbolo(symbols: readonly string[] = SIMBOLOS_DERIVADOS_TODOS): Promise<OiFundingSimbolo[]> {
  const resultados = await Promise.all(
    symbols.map(async (symbol): Promise<OiFundingSimbolo | null> => {
      const [oiHist, premiumIndex] = await Promise.all([
        fapiFetch<BinanceOpenInterestHistPoint[]>(`/futures/data/openInterestHist?symbol=${symbol}&period=1d&limit=2`),
        fapiFetch<BinancePremiumIndex>(`/fapi/v1/premiumIndex?symbol=${symbol}`),
      ]);
      const oiAyer = oiHist?.[0] ? Number(oiHist[0].sumOpenInterestValue) : null;
      const oiHoy = oiHist?.[1] ? Number(oiHist[1].sumOpenInterestValue) : (oiHist?.[0] ? Number(oiHist[0].sumOpenInterestValue) : null);
      const fundingRatePct = premiumIndex ? Number(premiumIndex.lastFundingRate) * 100 : null;
      if (oiHoy === null || fundingRatePct === null) return null;
      const oiVariacion24hPct = oiAyer !== null && oiAyer > 0 ? ((oiHoy - oiAyer) / oiAyer) * 100 : 0;
      return { simbolo: simboloMostrable(symbol), oiUsd: oiHoy, oiVariacion24hPct, fundingRatePct };
    }),
  );
  return resultados.filter((r): r is OiFundingSimbolo => r !== null);
}

export interface LongShortRatio {
  simbolo: string;
  longPct: number;
  shortPct: number;
}

/** Ratio global de cuentas (no de posición/notional) — el que expone gratis el endpoint público. */
export async function getLongShortRatio(symbol: string): Promise<LongShortRatio | null> {
  const puntos = await fapiFetch<BinanceLongShortRatioPoint[]>(`/futures/data/globalLongShortAccountRatio?symbol=${symbol}&period=5m&limit=1`);
  const punto = puntos?.[0];
  if (!punto) return null;
  return { simbolo: simboloMostrable(symbol), longPct: Number(punto.longAccount) * 100, shortPct: Number(punto.shortAccount) * 100 };
}

/**
 * Ratio de las "top traders" (posición, no cuentas): mismo shape de respuesta
 * que `globalLongShortAccountRatio` (Binance documenta los 3 endpoints de la
 * familia `/futures/data/*LongShort*` con los mismos campos), ponderado por
 * tamaño de posición en vez de cantidad de cuentas — más representativo de
 * cómo está posicionada la plata grande que el ratio de cuentas globales.
 */
export async function getTopLongShortRatio(symbol: string): Promise<LongShortRatio | null> {
  const puntos = await fapiFetch<BinanceLongShortRatioPoint[]>(`/futures/data/topLongShortPositionRatio?symbol=${symbol}&period=5m&limit=1`);
  const punto = puntos?.[0];
  if (!punto) return null;
  return { simbolo: simboloMostrable(symbol), longPct: Number(punto.longAccount) * 100, shortPct: Number(punto.shortAccount) * 100 };
}

export interface PuntoOiFunding {
  fecha: string;
  oiUsd: number;
  fundingRatePromedioPct: number;
}

/**
 * OI diario + funding promedio del día de un símbolo, para el gráfico
 * combinado de 30 días del panel (selector BTC/ETH/SOL). Funding ocurre cada
 * 8hs (~3 eventos/día) — se promedian los del mismo día calendario UTC para
 * alinearlos con los puntos diarios de OI.
 */
export async function getHistorialOiFunding(symbol: string, dias = 30): Promise<PuntoOiFunding[] | null> {
  const [oiHist, fundingHist] = await Promise.all([
    fapiFetch<BinanceOpenInterestHistPoint[]>(`/futures/data/openInterestHist?symbol=${symbol}&period=1d&limit=${dias}`),
    fapiFetch<BinanceFundingRateHistPoint[]>(`/fapi/v1/fundingRate?symbol=${symbol}&limit=${dias * 3}`),
  ]);
  if (!oiHist || oiHist.length === 0) return null;

  const fundingPorDia = new Map<string, number[]>();
  for (const punto of fundingHist ?? []) {
    const dia = new Date(punto.fundingTime).toISOString().slice(0, 10);
    const lista = fundingPorDia.get(dia) ?? [];
    lista.push(Number(punto.fundingRate) * 100);
    fundingPorDia.set(dia, lista);
  }

  return oiHist.map((punto) => {
    const dia = new Date(punto.timestamp).toISOString().slice(0, 10);
    const fundingDelDia = fundingPorDia.get(dia) ?? [];
    const fundingRatePromedioPct = fundingDelDia.length > 0 ? fundingDelDia.reduce((a, b) => a + b, 0) / fundingDelDia.length : 0;
    return { fecha: dia, oiUsd: Number(punto.sumOpenInterestValue), fundingRatePromedioPct };
  });
}
