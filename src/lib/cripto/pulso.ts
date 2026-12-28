import { getHistoricoOhlcvCripto } from "@/lib/binance/historico";
import {
  getHistorialOiFunding,
  getLongShortRatio,
  getOiFundingPorSimbolo,
  getTopLongShortRatio,
  type LongShortRatio,
  type PuntoOiFunding,
} from "@/lib/binanceFutures/derivados";
import { getRotacionNarrativas, type RotacionNarrativa } from "@/lib/coingecko/categorias";
import { getFearGreedResumen, getMercadoGlobal } from "@/lib/coingecko/mercadoGlobal";
import { getDolarCriptoArs, type FilaExchangeArs } from "@/lib/criptoya/ars";
import { getResumenStablecoins, type ResumenStablecoins } from "@/lib/defillama/stablecoins";
import { getDolares } from "@/lib/dolarapi/dolares";
import { getHistoricoYahoo } from "@/lib/yahoofinance/historico";
import { datoFaltante, datoOk, type EstadoDato } from "./estado";
import {
  construirKpiDerivados,
  construirKpiDolarCriptoArs,
  construirKpiFearGreed,
  construirKpiMercadoGlobal,
  type KpiDerivados,
  type KpiDolarCriptoArs,
  type KpiFearGreed,
  type KpiMercadoGlobal,
} from "./kpis";
import { calcularBasisAnualizadaPct, calcularCorrelacionRetornos, detectarCrowdedTrade, type CrowdedTrade } from "./pulsoAnalytics";

const SIN_FUENTE_LIQUIDACIONES =
  "Binance no expone un endpoint REST público con liquidaciones agregadas de todo el mercado — el stream en vivo (forceOrder) no acumula un total histórico de 24hs sin un proceso propio escuchándolo todo el día. No implementado para no estimar un número.";

const SIMBOLOS_OI_CHART = ["BTC", "ETH", "SOL"] as const;
export type SimboloOiChart = (typeof SIMBOLOS_OI_CHART)[number];

export interface DatosPulsoCripto {
  mercadoGlobal: EstadoDato<KpiMercadoGlobal>;
  fearGreed: EstadoDato<KpiFearGreed>;
  dolarCriptoArs: EstadoDato<KpiDolarCriptoArs>;
  derivados: EstadoDato<KpiDerivados>;
  /** `null` si `derivados` no tiene valor (no hay funding del que derivar una basis). */
  basisAnualizadaPct: number | null;
  liquidaciones24h: EstadoDato<never>;
  longShortRatio: EstadoDato<LongShortRatio[]>;
  topLongShortRatio: EstadoDato<LongShortRatio[]>;
  crowdedTrades: CrowdedTrade[];
  historialOiFunding: Record<SimboloOiChart, PuntoOiFunding[] | null>;
  narrativas: EstadoDato<RotacionNarrativa[]>;
  exchangesArs: EstadoDato<FilaExchangeArs[]>;
  mep: number | null;
  ccl: number | null;
  stablecoins: EstadoDato<ResumenStablecoins>;
  /** `null`: sin historial en común suficiente (ver `calcularCorrelacionRetornos`) — nunca un número inventado. */
  correlacionBtcNasdaq: number | null;
  correlacionBtcOro: number | null;
}

export async function getDatosPulsoCripto(): Promise<DatosPulsoCripto> {
  const [
    mercadoGlobal,
    fearGreed,
    dolarCriptoArs,
    dolares,
    oiFundingPorSimbolo,
    longShort,
    topLongShort,
    historialesOiFunding,
    narrativas,
    stablecoins,
    btcDiario,
    nasdaqDiario,
    oroDiario,
  ] = await Promise.all([
    getMercadoGlobal(),
    getFearGreedResumen(),
    getDolarCriptoArs(),
    getDolares().catch((cause) => {
      console.error("[pulso-cripto:dolares]", cause);
      return null;
    }),
    getOiFundingPorSimbolo(),
    Promise.all(SIMBOLOS_OI_CHART.map((s) => getLongShortRatio(`${s}USDT`))),
    Promise.all(SIMBOLOS_OI_CHART.map((s) => getTopLongShortRatio(`${s}USDT`))),
    Promise.all(SIMBOLOS_OI_CHART.map((s) => getHistorialOiFunding(`${s}USDT`, 30))),
    getRotacionNarrativas(),
    getResumenStablecoins(),
    getHistoricoOhlcvCripto("BTC", 100, "1d"),
    getHistoricoYahoo("^IXIC", 4),
    getHistoricoYahoo("GC=F", 4),
  ]);

  const mep = dolares?.find((d) => d.casa === "bolsa")?.venta ?? null;
  const ccl = dolares?.find((d) => d.casa === "contadoconliqui")?.venta ?? null;
  const longShortValidos = longShort.filter((r): r is LongShortRatio => r !== null);
  const topLongShortValidos = topLongShort.filter((r): r is LongShortRatio => r !== null);

  const derivados = construirKpiDerivados(oiFundingPorSimbolo);
  const basisAnualizadaPct = derivados.estado !== "missing" && derivados.estado !== "error" ? calcularBasisAnualizadaPct(derivados.valor.fundingPromedioOiWeightedPct) : null;

  const crowdedTrades: CrowdedTrade[] = SIMBOLOS_OI_CHART.map((simbolo) => {
    const ls = longShortValidos.find((r) => r.simbolo === simbolo);
    const oi = oiFundingPorSimbolo.find((r) => r.simbolo === simbolo);
    if (!ls || !oi) return null;
    return detectarCrowdedTrade({ simbolo, longPct: ls.longPct, fundingRatePct: oi.fundingRatePct, oiVariacion24hPct: oi.oiVariacion24hPct });
  }).filter((c): c is CrowdedTrade => c !== null);

  const historialOiFunding = Object.fromEntries(SIMBOLOS_OI_CHART.map((s, i) => [s, historialesOiFunding[i]])) as Record<SimboloOiChart, PuntoOiFunding[] | null>;

  const btcDiarioSerie = (btcDiario ?? []).map((p) => ({ fecha: p.fecha, valor: p.cierre }));
  const correlacionBtcNasdaq = calcularCorrelacionRetornos(
    btcDiarioSerie,
    nasdaqDiario.map((p) => ({ fecha: p.fecha, valor: p.valor })),
  );
  const correlacionBtcOro = calcularCorrelacionRetornos(
    btcDiarioSerie,
    oroDiario.map((p) => ({ fecha: p.fecha, valor: p.valor })),
  );

  return {
    mercadoGlobal: construirKpiMercadoGlobal(mercadoGlobal),
    fearGreed: construirKpiFearGreed(fearGreed),
    dolarCriptoArs: construirKpiDolarCriptoArs(dolarCriptoArs, mep, ccl),
    derivados,
    basisAnualizadaPct,
    liquidaciones24h: datoFaltante(SIN_FUENTE_LIQUIDACIONES),
    longShortRatio: longShortValidos.length > 0 ? datoOk(longShortValidos) : datoFaltante("No se pudo cargar el long/short ratio (Binance Futures)."),
    topLongShortRatio: topLongShortValidos.length > 0 ? datoOk(topLongShortValidos) : datoFaltante("No se pudo cargar el long/short ratio de top traders (Binance Futures)."),
    crowdedTrades,
    historialOiFunding,
    narrativas: narrativas ? datoOk(narrativas) : datoFaltante("No se pudo cargar la rotación sectorial (CoinGecko categorías)."),
    exchangesArs: dolarCriptoArs?.filas && dolarCriptoArs.filas.length > 0 ? datoOk(dolarCriptoArs.filas) : datoFaltante("No se pudo cargar el spread por exchange (CriptoYa)."),
    mep,
    ccl,
    stablecoins: stablecoins ? datoOk(stablecoins) : datoFaltante("No se pudo cargar el supply de stablecoins (DefiLlama)."),
    correlacionBtcNasdaq,
    correlacionBtcOro,
  };
}
