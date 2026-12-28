import { cache } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { ControladorFichaCripto } from "@/components/cripto/ControladorFichaCripto";
import { datoError, datoFaltante, datoOk, datoParcial, type EstadoDato } from "@/lib/cripto/estado";
import { construirKpiDolarCriptoArs } from "@/lib/cripto/kpis";
import type { KpiDerivadosSimbolo, KpiLiquidez, KpiMcapFdv, KpiOnChainSimbolo } from "@/components/cripto/KpiStripCripto";
import { calcularLiquidezRatio } from "@/lib/cripto/cryptoDetailAnalytics";
import { getComparadorCripto } from "@/lib/cripto/peersCripto";
import { getHistoricoOhlcvCripto } from "@/lib/binance/historico";
import { simboloFuturosDe } from "@/lib/binanceFutures/config";
import { getLongShortRatio, getOiFundingPorSimbolo } from "@/lib/binanceFutures/derivados";
import { getPerfilCripto } from "@/lib/coingecko/perfil";
import { getFearGreedResumen } from "@/lib/coingecko/mercadoGlobal";
import { getDolarCriptoArs } from "@/lib/criptoya/ars";
import { getDolares } from "@/lib/dolarapi/dolares";
import { getFeesPorSimbolo } from "@/lib/defillama/fees";
import { getTvlPorChains } from "@/lib/defillama/tvl";
import type { PuntoOhlcv } from "@/lib/iol/equityAnalytics";

/** ~2 años de velas diarias: suficiente profundidad para EMA200, el rango "1A" y una referencia Base-100 con historia real. Binance acepta hasta 1000 velas por pedido. */
const VELAS_DIARIAS = 730;
/** ~20 días de velas horarias: cubre los rangos intradía "1D"/"1S" del gráfico. */
const VELAS_HORARIAS = 500;

const fetchDatos = cache(async (simbolo: string) => {
  const simboloFuturos = simboloFuturosDe(simbolo);
  const referenciasSimbolos = (["BTC", "ETH"] as const).filter((s) => s !== simbolo);

  const [principales, referenciasSeries] = await Promise.all([
    Promise.all([
      getPerfilCripto(simbolo),
      getHistoricoOhlcvCripto(simbolo, VELAS_DIARIAS, "1d"),
      getHistoricoOhlcvCripto(simbolo, VELAS_HORARIAS, "1h"),
      getOiFundingPorSimbolo([simboloFuturos]),
      getLongShortRatio(simboloFuturos),
      getTvlPorChains(),
      getFeesPorSimbolo(),
      getDolarCriptoArs(),
      getDolares().catch((cause) => {
        console.error(`[tokenomics/${simbolo}:dolares]`, cause);
        return null;
      }),
      getFearGreedResumen(),
      getComparadorCripto(simbolo),
    ] as const),
    Promise.all(referenciasSimbolos.map((s) => getHistoricoOhlcvCripto(s, VELAS_DIARIAS, "1d"))),
  ]);

  const [perfil, ohlcvDiario, ohlcvHorario, oiFundingLista, longShort, tvlPorChain, feesPorSimbolo, dolarCriptoArs, dolares, fearGreed, comparador] = principales;

  const mep = dolares?.find((d) => d.casa === "bolsa")?.venta ?? null;
  const ccl = dolares?.find((d) => d.casa === "contadoconliqui")?.venta ?? null;

  const tvlUsd = tvlPorChain?.get(simbolo) ?? null;
  const fees24hUsd = feesPorSimbolo?.get(simbolo) ?? null;
  const onChainKpi: EstadoDato<KpiOnChainSimbolo> =
    tvlPorChain === null && feesPorSimbolo === null
      ? datoError("No se pudo obtener TVL ni fees (DefiLlama no respondió).")
      : tvlUsd == null && fees24hUsd == null
        ? datoParcial({ tvlUsd: null, fees24hUsd: null }, "Este activo no tiene TVL ni fees propios registrados en DefiLlama.")
        : datoOk({ tvlUsd, fees24hUsd });

  const oiFundingSimbolo = oiFundingLista[0] ?? null;
  const derivadosKpi: EstadoDato<KpiDerivadosSimbolo> = oiFundingSimbolo
    ? datoOk({ oiUsd: oiFundingSimbolo.oiUsd, oiVariacion24hPct: oiFundingSimbolo.oiVariacion24hPct, fundingRatePct: oiFundingSimbolo.fundingRatePct })
    : datoFaltante("Esta moneda no tiene futuro USDT-M en Binance, o no se pudo obtener el dato.");

  const mcapFdv: EstadoDato<KpiMcapFdv> = perfil
    ? datoOk({ marketCapUsd: perfil.marketCap, fdvUsd: perfil.valuacionDiluida })
    : datoFaltante("No se pudo obtener market cap/FDV (CoinGecko).");
  const liquidez: EstadoDato<KpiLiquidez> = perfil
    ? datoOk({ volumen24hUsd: perfil.volumen24h, ratioPct: calcularLiquidezRatio(perfil.volumen24h, perfil.marketCap) })
    : datoFaltante("No se pudo obtener volumen 24h (CoinGecko).");

  const referencias = referenciasSimbolos
    .map((s, i) => ({ simbolo: s, serieDiaria: referenciasSeries[i] }))
    .filter((r): r is { simbolo: "BTC" | "ETH"; serieDiaria: PuntoOhlcv[] } => r.serieDiaria != null && r.serieDiaria.length > 0);

  return {
    perfil,
    ohlcvDiario: ohlcvDiario ?? [],
    ohlcvHorario,
    referencias,
    tasaArs: dolarCriptoArs?.mejorReferencia?.venta ?? null,
    dolarCriptoArs: construirKpiDolarCriptoArs(dolarCriptoArs, mep, ccl),
    mcapFdv,
    liquidez,
    derivadosKpi,
    onChainKpi,
    oiFunding: oiFundingSimbolo,
    longShort,
    fearGreed,
    comparador,
  };
});

export async function generateMetadata({ params }: { params: Promise<{ simbolo: string }> }): Promise<Metadata> {
  const { simbolo } = await params;
  const simboloNormalizado = simbolo.toUpperCase();
  const { perfil } = await fetchDatos(simboloNormalizado);
  return { title: `${simboloNormalizado} — ${perfil?.nombre ?? simboloNormalizado}` };
}

function EnlaceVolver() {
  return (
    <Link href="/criptomonedas" className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-accent">
      <ArrowLeft size={16} weight="bold" aria-hidden="true" />
      Criptomonedas
    </Link>
  );
}

export default async function CriptoFichaPage({ params }: { params: Promise<{ simbolo: string }> }) {
  const { simbolo } = await params;
  const simboloNormalizado = simbolo.toUpperCase();
  const datos = await fetchDatos(simboloNormalizado);

  if (!datos.perfil) {
    return (
      <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 px-1 py-2 sm:px-6 sm:py-6">
        <EnlaceVolver />
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300 max-sm:px-2.5 max-sm:py-2">
          No hay datos disponibles para {simboloNormalizado}.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-5 px-1 py-2 sm:px-6 sm:py-6">
      <ControladorFichaCripto
        simbolo={simboloNormalizado}
        perfil={datos.perfil}
        ohlcvDiario={datos.ohlcvDiario}
        ohlcvHorario={datos.ohlcvHorario}
        referencias={datos.referencias}
        tasaArs={datos.tasaArs}
        dolarCriptoArs={datos.dolarCriptoArs}
        mcapFdv={datos.mcapFdv}
        liquidez={datos.liquidez}
        derivadosKpi={datos.derivadosKpi}
        onChainKpi={datos.onChainKpi}
        oiFunding={datos.oiFunding}
        longShort={datos.longShort}
        fearGreed={datos.fearGreed}
        comparador={datos.comparador}
      />

      <p className="px-1 text-[0.65rem] text-muted-foreground/60">
        Fuentes: CoinGecko (perfil, market cap, FDV, supply), Binance spot y futuros (precio, histórico, derivados), DefiLlama (TVL, fees), CriptoYa
        (dólar cripto) y dolarapi.com (MEP/CCL). Precios en dólares estadounidenses salvo aclaración.
      </p>
    </main>
  );
}
