import { getCryptosCompletas } from "@/lib/binance/cryptos";
import { CRYPTOS_NOMBRES, CRYPTOS_SIMBOLOS } from "@/lib/binance/config";
import { getHistoricoOhlcvCripto } from "@/lib/binance/historico";
import { getOiFundingPorSimbolo } from "@/lib/binanceFutures/derivados";
import { simboloFuturosDe } from "@/lib/binanceFutures/config";
import { getMercadoTop30 } from "@/lib/coingecko/mercadoGlobal";
import { COINGECKO_ID_POR_SIMBOLO } from "@/lib/coingecko/config";
import { getFeesPorSimbolo } from "@/lib/defillama/fees";
import { getTvlPorChains } from "@/lib/defillama/tvl";
import { calcularIndicadoresTecnicos } from "@/lib/iol/equityAnalytics";
import { CATEGORIA_POR_SIMBOLO } from "./categorias";
import type { FilaScreenerCripto } from "./screenerAnalytics";

function variacion7dDeSparkline(sparkline: number[] | undefined): number | null {
  if (!sparkline || sparkline.length < 2) return null;
  const primero = sparkline[0];
  const ultimo = sparkline[sparkline.length - 1];
  return primero > 0 ? ((ultimo - primero) / primero) * 100 : null;
}

/**
 * Arma las filas del screener de `/criptomonedas`: combina el snapshot de
 * Binance (precio/var24h/volumen — las mismas 30 que ya mostraba la tabla
 * simple), CoinGecko (MCap/FDV/supply/sparkline7d, un solo pedido batch),
 * DefiLlama (TVL/fees por símbolo, cuando aplica) y Binance Futures
 * (OI/funding de las 30, vía `simboloFuturosDe`) + indicadores técnicos
 * (RSI/EMA/ATR/RVOL/drawdown) calculados server-side desde klines. Cada
 * fuente puede fallar sin tirar abajo a las demás — lo que falta queda en
 * `null` (el llamador lo muestra como "—", nunca inventado).
 */
export async function getFilasScreenerCripto(): Promise<FilaScreenerCripto[]> {
  const [base, mercado, tvlPorChain, feesPorSimbolo, oiFunding] = await Promise.all([
    getCryptosCompletas(),
    getMercadoTop30().catch(() => []),
    getTvlPorChains(),
    getFeesPorSimbolo(),
    getOiFundingPorSimbolo(CRYPTOS_SIMBOLOS.map(simboloFuturosDe)),
  ]);

  const mercadoPorSimbolo = new Map(
    mercado.map((m) => {
      const simbolo = Object.entries(COINGECKO_ID_POR_SIMBOLO).find(([, id]) => id === m.id)?.[0];
      return [simbolo, m] as const;
    }),
  );
  const oiFundingPorSimbolo = new Map(oiFunding.map((o) => [o.simbolo, o]));

  const tecnicos = await Promise.all(
    CRYPTOS_SIMBOLOS.map(async (simbolo) => {
      const puntos = await getHistoricoOhlcvCripto(simbolo, 210);
      if (!puntos || puntos.length === 0) return [simbolo, null] as const;
      const volumenHoy = puntos[puntos.length - 1]?.volumen ?? null;
      return [simbolo, calcularIndicadoresTecnicos(puntos, volumenHoy)] as const;
    }),
  );
  const tecnicoPorSimbolo = new Map(tecnicos);

  return CRYPTOS_SIMBOLOS.map((simbolo): FilaScreenerCripto => {
    const cripto = base.find((c) => c.simbolo === simbolo);
    const cg = mercadoPorSimbolo.get(simbolo);
    const tecnico = tecnicoPorSimbolo.get(simbolo);
    const derivados = oiFundingPorSimbolo.get(simbolo);

    return {
      simbolo,
      nombre: CRYPTOS_NOMBRES[simbolo],
      categoria: CATEGORIA_POR_SIMBOLO[simbolo],
      precioUsd: cripto?.ultimoPrecio ?? null,
      variacion24hPct: cripto?.variacionPorcentual ?? cg?.price_change_percentage_24h ?? null,
      variacion7dPct: variacion7dDeSparkline(cg?.sparkline_in_7d?.price),
      volumen24hUsd: cripto?.volumen ?? cg?.total_volume ?? null,
      onChain: {
        marketCapUsd: cg?.market_cap ?? null,
        fdvUsd: cg?.fully_diluted_valuation ?? null,
        tvlUsd: tvlPorChain?.get(simbolo) ?? null,
        fees24hUsd: feesPorSimbolo?.get(simbolo) ?? null,
        sparkline7d: cg?.sparkline_in_7d?.price ?? null,
      },
      tecnico: {
        rsi14: tecnico?.rsi14 ?? null,
        distEma20Pct: tecnico?.distanciaEma20 ?? null,
        distEma50Pct: tecnico?.distanciaEma50 ?? null,
        distEma200Pct: tecnico?.distanciaEma200 ?? null,
        atrPorcentual: tecnico?.atr14Porcentual ?? null,
        rvol: tecnico?.rvol20 ?? null,
        drawdownPct: tecnico?.drawdown52Semanas ?? null,
        confluencia: tecnico?.confluencia ?? null,
      },
      derivados: {
        oiUsd: derivados?.oiUsd ?? null,
        oiVariacion24hPct: derivados?.oiVariacion24hPct ?? null,
        fundingRatePct: derivados?.fundingRatePct ?? null,
      },
      tokenomics: {
        circulantePct: cg && cg.total_supply ? (cg.circulating_supply / cg.total_supply) * 100 : null,
      },
    };
  });
}
