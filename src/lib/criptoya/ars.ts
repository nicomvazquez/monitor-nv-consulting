import { CRIPTOYA_BASE_URL, EXCHANGES_ARS_CURADOS, REVALIDATE_SECONDS_CRIPTOYA } from "./config";
import type { CriptoYaRespuestaArs } from "./types";

async function fetchMonedaArs(moneda: "usdt" | "usdc"): Promise<CriptoYaRespuestaArs | null> {
  try {
    const response = await fetch(`${CRIPTOYA_BASE_URL}/${moneda}/ars`, { next: { revalidate: REVALIDATE_SECONDS_CRIPTOYA } });
    if (!response.ok) {
      console.error(`[criptoya] /${moneda}/ars → ${response.status} ${response.statusText}`);
      return null;
    }
    return (await response.json()) as CriptoYaRespuestaArs;
  } catch (cause) {
    console.error(`[criptoya] /${moneda}/ars`, cause);
    return null;
  }
}

export interface FilaExchangeArs {
  etiqueta: string;
  compra: number;
  venta: number;
  /** (venta − compra) / compra, en %: el spread que paga quien compra y vende de una. */
  spreadPct: number;
}

export interface DolarCriptoArs {
  mejorReferencia: { etiqueta: string; venta: number } | null;
  filas: FilaExchangeArs[];
}

/** USDT/ARS por exchange — la referencia "dólar cripto" habitual (P2P/exchange local), no USDC. */
export async function getDolarCriptoArs(): Promise<DolarCriptoArs | null> {
  const datos = await fetchMonedaArs("usdt");
  if (!datos) return null;

  const filas: FilaExchangeArs[] = EXCHANGES_ARS_CURADOS.map(({ clave, etiqueta }) => {
    const punta = datos[clave];
    if (!punta || punta.bid <= 0 || punta.ask <= 0) return null;
    return { etiqueta, compra: punta.bid, venta: punta.ask, spreadPct: ((punta.ask - punta.bid) / punta.bid) * 100 };
  }).filter((f): f is FilaExchangeArs => f !== null);

  if (filas.length === 0) return null;

  const mejor = filas.reduce((a, b) => (b.venta < a.venta ? b : a));
  return { mejorReferencia: { etiqueta: mejor.etiqueta, venta: mejor.venta }, filas };
}
