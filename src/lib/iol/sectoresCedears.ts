/**
 * Diccionario declarativo ticker → sector económico para los CEDEARs de
 * `/acciones-internacionales`. El símbolo del CEDEAR coincide con el ticker
 * de la empresa original en EE.UU. (ver `getHistoricoOhlcv` en
 * `lib/yahoofinance/fundamentals.ts`), así que el sector es el de esa
 * empresa — no uno inventado para el CEDEAR en sí. No es exhaustivo a
 * propósito: solo clasifica tickers conocidos con confianza (empresas
 * reales, clasificación pública); cualquier símbolo que no aparezca acá cae
 * en "Otros / Diversos" en vez de adivinar una categoría. Si aparece un
 * ticker nuevo que no matchea, agregar su fila acá.
 */
export const SECTORES_CEDEARS = [
  "Tecnología",
  "Finanzas",
  "Consumo discrecional",
  "Consumo básico",
  "Salud",
  "Energía",
  "Industrial",
  "Comunicación y Media",
  "Materiales",
  "Real Estate",
  "ETFs / Índices",
  "Otros / Diversos",
] as const;

export type SectorCedear = (typeof SECTORES_CEDEARS)[number];

const SECTOR_OTROS: SectorCedear = "Otros / Diversos";

const SECTOR_POR_TICKER: Record<string, SectorCedear> = {
  // Tecnología
  AAPL: "Tecnología",
  MSFT: "Tecnología",
  GOOGL: "Tecnología",
  GOOG: "Tecnología",
  NVDA: "Tecnología",
  META: "Tecnología",
  AMD: "Tecnología",
  INTC: "Tecnología",
  CRM: "Tecnología",
  ORCL: "Tecnología",
  ADBE: "Tecnología",
  CSCO: "Tecnología",
  IBM: "Tecnología",
  QCOM: "Tecnología",
  TXN: "Tecnología",
  AVGO: "Tecnología",
  NOW: "Tecnología",
  SNOW: "Tecnología",
  PLTR: "Tecnología",
  SHOP: "Tecnología",
  MU: "Tecnología",
  SNDK: "Tecnología",
  IREN: "Tecnología",
  MSTR: "Tecnología",
  ANT: "Tecnología",
  DELL: "Tecnología",
  HPQ: "Tecnología",
  PANW: "Tecnología",
  CRWD: "Tecnología",
  SPCX: "Tecnología",

  // Finanzas
  JPM: "Finanzas",
  BAC: "Finanzas",
  WFC: "Finanzas",
  C: "Finanzas",
  GS: "Finanzas",
  MS: "Finanzas",
  V: "Finanzas",
  MA: "Finanzas",
  AXP: "Finanzas",
  PYPL: "Finanzas",
  SQ: "Finanzas",
  COIN: "Finanzas",
  SCHW: "Finanzas",
  BLK: "Finanzas",

  // Consumo discrecional
  AMZN: "Consumo discrecional",
  TSLA: "Consumo discrecional",
  HD: "Consumo discrecional",
  NKE: "Consumo discrecional",
  SBUX: "Consumo discrecional",
  MCD: "Consumo discrecional",
  DIS: "Consumo discrecional",
  BKNG: "Consumo discrecional",
  MELI: "Consumo discrecional",
  UBER: "Consumo discrecional",
  ABNB: "Consumo discrecional",

  // Consumo básico
  KO: "Consumo básico",
  PEP: "Consumo básico",
  WMT: "Consumo básico",
  PG: "Consumo básico",
  PM: "Consumo básico",
  MO: "Consumo básico",
  CL: "Consumo básico",
  KHC: "Consumo básico",

  // Salud
  JNJ: "Salud",
  PFE: "Salud",
  UNH: "Salud",
  ABBV: "Salud",
  MRK: "Salud",
  LLY: "Salud",
  TMO: "Salud",
  ABT: "Salud",
  CVS: "Salud",

  // Energía
  XOM: "Energía",
  CVX: "Energía",
  VIST: "Energía",
  PBR: "Energía",
  COP: "Energía",
  SLB: "Energía",

  // Industrial
  BA: "Industrial",
  CAT: "Industrial",
  GE: "Industrial",
  MMM: "Industrial",
  UPS: "Industrial",
  HON: "Industrial",
  LMT: "Industrial",
  RTX: "Industrial",
  DE: "Industrial",

  // Comunicación y Media
  NFLX: "Comunicación y Media",
  T: "Comunicación y Media",
  VZ: "Comunicación y Media",
  CMCSA: "Comunicación y Media",
  WBD: "Comunicación y Media",

  // Materiales
  MP: "Materiales",
  FCX: "Materiales",
  NEM: "Materiales",
  VALE: "Materiales",

  // Real Estate
  AMT: "Real Estate",
  PLD: "Real Estate",

  // ETFs / Índices
  SPY: "ETFs / Índices",
  QQQ: "ETFs / Índices",
  TQQQ: "ETFs / Índices",
  DIA: "ETFs / Índices",
  IWM: "ETFs / Índices",
  GLD: "ETFs / Índices",
  SLV: "ETFs / Índices",
  IBIT: "ETFs / Índices",
  XLF: "ETFs / Índices",
  XLE: "ETFs / Índices",
  XLK: "ETFs / Índices",
  EEM: "ETFs / Índices",
  VOO: "ETFs / Índices",
};

export function sectorDe(simbolo: string): SectorCedear {
  return SECTOR_POR_TICKER[simbolo.toUpperCase()] ?? SECTOR_OTROS;
}
