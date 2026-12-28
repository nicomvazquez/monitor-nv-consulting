/** GET /api/{moneda}/ars — un objeto por exchange/P2P, clave = nombre interno de CriptoYa. */
export interface CriptoYaPuntaExchange {
  ask: number;
  totalAsk: number;
  bid: number;
  totalBid: number;
  time: number;
}

export type CriptoYaRespuestaArs = Record<string, CriptoYaPuntaExchange>;
