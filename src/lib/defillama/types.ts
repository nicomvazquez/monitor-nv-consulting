export interface DefiLlamaTvlPunto {
  date: number;
  tvl: number;
}

export interface DefiLlamaChain {
  name: string;
  tvl: number;
  tokenSymbol: string | null;
}

export interface DefiLlamaStablecoinChartPunto {
  date: string;
  totalCirculatingUSD: { peggedUSD?: number };
}

export interface DefiLlamaStablecoinAsset {
  name: string;
  symbol: string;
  circulating: { peggedUSD?: number };
}

export interface DefiLlamaStablecoinsRespuesta {
  peggedAssets: DefiLlamaStablecoinAsset[];
}

export interface DefiLlamaFeesProtocolo {
  name: string;
  total24h: number | null;
  category: string;
}

export interface DefiLlamaFeesOverview {
  total24h: number | null;
  total48hto24h: number | null;
  total7d: number | null;
  total30d: number | null;
  protocols: DefiLlamaFeesProtocolo[];
}
