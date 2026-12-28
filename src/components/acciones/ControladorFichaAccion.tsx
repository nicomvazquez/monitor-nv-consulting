"use client";

import { useMemo, useState } from "react";
import { Calculator, ChartLineUp } from "@phosphor-icons/react/dist/ssr";
import { Modulo } from "@/components/ui/Modulo";
import { TabsSimples } from "@/components/ui/TabsSimples";
import { useFavoritos } from "@/lib/useFavoritos";
import { calcularEvEbitda, calcularCclImplicito, calcularRango52Semanas, calcularSpreadVsCclReferencia, calcularUpside } from "@/lib/yahoofinance/stockDetailAnalytics";
import { calcularIndicadoresTecnicos, calcularSma, type PuntoOhlcv } from "@/lib/iol/equityAnalytics";
import type { AccionCompleta } from "@/lib/iol/types";
import type { Fundamentals } from "@/lib/yahoofinance/fundamentals";
import type { CotizacionAdr } from "@/lib/yahoofinance/adrs";
import type { Moneda } from "@/lib/iol/moneda";
import type { ComparadorSectorial } from "@/lib/acciones/peersSectoriales";

import { HeroAccion } from "./HeroAccion";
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
 * Compone toda la ficha de acción a partir de lo ya resuelto en el server
 * component (`page.tsx`): acá vive el único estado interactivo (moneda,
 * guía didáctica, favorito, pestaña inferior) y la derivación con `useMemo`
 * de todo lo que no es un fetch — para no recalcular RSI/EMA/CCL implícito
 * en cada render.
 */
export function ControladorFichaAccion({
  simbolo,
  nombre,
  sector,
  industria,
  panel,
  accion,
  mercadoAbierto,
  ohlcv,
  fundamentals,
  adr,
  cclVenta,
  comparador,
}: {
  simbolo: string;
  nombre: string;
  sector?: string;
  industria?: string;
  panel: "lider" | "general";
  accion: AccionCompleta;
  mercadoAbierto: boolean;
  ohlcv: PuntoOhlcv[];
  fundamentals: Fundamentals;
  adr: CotizacionAdr | null;
  cclVenta: number | null;
  comparador: ComparadorSectorial | null;
}) {
  const { esFavorito, alternar } = useFavoritos("acciones-argentinas");
  const favorito = esFavorito(simbolo);

  const [moneda, setMoneda] = useState<Moneda>("ARS");
  const [guiaDidactica, setGuiaDidactica] = useState(false);
  const [tabInferior, setTabInferior] = useState<TabInferior>("vision");

  const sd = fundamentals.summaryDetail;
  const dks = fundamentals.defaultKeyStatistics;
  const fd = fundamentals.financialData;
  const perfil = fundamentals.assetProfile;

  const cierres = useMemo(() => ohlcv.map((punto) => punto.cierre), [ohlcv]);
  const tecnicos = useMemo(() => (ohlcv.length > 0 ? calcularIndicadoresTecnicos(ohlcv, accion.volumen) : null), [ohlcv, accion.volumen]);
  const secciones = useMemo(() => construirSecciones(fundamentals), [fundamentals]);
  const rango52 = useMemo(
    () => calcularRango52Semanas(sd?.fiftyTwoWeekLow, sd?.fiftyTwoWeekHigh, cierres, accion.ultimoPrecio),
    [sd?.fiftyTwoWeekLow, sd?.fiftyTwoWeekHigh, cierres, accion.ultimoPrecio],
  );
  const evEbitda = useMemo(() => calcularEvEbitda(dks?.enterpriseToEbitda, dks?.enterpriseValue, fd?.ebitda), [dks?.enterpriseToEbitda, dks?.enterpriseValue, fd?.ebitda]);
  const upsidePct = useMemo(() => calcularUpside(accion.ultimoPrecio, fd?.targetMeanPrice), [accion.ultimoPrecio, fd?.targetMeanPrice]);
  const cclImplicito = useMemo(() => (adr ? calcularCclImplicito(accion.ultimoPrecio, adr.precioUsd, adr.accionesPorAdr) : null), [adr, accion.ultimoPrecio]);
  const spreadVsCclReferencia = useMemo(() => calcularSpreadVsCclReferencia(cclImplicito, cclVenta), [cclImplicito, cclVenta]);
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
      <HeroAccion
        simbolo={simbolo}
        nombre={nombre}
        sector={sector}
        industria={industria}
        panel={panel}
        accion={accion}
        mercadoAbierto={mercadoAbierto}
        favorito={favorito}
        onAlternarFavorito={() => alternar(simbolo)}
        adr={adr}
        cclImplicito={cclImplicito}
        spreadVsCclReferencia={spreadVsCclReferencia}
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
        <Modulo titulo="Cotización histórica" Icono={ChartLineUp}>
          <GraficoAccionAvanzado ohlcv={ohlcv} moneda={moneda} onMonedaChange={setMoneda} cclVenta={cclVenta} />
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
        {tabInferior === "tecnico" && <TabAnalisisTecnico tecnicos={tecnicos} sma50={sma50} sma200={sma200} beta={sd?.beta ?? null} ultimoPrecio={accion.ultimoPrecio} />}
        {tabInferior === "comparador" && <TabComparadorSectorial comparador={comparador} />}
      </Modulo>
    </div>
  );
}
