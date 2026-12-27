/**
 * Diccionario declarativo ticker → sector económico para el Panel Líder y el
 * Panel General de BYMA. No es exhaustivo a propósito: solo clasifica
 * tickers conocidos con confianza (empresas reales, clasificación pública);
 * cualquier símbolo que no aparezca acá cae en "Otros / Diversos" en vez de
 * adivinar una categoría. Si aparece un ticker nuevo que no matchea, agregar
 * su fila acá.
 */
export const SECTORES_BYMA = [
  "Bancos y Financiero",
  "Energía y Oil & Gas",
  "Utilities",
  "Materiales e Industria",
  "Agro y Real Estate",
  "Telecomunicaciones",
  "Otros / Diversos",
] as const;

export type SectorByma = (typeof SECTORES_BYMA)[number];

const SECTOR_OTROS: SectorByma = "Otros / Diversos";

const SECTOR_POR_TICKER: Record<string, SectorByma> = {
  // Bancos y Financiero
  GGAL: "Bancos y Financiero",
  BMA: "Bancos y Financiero",
  BBAR: "Bancos y Financiero",
  SUPV: "Bancos y Financiero",
  VALO: "Bancos y Financiero",
  BHIP: "Bancos y Financiero",
  BPAT: "Bancos y Financiero",
  BYMA: "Bancos y Financiero",

  // Energía y Oil & Gas
  YPFD: "Energía y Oil & Gas",
  PAMP: "Energía y Oil & Gas",
  TGSU2: "Energía y Oil & Gas",
  TGNO4: "Energía y Oil & Gas",
  CAPX: "Energía y Oil & Gas",
  VIST: "Energía y Oil & Gas",

  // Utilities (distribución/transporte eléctrico y de gas, generación)
  EDN: "Utilities",
  TRAN: "Utilities",
  CEPU: "Utilities",
  CECO2: "Utilities",
  METR: "Utilities",
  CGPA2: "Utilities",

  // Materiales e Industria
  TXAR: "Materiales e Industria",
  LOMA: "Materiales e Industria",
  ALUA: "Materiales e Industria",
  MIRG: "Materiales e Industria",
  HARG: "Materiales e Industria",
  FERR: "Materiales e Industria",
  LONG: "Materiales e Industria",
  DYCA: "Materiales e Industria",
  AGRO: "Materiales e Industria",

  // Agro y Real Estate
  CRES: "Agro y Real Estate",
  IRSA: "Agro y Real Estate",
  IRCP: "Agro y Real Estate",
  LEDE: "Agro y Real Estate",

  // Telecomunicaciones
  TECO2: "Telecomunicaciones",
  CVH: "Telecomunicaciones",
};

export function sectorDe(simbolo: string): SectorByma {
  return SECTOR_POR_TICKER[simbolo.toUpperCase()] ?? SECTOR_OTROS;
}
