import { DEFILLAMA_STABLECOINS_URL, REVALIDATE_SECONDS_DEFILLAMA } from "./config";
import type { DefiLlamaStablecoinChartPunto, DefiLlamaStablecoinsRespuesta } from "./types";

async function llamaFetch<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS_DEFILLAMA } });
    if (!response.ok) {
      console.error(`[defillama:stablecoins] ${url} → ${response.status} ${response.statusText}`);
      return null;
    }
    return (await response.json()) as T;
  } catch (cause) {
    console.error("[defillama:stablecoins]", cause);
    return null;
  }
}

export interface StablecoinLider {
  simbolo: string;
  circulanteUsd: number;
}

export interface ResumenStablecoins {
  totalUsd: number;
  variacion7dUsd: number;
  lideres: StablecoinLider[];
}

/** Supply global de stablecoins (circulante USD) + variación semanal (en dólares) + reparto USDT/USDC/DAI, todo gratis y sin key. */
export async function getResumenStablecoins(): Promise<ResumenStablecoins | null> {
  const [historico, assets] = await Promise.all([
    llamaFetch<DefiLlamaStablecoinChartPunto[]>(`${DEFILLAMA_STABLECOINS_URL}/stablecoincharts/all`),
    llamaFetch<DefiLlamaStablecoinsRespuesta>(`${DEFILLAMA_STABLECOINS_URL}/stablecoins?includePrices=false`),
  ]);
  if (!historico || historico.length === 0) return null;

  const ultimos = historico.slice(-8);
  const totalUsd = ultimos[ultimos.length - 1].totalCirculatingUSD.peggedUSD ?? 0;
  const hace7d = ultimos[0].totalCirculatingUSD.peggedUSD ?? totalUsd;
  const variacion7dUsd = totalUsd - hace7d;

  const simbolosLideres = ["USDT", "USDC", "DAI"];
  const lideres = simbolosLideres
    .map((simbolo): StablecoinLider | null => {
      const asset = assets?.peggedAssets.find((a) => a.symbol === simbolo);
      const circulanteUsd = asset?.circulating.peggedUSD;
      return circulanteUsd != null ? { simbolo, circulanteUsd } : null;
    })
    .filter((l): l is StablecoinLider => l !== null);

  return { totalUsd, variacion7dUsd, lideres };
}
