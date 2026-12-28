import type { CRYPTOS_SIMBOLOS } from "@/lib/binance/config";

export type CategoriaCripto = "L1" | "L2" | "DeFi" | "AI" | "RWA" | "Meme" | "Otro";

/**
 * Clasificación curada a mano (igual criterio que `CRYPTOS_NOMBRES`): no hay
 * un endpoint gratis que devuelva "Layer 1 / DeFi / AI / RWA" por símbolo en
 * un solo pedido para las 30 monedas de una — las categorías de CoinGecko
 * vienen solo en el detalle por-moneda (`/coins/{id}`), no en el batch
 * `/coins/markets`. Ninguna de las 30 es, hoy, una L2 reconocida — el pill
 * "Layer 2" queda vacío (honesto: 0 resultados, no se fuerza un match).
 */
export const CATEGORIA_POR_SIMBOLO: Record<(typeof CRYPTOS_SIMBOLOS)[number], CategoriaCripto> = {
  BTC: "L1",
  ETH: "L1",
  BNB: "L1",
  XRP: "L1",
  SOL: "L1",
  TRX: "L1",
  ZEC: "L1",
  HYPE: "DeFi",
  DOGE: "Meme",
  LINK: "DeFi",
  ADA: "L1",
  XLM: "L1",
  BCH: "L1",
  NEAR: "L1",
  UNI: "DeFi",
  LTC: "L1",
  AVAX: "L1",
  SUI: "L1",
  HBAR: "L1",
  QNT: "DeFi",
  GRAM: "L1",
  SHIB: "Meme",
  TAO: "AI",
  PEPE: "Meme",
  ENA: "DeFi",
  AAVE: "DeFi",
  ONDO: "RWA",
  PUMP: "Meme",
  ASTER: "DeFi",
  DOT: "L1",
};
