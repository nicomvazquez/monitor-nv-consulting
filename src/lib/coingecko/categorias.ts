import { coingeckoFetch } from "./client";
import { REVALIDATE_SECONDS_COINGECKO } from "./config";

interface CoinGeckoCategoria {
  id: string;
  market_cap_change_24h: number | null;
}

/**
 * Ids reales de `/coins/categories` (verificados a mano) para las narrativas
 * que pidió el panel. `7D`/`30D` no están disponibles gratis en este
 * endpoint (solo trae `market_cap_change_24h`) — no se inventan, quedan
 * fuera del todo en vez de mostrar un número de otro período con esa
 * etiqueta.
 */
const NARRATIVAS: { id: string; etiqueta: string }[] = [
  { id: "artificial-intelligence", etiqueta: "AI" },
  { id: "layer-2", etiqueta: "L2" },
  { id: "decentralized-finance-defi", etiqueta: "DeFi" },
  { id: "meme-token", etiqueta: "Memes" },
  { id: "layer-1", etiqueta: "L1" },
  { id: "real-world-assets-rwa", etiqueta: "RWA" },
  { id: "stablecoins", etiqueta: "Stablecoins" },
];

export interface RotacionNarrativa {
  etiqueta: string;
  variacion24hPct: number;
}

export async function getRotacionNarrativas(): Promise<RotacionNarrativa[] | null> {
  try {
    const categorias = await coingeckoFetch<CoinGeckoCategoria[]>("/coins/categories", { revalidateSeconds: REVALIDATE_SECONDS_COINGECKO });
    const porId = new Map(categorias.map((c) => [c.id, c]));

    const filas = NARRATIVAS.map(({ id, etiqueta }): RotacionNarrativa | null => {
      const categoria = porId.get(id);
      if (!categoria || categoria.market_cap_change_24h === null) return null;
      return { etiqueta, variacion24hPct: categoria.market_cap_change_24h };
    }).filter((f): f is RotacionNarrativa => f !== null);

    return filas.length > 0 ? filas.sort((a, b) => b.variacion24hPct - a.variacion24hPct) : null;
  } catch (cause) {
    console.error("[coingecko-categorias]", cause);
    return null;
  }
}
