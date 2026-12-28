"use client";

import { useMemo, useState } from "react";
import { Calculator, ChartLineUp } from "@phosphor-icons/react/dist/ssr";
import { Modulo } from "@/components/ui/Modulo";
import { TabsSimples } from "@/components/ui/TabsSimples";
import { useFavoritos } from "@/lib/useFavoritos";
import { calcularEvEbitda, calcularRango52Semanas, calcularUpside } from "@/lib/yahoofinance/stockDetailAnalytics";
import { calcularIndicadoresTecnicos, calcularSma, type PuntoOhlcv } from "@/lib/iol/equityAnalytics";
import type { AccionCompleta } from "@/lib/iol/types";
import type { Moneda } from "@/lib/iol/moneda";
import type { Fundamentals } from "@/lib/yahoofinance/fundamentals";
import type { ComparadorSectorial } from "@/lib/acciones/peersSectoriales";

import { HeroCedear } from "./HeroCedear";
import { KpiStripAccion } from "./KpiStripAccion";
import { GraficoAccionAvanzado } from "./GraficoAccionAvanzado";
import { PanelHerramientasAccion } from "./PanelHerramientasAccion";
import { TabVisionGeneral } from "./TabVisionGeneral";
import { TabFundamentalesValuacion } from "./TabFundamentalesValuacion";
import { TabAnalisisTecnico } from "./TabAnalisisTecnico";
import { TabComparadorSectorial } from "./TabComparadorSectorial";
import { construirSecciones } from "./SeccionesFundamentals";

type TabInferior = "vision" | "fundamentales" | "tecnico" | "comparador";
const TABS_INFERIORES: { valor: TabInferior; etiqueta: string }[] = [
  { valor: "vision", etiqueta: "Visión general" },
  { valor: "fundamentales", etiqueta: "Fundamentales y valuación" },
  { valor: "tecnico", etiqueta: "Análisis técnico" },
  { valor: "comparador", etiqueta: "Comparador sectorial" },
];

/**
 * Paralelo a `ControladorFichaAccion`, para `/acciones-internacionales/[simbolo]`
 * (CEDEARs): mismos 4 niveles y mismos componentes compartidos (KPI strip,
 * gráfico, herramientas, pestañas), salvo el header (`HeroCedear` en vez de
 * `HeroAccion` — acá no hay ADR/CCL implícito, sino el precio real de la
 * empresa detrás del CEDEAR) y sin toggle ARS/USD en el gráfico (`cclVenta`
 * fijo en `null`: el histórico ya viene en USD real del subyacente —
 * ver `fetchDatos` en la página —, y no hay serie histórica de CEDEAR en ARS
 * para ofrecer como alternativa real).
 */
export function ControladorFichaCedear({
  simbolo,
  nombre,
  sector,
  industria,
  enTop20,
  accion,
  mercadoAbierto,
  ohlcv,
  fundamentals,
  exchangeSubyacente,
  comparador,
}: {
  simbolo: string;
  nombre: string;
  sector?: string;
  industria?: string;
  enTop20: boolean;
  accion: AccionCompleta;
  mercadoAbierto: boolean;
  ohlcv: PuntoOhlcv[];
  fundamentals: Fundamentals;
  exchangeSubyacente?: string;
  comparador: ComparadorSectorial | null;
}) {
  const { esFavorito, alternar } = useFavoritos("acciones-internacionales");
  const favorito = esFavorito(simbolo);

  const [moneda, setMoneda] = useState<Moneda>("ARS");
  const [guiaDidactica, setGuiaDidactica] = useState(false);
  const [tabInferior, setTabInferior] = useState<TabInferior>("vision");

  const sd = fundamentals.summaryDetail;
  const dks = fundamentals.defaultKeyStatistics;
  const fd = fundamentals.financialData;
  const perfil = fundamentals.assetProfile;
  const precioSubyacenteUsd = fundamentals.price?.regularMarketPrice ?? null;

  const cierres = useMemo(() => ohlcv.map((punto) => punto.cierre), [ohlcv]);
  const tecnicos = useMemo(() => (ohlcv.length > 0 ? calcularIndicadoresTecnicos(ohlcv, accion.volumen) : null), [ohlcv, accion.volumen]);
  const secciones = useMemo(() => construirSecciones(fundamentals), [fundamentals]);
  const rango52 = useMemo(
    () => calcularRango52Semanas(sd?.fiftyTwoWeekLow, sd?.fiftyTwoWeekHigh, cierres, precioSubyacenteUsd),
    [sd?.fiftyTwoWeekLow, sd?.fiftyTwoWeekHigh, cierres, precioSubyacenteUsd],
  );
  const evEbitda = useMemo(() => calcularEvEbitda(dks?.enterpriseToEbitda, dks?.enterpriseValue, fd?.ebitda), [dks?.enterpriseToEbitda, dks?.enterpriseValue, fd?.ebitda]);
  const upsidePct = useMemo(() => calcularUpside(precioSubyacenteUsd, fd?.targetMeanPrice), [precioSubyacenteUsd, fd?.targetMeanPrice]);
  const sma50 = useMemo(() => calcularSma(cierres, 50), [cierres]);
  const sma200 = useMemo(() => calcularSma(cierres, 200), [cierres]);

  const floatPct = dks?.floatShares != null && dks?.sharesOutstanding ? (dks.floatShares / dks.sharesOutstanding) * 100 : null;
  const insidersPct = dks?.heldPercentInsiders != null ? dks.heldPercentInsiders * 100 : null;
  const institucionesPct = dks?.heldPercentInstitutions != null ? dks.heldPercentInstitutions * 100 : null;

  const peSectorPromedio = useMemo(() => {
    if (!comparador) return null;
    const validos = comparador.pares.map((peer) => peer.trailingPE).filter((pe): pe is number => pe != null);
    if (validos.length === 0) return null;
    return validos.reduce((acumulado, valor) => acumulado + valor, 0) / validos.length;
  }, [comparador]);

  return (
    <div className="flex flex-col gap-5">
      <HeroCedear
        simbolo={simbolo}
        nombre={nombre}
        sector={sector}
        industria={industria}
        enTop20={enTop20}
        accion={accion}
        mercadoAbierto={mercadoAbierto}
        favorito={favorito}
        onAlternarFavorito={() => alternar(simbolo)}
        exchangeSubyacente={exchangeSubyacente}
        precioSubyacenteUsd={precioSubyacenteUsd}
        variacionSubyacentePct={fundamentals.price?.regularMarketChangePercent ?? null}
        guiaDidactica={guiaDidactica}
        onGuiaDidacticaChange={setGuiaDidactica}
      />

      <KpiStripAccion
        rango52={rango52}
        trailingPE={sd?.trailingPE ?? null}
        evEbitda={evEbitda}
        peSectorPromedio={peSectorPromedio}
        roe={fd?.returnOnEquity ?? null}
        margenEbitda={fd?.ebitdaMargins ?? null}
        margenNeto={fd?.profitMargins ?? null}
        deudaPatrimonio={fd?.debtToEquity ?? null}
        ratioCorriente={fd?.currentRatio ?? null}
        deudaNetaEbitda={evEbitda != null && fd?.totalDebt != null && fd?.totalCash != null && fd?.ebitda ? (fd.totalDebt - fd.totalCash) / fd.ebitda : null}
        recommendationKey={fd?.recommendationKey ?? null}
        targetMeanPrice={fd?.targetMeanPrice ?? null}
        numeroAnalistas={fd?.numberOfAnalystOpinions ?? null}
        upsidePct={upsidePct}
        guiaDidactica={guiaDidactica}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
        <Modulo titulo="Cotización histórica" descripcion="Precio real del subyacente, en USD" Icono={ChartLineUp}>
          <GraficoAccionAvanzado ohlcv={ohlcv} moneda={moneda} onMonedaChange={setMoneda} cclVenta={null} />
        </Modulo>
        <Modulo titulo="Herramientas" Icono={Calculator}>
          <PanelHerramientasAccion precioEntradaInicial={accion.ultimoPrecio} tecnicos={tecnicos} />
        </Modulo>
      </div>

      <Modulo titulo="Análisis completo" acciones={<TabsSimples opciones={TABS_INFERIORES} valor={tabInferior} onCambiar={setTabInferior} />}>
        {tabInferior === "vision" && (
          <TabVisionGeneral
            descripcion={perfil?.longBusinessSummary}
            sitioWeb={perfil?.website}
            empleados={perfil?.fullTimeEmployees}
            insidersPct={insidersPct}
            institucionesPct={institucionesPct}
            floatPct={floatPct}
            guiaDidactica={guiaDidactica}
          />
        )}
        {tabInferior === "fundamentales" && <TabFundamentalesValuacion secciones={secciones} moneda={fd?.financialCurrency ?? undefined} />}
        {tabInferior === "tecnico" && <TabAnalisisTecnico tecnicos={tecnicos} sma50={sma50} sma200={sma200} beta={sd?.beta ?? null} ultimoPrecio={precioSubyacenteUsd} />}
        {tabInferior === "comparador" && (
          <TabComparadorSectorial comparador={comparador} mensajeVacio="No hay otros CEDEARs del mismo sector disponibles para comparar este papel." />
        )}
      </Modulo>
    </div>
  );
}
