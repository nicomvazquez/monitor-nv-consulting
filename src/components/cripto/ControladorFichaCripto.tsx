"use client";

import { useMemo, useState } from "react";
import { Calculator, ChartLineUp } from "@phosphor-icons/react/dist/ssr";
import { Modulo } from "@/components/ui/Modulo";
import { TabsSimples } from "@/components/ui/TabsSimples";
import { useFavoritos } from "@/lib/useFavoritos";
import { calcularIndicadoresTecnicos, calcularSma, type PuntoOhlcv } from "@/lib/iol/equityAnalytics";
import { calcularTermometroCiclo } from "@/lib/cripto/cryptoDetailAnalytics";
import type { EstadoDato } from "@/lib/cripto/estado";
import type { KpiDolarCriptoArs } from "@/lib/cripto/kpis";
import type { KpiMcapFdv, KpiLiquidez, KpiDerivadosSimbolo, KpiOnChainSimbolo } from "./KpiStripCripto";
import type { PerfilCripto } from "@/lib/coingecko/perfil";
import type { FearGreedResumen } from "@/lib/coingecko/mercadoGlobal";
import type { OiFundingSimbolo, LongShortRatio } from "@/lib/binanceFutures/derivados";
import type { ComparadorCripto } from "@/lib/cripto/peersCripto";

import { HeroCripto } from "./HeroCripto";
import { KpiStripCripto } from "./KpiStripCripto";
import { GraficoCriptoAvanzado } from "./GraficoCriptoAvanzado";
import { PanelHerramientasCripto } from "./PanelHerramientasCripto";
import { TabVisionGeneralCripto } from "./TabVisionGeneralCripto";
import { TabTokenomicsCripto } from "./TabTokenomicsCripto";
import { TabOnChainDerivadosCripto } from "./TabOnChainDerivadosCripto";
import { TabTecnicoPeersCripto } from "./TabTecnicoPeersCripto";

type TabInferior = "vision" | "tokenomics" | "onchain" | "tecnico";
const TABS_INFERIORES: { valor: TabInferior; etiqueta: string }[] = [
  { valor: "vision", etiqueta: "Visión general" },
  { valor: "tokenomics", etiqueta: "Tokenomics & Unlocks" },
  { valor: "onchain", etiqueta: "On-Chain & Derivados" },
  { valor: "tecnico", etiqueta: "Técnico & Peers" },
];

/**
 * Compone toda la ficha de cripto a partir de lo ya resuelto server-side —
 * misma filosofía que `ControladorFichaAccion`/`ControladorFichaCedear`:
 * acá vive el único estado interactivo (moneda, guía didáctica, pestaña) y
 * la derivación con `useMemo` de lo que no es un fetch (técnicos, SMA,
 * termómetro de ciclo).
 */
export function ControladorFichaCripto({
  simbolo,
  perfil,
  ohlcvDiario,
  ohlcvHorario,
  referencias,
  tasaArs,
  dolarCriptoArs,
  mcapFdv,
  liquidez,
  derivadosKpi,
  onChainKpi,
  oiFunding,
  longShort,
  fearGreed,
  comparador,
}: {
  simbolo: string;
  perfil: PerfilCripto;
  ohlcvDiario: PuntoOhlcv[];
  ohlcvHorario: PuntoOhlcv[] | null;
  referencias: { simbolo: string; serieDiaria: PuntoOhlcv[] }[];
  tasaArs: number | null;
  dolarCriptoArs: EstadoDato<KpiDolarCriptoArs>;
  mcapFdv: EstadoDato<KpiMcapFdv>;
  liquidez: EstadoDato<KpiLiquidez>;
  derivadosKpi: EstadoDato<KpiDerivadosSimbolo>;
  onChainKpi: EstadoDato<KpiOnChainSimbolo>;
  oiFunding: OiFundingSimbolo | null;
  longShort: LongShortRatio | null;
  fearGreed: FearGreedResumen | null;
  comparador: ComparadorCripto | null;
}) {
  const { esFavorito, alternar } = useFavoritos("cripto");
  const favorito = esFavorito(simbolo);

  const [moneda, setMoneda] = useState<"USD" | "ARS">("USD");
  const [guiaDidactica, setGuiaDidactica] = useState(false);
  const [tabInferior, setTabInferior] = useState<TabInferior>("vision");

  const cierres = useMemo(() => ohlcvDiario.map((punto) => punto.cierre), [ohlcvDiario]);
  const tecnicos = useMemo(
    () => (ohlcvDiario.length > 0 ? calcularIndicadoresTecnicos(ohlcvDiario, ohlcvDiario[ohlcvDiario.length - 1]?.volumen ?? null) : null),
    [ohlcvDiario],
  );
  const sma50 = useMemo(() => calcularSma(cierres, 50), [cierres]);
  const sma200 = useMemo(() => calcularSma(cierres, 200), [cierres]);
  const termometro = useMemo(
    () => calcularTermometroCiclo({ rsi14: tecnicos?.rsi14 ?? null, drawdownDesdeAthPct: perfil.variacionDesdeMaximo, fearGreed }),
    [tecnicos, perfil.variacionDesdeMaximo, fearGreed],
  );

  return (
    <div className="flex flex-col gap-5">
      <HeroCripto
        simbolo={simbolo}
        nombre={perfil.nombre}
        imagen={perfil.imagen}
        categorias={perfil.categorias}
        precioActual={perfil.precioActual}
        variacion24h={perfil.variacion24h}
        maximo24h={perfil.maximo24h}
        minimo24h={perfil.minimo24h}
        maximoHistorico={perfil.maximoHistorico}
        variacionDesdeMaximo={perfil.variacionDesdeMaximo}
        tasaArs={tasaArs}
        dolarCriptoArs={dolarCriptoArs}
        favorito={favorito}
        onAlternarFavorito={() => alternar(simbolo)}
        guiaDidactica={guiaDidactica}
        onGuiaDidacticaChange={setGuiaDidactica}
      />

      <KpiStripCripto mcapFdv={mcapFdv} liquidez={liquidez} derivados={derivadosKpi} onChain={onChainKpi} termometro={termometro} guiaDidactica={guiaDidactica} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
        <Modulo titulo="Cotización histórica" Icono={ChartLineUp}>
          <GraficoCriptoAvanzado simbolo={simbolo} ohlcvDiario={ohlcvDiario} ohlcvHorario={ohlcvHorario} moneda={moneda} onMonedaChange={setMoneda} tasaArs={tasaArs} referencias={referencias} />
        </Modulo>
        <Modulo titulo="Herramientas" Icono={Calculator}>
          <PanelHerramientasCripto precioEntradaInicial={perfil.precioActual} tasaArs={tasaArs} tecnicos={tecnicos} />
        </Modulo>
      </div>

      <Modulo titulo="Análisis completo" acciones={<TabsSimples opciones={TABS_INFERIORES} valor={tabInferior} onCambiar={setTabInferior} />}>
        {tabInferior === "vision" && (
          <TabVisionGeneralCripto
            descripcion={perfil.descripcion}
            sitioWeb={perfil.sitioWeb}
            categorias={perfil.categorias}
            fechaGenesis={perfil.fechaGenesis}
            algoritmo={perfil.algoritmo}
            rankingMarketCap={perfil.rankingMarketCap}
            sentimientoPositivo={perfil.sentimientoPositivo}
            usuariosEnWatchlist={perfil.usuariosEnWatchlist}
            guiaDidactica={guiaDidactica}
          />
        )}
        {tabInferior === "tokenomics" && (
          <TabTokenomicsCripto
            supplyCirculante={perfil.supplyCirculante}
            supplyTotal={perfil.supplyTotal}
            supplyMaximo={perfil.supplyMaximo}
            marketCapUsd={perfil.marketCap}
            fdvUsd={perfil.valuacionDiluida}
          />
        )}
        {tabInferior === "onchain" && (
          <TabOnChainDerivadosCripto
            fdvUsd={perfil.valuacionDiluida}
            marketCapUsd={perfil.marketCap}
            tvlUsd={onChainKpi.valor?.tvlUsd ?? null}
            fees24hUsd={onChainKpi.valor?.fees24hUsd ?? null}
            circulantePct={perfil.supplyTotal ? (perfil.supplyCirculante / perfil.supplyTotal) * 100 : null}
            oiFunding={oiFunding}
            longShort={longShort}
          />
        )}
        {tabInferior === "tecnico" && (
          <TabTecnicoPeersCripto tecnicos={tecnicos} sma50={sma50} sma200={sma200} ultimoPrecio={perfil.precioActual} comparador={comparador} />
        )}
      </Modulo>
    </div>
  );
}
