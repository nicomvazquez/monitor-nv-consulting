import { getResumenFees, type ResumenFees } from "@/lib/defillama/fees";
import { getResumenStablecoins, type ResumenStablecoins } from "@/lib/defillama/stablecoins";
import { getResumenTvl, type ResumenTvl } from "@/lib/defillama/tvl";
import { datoFaltante, datoOk, type EstadoDato } from "./estado";

export interface KpisOnChainCripto {
  tvl: EstadoDato<ResumenTvl>;
  fees: EstadoDato<ResumenFees>;
  stablecoins: EstadoDato<ResumenStablecoins>;
  /** Sin fuente cross-chain gratuita para "transacciones diarias/actividad de red" — siempre N/D, documentado (no DefiLlama/CoinGecko la expone sin key de pago). */
  actividadRed: { detalle: string };
}

export async function getKpisOnChainCripto(): Promise<KpisOnChainCripto> {
  const [tvl, fees, stablecoins] = await Promise.all([getResumenTvl(), getResumenFees(), getResumenStablecoins()]);

  return {
    tvl: tvl ? datoOk(tvl) : datoFaltante("No se pudo obtener el TVL global de DefiLlama."),
    fees: fees ? datoOk(fees) : datoFaltante("No se pudo obtener fees/revenue de DefiLlama."),
    stablecoins: stablecoins ? datoOk(stablecoins) : datoFaltante("No se pudo obtener el supply de stablecoins de DefiLlama."),
    actividadRed: { detalle: "No hay una API gratuita, sin key, que agregue transacciones diarias entre chains." },
  };
}
