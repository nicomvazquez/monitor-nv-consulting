import { getCotizacionYahoo } from "./cotizacion";

export interface InfoAdr {
  /** Ticker en NYSE/NASDAQ, sin sufijo. */
  ticker: string;
  /** Cuántas acciones locales (BYMA) equivalen a 1 ADR. */
  accionesPorAdr: number;
}

/**
 * Ratio de acciones locales por ADR — ninguna fuente consultada (IOL,
 * dolarito.ar) publica esta tabla completa. Se calculó de forma empírica:
 * ratio = (precioAdrUsd × CCL) / precioLocalArs, con precios reales
 * simultáneos (Yahoo Finance ARS/USD + CCL de dolarapi.com, 2026-12-28).
 * Los 11 resultados cayeron a menos de ~1,5% de un entero "redondo" (5, 10,
 * 20 o 25), lo que confirma el ratio real — si el ratio no fuera ese entero,
 * el margen de error no habría sido parejo en los 11 casos. Solo quedan acá
 * los tickers con ADR confirmado en NYSE/NASDAQ: el resto del Panel
 * Líder/General no tiene ADR y debe mostrarse como N/D, nunca como 1:1.
 */
export const ADR_POR_TICKER: Record<string, InfoAdr> = {
  GGAL: { ticker: "GGAL", accionesPorAdr: 10 },
  BMA: { ticker: "BMA", accionesPorAdr: 10 },
  PAMP: { ticker: "PAM", accionesPorAdr: 25 },
  YPFD: { ticker: "YPF", accionesPorAdr: 10 },
  CEPU: { ticker: "CEPU", accionesPorAdr: 10 },
  TGSU2: { ticker: "TGS", accionesPorAdr: 5 },
  SUPV: { ticker: "SUPV", accionesPorAdr: 5 },
  EDN: { ticker: "EDN", accionesPorAdr: 20 },
  CRES: { ticker: "CRESY", accionesPorAdr: 10 },
  LOMA: { ticker: "LOMA", accionesPorAdr: 5 },
  IRSA: { ticker: "IRS", accionesPorAdr: 10 },
};

export function infoAdrDe(simboloByma: string): InfoAdr | null {
  return ADR_POR_TICKER[simboloByma.toUpperCase()] ?? null;
}

export interface CotizacionAdr extends InfoAdr {
  precioUsd: number;
  variacionPorcentual: number | null;
}

/** `null` si el símbolo no tiene ADR mapeado, o si Yahoo no devuelve precio para el ticker del ADR. */
export async function getCotizacionAdr(simboloByma: string): Promise<CotizacionAdr | null> {
  const info = infoAdrDe(simboloByma);
  if (!info) return null;

  try {
    const fila = await getCotizacionYahoo({ ticker: info.ticker, nombre: info.ticker });
    if (fila.ultimoPrecio == null) return null;
    return { ...info, precioUsd: fila.ultimoPrecio, variacionPorcentual: fila.variacionPorcentual };
  } catch (cause) {
    console.error(`[adr] ${simboloByma}`, cause);
    return null;
  }
}
