import { CHAIN_DEFILLAMA_POR_SIMBOLO, DEFILLAMA_BASE_URL, PREFIJO_FEES_POR_SIMBOLO } from "./config";
import type { DefiLlamaFeesOverview } from "./types";

/**
 * Payload pesado (~9MB: ~3500 protocolos) — pasa el límite de 2MB del Data
 * Cache de Next (`next: { revalidate }` lo loguea como error y no cachea
 * nada), así que el cache lo maneja este módulo a mano, en memoria del
 * proceso: `cache: "no-store"` evita que Next intente cachearlo igual.
 */
const REVALIDATE_MS_FEES = 30 * 60 * 1000;
let cache: { datos: DefiLlamaFeesOverview; expiraEn: number } | null = null;

async function fetchFeesOverview(): Promise<DefiLlamaFeesOverview | null> {
  if (cache && cache.expiraEn > Date.now()) return cache.datos;

  const url = `${DEFILLAMA_BASE_URL}/overview/fees?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true`;
  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      console.error(`[defillama:fees] ${response.status} ${response.statusText}`);
      return cache?.datos ?? null;
    }
    const datos = (await response.json()) as DefiLlamaFeesOverview;
    cache = { datos, expiraEn: Date.now() + REVALIDATE_MS_FEES };
    return datos;
  } catch (cause) {
    console.error("[defillama:fees]", cause);
    return cache?.datos ?? null;
  }
}

export interface FeesLider {
  nombre: string;
  total24hUsd: number;
}

export interface ResumenFees {
  total24hUsd: number;
  promedio30dUsd: number;
  variacionVs30dPct: number;
  lideres: FeesLider[];
}

/** Fees/revenue agregado de todo el DeFi trackeado por DefiLlama: 24h vs. promedio de los últimos 30 días, y los 3 protocolos que más generan. */
export async function getResumenFees(): Promise<ResumenFees | null> {
  const overview = await fetchFeesOverview();
  if (!overview || overview.total24h == null) return null;

  const promedio30dUsd = overview.total30d != null ? overview.total30d / 30 : overview.total24h;
  const variacionVs30dPct = promedio30dUsd > 0 ? ((overview.total24h - promedio30dUsd) / promedio30dUsd) * 100 : 0;

  const lideres = [...overview.protocols]
    .filter((p): p is typeof p & { total24h: number } => p.total24h != null)
    .sort((a, b) => b.total24h - a.total24h)
    .slice(0, 3)
    .map((p): FeesLider => ({ nombre: p.name, total24hUsd: p.total24h }));

  return { total24hUsd: overview.total24h, promedio30dUsd, variacionVs30dPct, lideres };
}

/**
 * Fees 24h por símbolo, para la columna del screener y la ficha individual:
 * para chains (`CHAIN_DEFILLAMA_POR_SIMBOLO`) matchea el nombre exacto de
 * protocolo-chain (ej. "Ethereum"); para protocolos (`PREFIJO_FEES_POR_SIMBOLO`)
 * suma todas las entradas cuyo nombre empieza con el prefijo (DefiLlama
 * separa cada versión/producto como fila propia). Símbolos sin mapeo no
 * entran al resultado — el llamador los trata como "—", no como 0.
 */
export async function getFeesPorSimbolo(): Promise<Map<string, number> | null> {
  const overview = await fetchFeesOverview();
  if (!overview) return null;

  const resultado = new Map<string, number>();

  for (const [simbolo, nombreChain] of Object.entries(CHAIN_DEFILLAMA_POR_SIMBOLO)) {
    const protocolo = overview.protocols.find((p) => p.name === nombreChain);
    if (protocolo?.total24h != null) resultado.set(simbolo, protocolo.total24h);
  }

  for (const [simbolo, prefijo] of Object.entries(PREFIJO_FEES_POR_SIMBOLO)) {
    if (!prefijo) continue;
    const total = overview.protocols
      .filter((p) => p.name.startsWith(prefijo) && p.total24h != null)
      .reduce((acumulado, p) => acumulado + (p.total24h as number), 0);
    if (total > 0) resultado.set(simbolo, total);
  }

  return resultado;
}
