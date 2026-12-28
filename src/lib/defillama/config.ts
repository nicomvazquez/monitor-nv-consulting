export const DEFILLAMA_BASE_URL = "https://api.llama.fi";
export const DEFILLAMA_STABLECOINS_URL = "https://stablecoins.llama.fi";

/** TVL/stablecoins son livianos y cambian poco intradía; `fees` es pesado (~7MB), se cachea más tiempo aparte (ver `fees.ts`). */
export const REVALIDATE_SECONDS_DEFILLAMA = 15 * 60;

/**
 * Nombre de chain en DefiLlama (`/v2/chains`) para cada símbolo que ya
 * mostramos y que ES una L1/L2 con TVL propio — verificado a mano contra la
 * respuesta real. Los que no están acá (tokens de protocolo, no de chain,
 * ej. UNI/AAVE/LINK) no tienen TVL de chain: quedan en "—", no se inventa.
 */
export const CHAIN_DEFILLAMA_POR_SIMBOLO: Partial<Record<string, string>> = {
  ETH: "Ethereum",
  BNB: "BSC",
  SOL: "Solana",
  TRX: "Tron",
  ADA: "Cardano",
  AVAX: "Avalanche",
  NEAR: "Near",
  SUI: "Sui",
  HBAR: "Hedera",
  DOT: "Polkadot",
  GRAM: "TON",
};

/**
 * Prefijo de protocolo en `/overview/fees` para cada símbolo que ES, además o
 * en vez de una chain, un protocolo con fees propios — verificado a mano
 * contra el payload real: DefiLlama separa cada versión/producto como
 * entradas propias (ej. "Uniswap V3", "Hyperliquid Perps", "Aave V3"), así
 * que se suman todas las que empiezan con el prefijo para el total real del
 * proyecto (mismo criterio que usa el dashboard de DefiLlama). `ETH`/`SOL`/
 * etc. usan el nombre de chain (fees de red), no esto. `TAO` no tiene
 * entrada en `/overview/fees`: queda sin mapear, "—".
 */
export const PREFIJO_FEES_POR_SIMBOLO: Partial<Record<string, string>> = {
  HYPE: "Hyperliquid",
  UNI: "Uniswap",
  AAVE: "Aave",
  ENA: "Ethena",
  LINK: "Chainlink",
};
