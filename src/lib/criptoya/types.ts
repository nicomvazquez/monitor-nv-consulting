/** GET /api/{moneda}/ars — un objeto por exchange/P2P, clave = nombre interno de CriptoYa. */
export interface CriptoYaPuntaExchange {
  ask: number;
  totalAsk: number;
  bid: number;
  totalBid: number;
  time: number;
}

export type CriptoYaRespuestaArs = Record<string, CriptoYaPuntaExchange>;

/**
 * GET /api/dolar — mep/ccl vienen desglosados por bono (AL30/GD30/letras/BPO27 ×
 * 24hs/CI) y no se consumen acá (ver `dolar.ts`). No todas las puntas traen los
 * mismos campos: oficial y blue sí traen ask/bid, tarjeta y mayorista solo traen
 * "price" — de ahí que acá estén todos opcionales menos lo que siempre viene.
 */
export interface CriptoYaDolarPunta {
  price?: number;
  ask?: number;
  bid?: number;
  variation: number;
  timestamp: number;
}

/** Una de las 4 alternativas de bono dentro de "mep"/"ccl" — acá solo se consume "al30" (ver `dolar.ts`). */
export interface CriptoYaBono {
  "24hs": { price: number; variation: number; timestamp: number };
  ci: { price: number; variation: number; timestamp: number };
}

export interface CriptoYaRespuestaDolar {
  oficial: CriptoYaDolarPunta;
  blue: CriptoYaDolarPunta;
  mayorista: CriptoYaDolarPunta;
  tarjeta: CriptoYaDolarPunta;
  cripto: { usdt: CriptoYaDolarPunta };
  mep: { al30: CriptoYaBono };
  ccl: { al30: CriptoYaBono };
}
