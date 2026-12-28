export const BINANCE_FAPI_URL = "https://fapi.binance.com";

/** Mismo criterio de Vercel en `gru1` (San Pablo) que ya usa `lib/binance` — evita el bloqueo geográfico 451 de EE.UU. */
export const REVALIDATE_SECONDS_DERIVADOS = 5 * 60;

/**
 * No existe un desglose "BTC/ETH/Altcoins" gratis y listo en ningún endpoint
 * público — se arma sumando el Open Interest individual de estos pares
 * USDT-M (verificados a mano contra `/futures/data/openInterestHist`), los
 * más líquidos fuera de BTC/ETH. "Altcoins" en los KPIs de este panel
 * significa literalmente la suma de estos 6, no "todo el mercado".
 */
export const SIMBOLOS_ALTCOINS_OI = ["SOLUSDT", "XRPUSDT", "DOGEUSDT", "ADAUSDT", "AVAXUSDT", "LINKUSDT"] as const;
export const SIMBOLOS_DERIVADOS_TODOS = ["BTCUSDT", "ETHUSDT", ...SIMBOLOS_ALTCOINS_OI] as const;

/**
 * Para el screener de `/criptomonedas` (Apartado 2): a diferencia de
 * `SIMBOLOS_DERIVADOS_TODOS` (8 símbolos, fijo — no se toca para no alterar
 * el KPI ya shippeado del Apartado 1), acá se intenta el futuro USDT-M de
 * cada una de las 30 monedas que ya mostramos. Verificado a mano contra
 * `/fapi/v1/exchangeInfo`: 28 de 30 cotizan directo; SHIB y PEPE solo existen
 * como contratos reescalados `1000SHIBUSDT`/`1000PEPEUSDT` (sin impacto en
 * USD: `sumOpenInterestValue` y el funding rate no cambian por el factor de
 * escala del contrato, solo el open interest en unidades crudas).
 */
export const ALIAS_SIMBOLO_FUTUROS: Partial<Record<string, string>> = {
  SHIB: "1000SHIBUSDT",
  PEPE: "1000PEPEUSDT",
};

export function simboloFuturosDe(simbolo: string): string {
  return ALIAS_SIMBOLO_FUTUROS[simbolo] ?? `${simbolo}USDT`;
}
