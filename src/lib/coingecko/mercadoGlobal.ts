import { coingeckoFetch } from "./client";
import { COINGECKO_IDS, REVALIDATE_SECONDS_COINGECKO } from "./config";
import type { CoinGeckoMarketItem } from "./types";

/**
 * La dominancia real (sobre TODO el mercado) necesita `/global`, que en el
 * plan Demo de CoinGecko devuelve 401 (verificado a mano) — se aproxima con
 * el top-30 que ya se pide acá, que entre todas las monedas son la enorme
 * mayoría del market cap total. Mismo criterio que ya usaba `IndicadoresCripto`.
 */
/** Pública (no solo de uso interno): también la usa el screener de `/criptomonedas` para MCap/FDV/supply/sparkline de las 30 monedas en un solo pedido. */
export async function getMercadoTop30(): Promise<CoinGeckoMarketItem[]> {
  return coingeckoFetch<CoinGeckoMarketItem[]>(
    `/coins/markets?vs_currency=usd&ids=${COINGECKO_IDS.join(",")}&order=market_cap_desc&sparkline=true`,
    { revalidateSeconds: REVALIDATE_SECONDS_COINGECKO },
  );
}

function dominancia(monedas: CoinGeckoMarketItem[], id: string, marketCapTotal: number): number {
  const moneda = monedas.find((m) => m.id === id);
  return moneda ? (moneda.market_cap / marketCapTotal) * 100 : 0;
}

export interface MercadoGlobal {
  marketCapTotalUsd: number;
  variacion24hPct: number;
  dominanciaBtcPct: number;
  dominanciaEthPct: number;
  volumen24hUsd: number;
  /** Sparkline de 7D del PRECIO de BTC (no del market cap total, que no tiene fuente gratis) — rotulado así en la UI, no "market cap 7D". */
  sparklineBtc7d: number[] | null;
}

export async function getMercadoGlobal(): Promise<MercadoGlobal | null> {
  try {
    const monedas = await getMercadoTop30();
    const marketCapTotal = monedas.reduce((acc, m) => acc + m.market_cap, 0);
    const volumenTotal = monedas.reduce((acc, m) => acc + m.total_volume, 0);
    const variacionPonderada = monedas.reduce((acc, m) => acc + m.market_cap * m.market_cap_change_percentage_24h, 0) / marketCapTotal;
    const btc = monedas.find((m) => m.id === "bitcoin");

    return {
      marketCapTotalUsd: marketCapTotal,
      variacion24hPct: variacionPonderada,
      dominanciaBtcPct: dominancia(monedas, "bitcoin", marketCapTotal),
      dominanciaEthPct: dominancia(monedas, "ethereum", marketCapTotal),
      volumen24hUsd: volumenTotal,
      sparklineBtc7d: btc?.sparkline_in_7d?.price ?? null,
    };
  } catch (cause) {
    console.error("[coingecko-mercado-global]", cause);
    return null;
  }
}

interface AlternativeMeRespuesta {
  data: { value: string; value_classification: string; timestamp: string }[];
}

const CLASIFICACION_ES: Record<string, string> = {
  "Extreme Fear": "Miedo extremo",
  Fear: "Miedo",
  Neutral: "Neutral",
  Greed: "Codicia",
  "Extreme Greed": "Codicia extrema",
};

export interface FearGreed {
  puntaje: number;
  clasificacion: string;
  fecha: string;
}

/** Fear & Greed Index (alternative.me): encuesta de sentimiento de todo el mercado cripto — gratis, sin API key. `cantidad=2` para poder comparar contra ayer. */
export async function getFearGreedConHistorial(cantidad: number): Promise<FearGreed[] | null> {
  try {
    const response = await fetch(`https://api.alternative.me/fng/?limit=${cantidad}&format=json`, {
      next: { revalidate: REVALIDATE_SECONDS_COINGECKO },
    });
    if (!response.ok) return null;

    const { data } = (await response.json()) as AlternativeMeRespuesta;
    if (data.length === 0) return null;

    return data.map((punto) => ({
      puntaje: Number(punto.value),
      clasificacion: CLASIFICACION_ES[punto.value_classification] ?? punto.value_classification,
      fecha: new Date(Number(punto.timestamp) * 1000).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }),
    }));
  } catch (cause) {
    console.error("[fear-greed]", cause);
    return null;
  }
}

export interface FearGreedResumen {
  puntaje: number;
  clasificacion: string;
  fecha: string;
  ayer: number | null;
  mesAnterior: number | null;
}

/** 31 días: hoy + ayer (índice 1) + ~un mes atrás (índice 30) — un solo pedido para los 3. */
export async function getFearGreedResumen(): Promise<FearGreedResumen | null> {
  const historial = await getFearGreedConHistorial(31);
  const hoy = historial?.[0];
  if (!hoy) return null;

  return {
    puntaje: hoy.puntaje,
    clasificacion: hoy.clasificacion,
    fecha: hoy.fecha,
    ayer: historial[1]?.puntaje ?? null,
    mesAnterior: historial[30]?.puntaje ?? null,
  };
}
