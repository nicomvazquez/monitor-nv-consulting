import { CHAIN_DEFILLAMA_POR_SIMBOLO, DEFILLAMA_BASE_URL, REVALIDATE_SECONDS_DEFILLAMA } from "./config";
import type { DefiLlamaChain, DefiLlamaTvlPunto } from "./types";

async function llamaFetch<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS_DEFILLAMA } });
    if (!response.ok) {
      console.error(`[defillama] ${url} → ${response.status} ${response.statusText}`);
      return null;
    }
    return (await response.json()) as T;
  } catch (cause) {
    console.error(`[defillama] ${url}`, cause);
    return null;
  }
}

export interface TvlLider {
  chain: string;
  tvlUsd: number;
}

export interface ResumenTvl {
  tvlTotalUsd: number;
  variacion7dPct: number;
  lideres: TvlLider[];
  sparkline30d: number[];
}

/** TVL total del DeFi (todas las chains) + variación 7D + top 5 chains por TVL — todo de `/v2/historicalChainTvl` y `/v2/chains`, sin key. */
export async function getResumenTvl(): Promise<ResumenTvl | null> {
  const [historico, chains] = await Promise.all([
    llamaFetch<DefiLlamaTvlPunto[]>(`${DEFILLAMA_BASE_URL}/v2/historicalChainTvl`),
    llamaFetch<DefiLlamaChain[]>(`${DEFILLAMA_BASE_URL}/v2/chains`),
  ]);
  if (!historico || historico.length === 0) return null;

  const ultimos30 = historico.slice(-30);
  const tvlTotalUsd = ultimos30[ultimos30.length - 1].tvl;
  const hace7d = ultimos30[Math.max(0, ultimos30.length - 8)].tvl;
  const variacion7dPct = hace7d > 0 ? ((tvlTotalUsd - hace7d) / hace7d) * 100 : 0;

  const lideres = (chains ?? [])
    .filter((c) => c.tvl > 0)
    .sort((a, b) => b.tvl - a.tvl)
    .slice(0, 5)
    .map((c): TvlLider => ({ chain: c.name, tvlUsd: c.tvl }));

  return { tvlTotalUsd, variacion7dPct, lideres, sparkline30d: ultimos30.map((p) => p.tvl) };
}

/** TVL de la chain propia de un símbolo (ej. "ETH" → chain "Ethereum"), si la tiene. `null` si no aplica (tokens de protocolo, no de chain) o si falla el pedido. */
export async function getTvlPorChains(): Promise<Map<string, number> | null> {
  const chains = await llamaFetch<DefiLlamaChain[]>(`${DEFILLAMA_BASE_URL}/v2/chains`);
  if (!chains) return null;

  const porNombre = new Map(chains.map((c) => [c.name, c.tvl]));
  const resultado = new Map<string, number>();
  for (const [simbolo, nombreChain] of Object.entries(CHAIN_DEFILLAMA_POR_SIMBOLO)) {
    const tvl = nombreChain ? porNombre.get(nombreChain) : undefined;
    if (tvl != null) resultado.set(simbolo, tvl);
  }
  return resultado;
}
