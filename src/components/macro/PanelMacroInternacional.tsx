"use client";

import { useState } from "react";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import type { RangoTiempo } from "@/lib/macro/rango";
import type { FilaCotizacion } from "@/lib/types";
import { ColumnaEvolucionGlobal } from "./ColumnaEvolucionGlobal";
import { ColumnaMercadosCommodities } from "./ColumnaMercadosCommodities";
import { ColumnaTasasGlobal } from "./ColumnaTasasGlobal";
import { FranjaKpisInternacional } from "./FranjaKpisInternacional";
import { PanelMacroHeader } from "./PanelMacroHeader";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";

interface PanelMacroInternacionalProps {
  historicoVix: PuntoHistoricoBcra[];
  errorVix: string | null;
  historicoSp500: PuntoHistoricoBcra[];
  errorSp500: string | null;
  historicoDxy: PuntoHistoricoBcra[];
  errorDxy: string | null;
  historicoOro: PuntoHistoricoBcra[];
  errorOro: string | null;
  historicoPetroleo: PuntoHistoricoBcra[];
  errorPetroleo: string | null;
  historicoSoja: PuntoHistoricoBcra[];
  errorSoja: string | null;
  historicoUst10y: PuntoHistoricoBcra[];
  errorUst10y: string | null;
  historicoUst2y: PuntoHistoricoBcra[];
  errorUst2y: string | null;
  historicoFedFunds: PuntoHistoricoBcra[];
  errorFedFunds: string | null;
  historicoCpi: PuntoHistoricoBcra[];
  errorCpi: string | null;
  historicoDesempleo: PuntoHistoricoBcra[];
  errorDesempleo: string | null;
  spread2s10s: PuntoHistoricoBcra[];
  errorSpread: string | null;
  pce: PuntoHistoricoBcra[];
  errorPce: string | null;
  pbi: PuntoHistoricoBcra[];
  errorPbi: string | null;
  m2: PuntoHistoricoBcra[];
  errorM2: string | null;
  historicoWalcl: PuntoHistoricoBcra[];
  errorWalcl: string | null;
  historicoHySpread: PuntoHistoricoBcra[];
  errorHySpread: string | null;
  historicoIgSpread: PuntoHistoricoBcra[];
  errorIgSpread: string | null;
  historicoPayems: PuntoHistoricoBcra[];
  errorPayems: string | null;
  breakeven5y: PuntoHistoricoBcra[];
  errorBreakeven5y: string | null;
  breakeven10y: PuntoHistoricoBcra[];
  errorBreakeven10y: string | null;
  umcsent: PuntoHistoricoBcra[];
  errorUmcsent: string | null;
  historicoEem: PuntoHistoricoBcra[];
  errorEem: string | null;
  ust3m: PuntoHistoricoBcra[];
  errorUst3m: string | null;
  historicoIcsa: PuntoHistoricoBcra[];
  errorIcsa: string | null;
  historicoHoust: PuntoHistoricoBcra[];
  errorHoust: string | null;
  historicoRsxfs: PuntoHistoricoBcra[];
  errorRsxfs: string | null;
  historicoShanghai: PuntoHistoricoBcra[];
  errorShanghai: string | null;
  historicoYuan: PuntoHistoricoBcra[];
  errorYuan: string | null;
  historicoBrent: PuntoHistoricoBcra[];
  errorBrent: string | null;
  historicoCobre: PuntoHistoricoBcra[];
  errorCobre: string | null;
  historicoGasNatural: PuntoHistoricoBcra[];
  errorGasNatural: string | null;
  indices: FilaCotizacion[];
  errorIndices: string | null;
  commodities: FilaCotizacion[];
  errorCommodities: string | null;
}

/**
 * Equivalente de `MacroLocalPanel` para la pestaña Internacional: mismo
 * patrón (header con rango + guía didáctica — sin selector de valuación,
 * acá no hay noción de pesos/dólares —, franja de KPIs y grilla de 3
 * columnas), pero con series de FRED (Fed, Tesoro, inflación/empleo de
 * EE.UU.) y Yahoo Finance (VIX, índices, commodities) en vez de BCRA/INDEC.
 */
export function PanelMacroInternacional({
  historicoVix,
  errorVix,
  historicoSp500,
  errorSp500,
  historicoDxy,
  errorDxy,
  historicoOro,
  errorOro,
  historicoPetroleo,
  errorPetroleo,
  historicoSoja,
  errorSoja,
  historicoUst10y,
  errorUst10y,
  historicoUst2y,
  errorUst2y,
  historicoFedFunds,
  errorFedFunds,
  historicoCpi,
  errorCpi,
  historicoDesempleo,
  errorDesempleo,
  spread2s10s,
  errorSpread,
  pce,
  errorPce,
  pbi,
  errorPbi,
  m2,
  errorM2,
  historicoWalcl,
  errorWalcl,
  historicoHySpread,
  errorHySpread,
  historicoIgSpread,
  errorIgSpread,
  historicoPayems,
  errorPayems,
  breakeven5y,
  errorBreakeven5y,
  breakeven10y,
  errorBreakeven10y,
  umcsent,
  errorUmcsent,
  historicoEem,
  errorEem,
  ust3m,
  errorUst3m,
  historicoIcsa,
  errorIcsa,
  historicoHoust,
  errorHoust,
  historicoRsxfs,
  errorRsxfs,
  historicoShanghai,
  errorShanghai,
  historicoYuan,
  errorYuan,
  historicoBrent,
  errorBrent,
  historicoCobre,
  errorCobre,
  historicoGasNatural,
  errorGasNatural,
  indices,
  errorIndices,
  commodities,
  errorCommodities,
}: PanelMacroInternacionalProps) {
  const [rango, setRango] = useState<RangoTiempo>("6m");
  const [guiaDidactica, setGuiaDidactica] = useState(true);

  const vix = historicoVix.at(-1)?.valor ?? null;
  const sp500 = historicoSp500.at(-1)?.valor ?? null;
  const dxy = historicoDxy.at(-1)?.valor ?? null;
  const ust10y = historicoUst10y.at(-1)?.valor ?? null;
  const ust2y = historicoUst2y.at(-1)?.valor ?? null;
  const fedFunds = historicoFedFunds.at(-1)?.valor ?? null;
  const cpi = historicoCpi.at(-1)?.valor ?? null;
  const spreadActual = spread2s10s.at(-1)?.valor ?? null;
  const pceActual = pce.at(-1)?.valor ?? null;
  const pbiActual = pbi.at(-1)?.valor ?? null;
  const m2Actual = m2.at(-1)?.valor ?? null;
  const walclActual = historicoWalcl.at(-1)?.valor ?? null;
  const hySpreadActual = historicoHySpread.at(-1)?.valor ?? null;
  const igSpreadActual = historicoIgSpread.at(-1)?.valor ?? null;
  const breakeven5yActual = breakeven5y.at(-1)?.valor ?? null;
  const breakeven10yActual = breakeven10y.at(-1)?.valor ?? null;
  const umcsentActual = umcsent.at(-1)?.valor ?? null;
  const ust3mActual = ust3m.at(-1)?.valor ?? null;

  const hayDatos = vix !== null || sp500 !== null || fedFunds !== null || indices.length > 0;

  if (!hayDatos) {
    return (
      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card/40 px-3 py-3">
        {errorVix && <ErrorMessage>{errorVix}</ErrorMessage>}
        {errorFedFunds && <ErrorMessage>{errorFedFunds}</ErrorMessage>}
        {!errorVix && !errorFedFunds && <p className="text-sm text-muted-foreground">No hay indicadores para mostrar.</p>}
      </div>
    );
  }

  const fechaMasReciente = [historicoVix.at(-1)?.fecha, historicoFedFunds.at(-1)?.fecha, historicoCpi.at(-1)?.fecha]
    .filter((f): f is string => !!f)
    .sort()
    .at(-1);

  return (
    <div className="flex flex-col gap-4">
      <PanelMacroHeader
        rango={rango}
        onRangoChange={setRango}
        guiaDidactica={guiaDidactica}
        onGuiaDidacticaChange={setGuiaDidactica}
        actualizadoAl={fechaMasReciente ?? "—"}
      />

      {errorVix && <ErrorMessage>{errorVix}</ErrorMessage>}
      {errorSp500 && <ErrorMessage>{errorSp500}</ErrorMessage>}
      {errorDxy && <ErrorMessage>{errorDxy}</ErrorMessage>}
      {errorOro && <ErrorMessage>{errorOro}</ErrorMessage>}
      {errorPetroleo && <ErrorMessage>{errorPetroleo}</ErrorMessage>}
      {errorSoja && <ErrorMessage>{errorSoja}</ErrorMessage>}
      {errorUst10y && <ErrorMessage>{errorUst10y}</ErrorMessage>}
      {errorUst2y && <ErrorMessage>{errorUst2y}</ErrorMessage>}
      {errorFedFunds && <ErrorMessage>{errorFedFunds}</ErrorMessage>}
      {errorCpi && <ErrorMessage>{errorCpi}</ErrorMessage>}
      {errorDesempleo && <ErrorMessage>{errorDesempleo}</ErrorMessage>}
      {errorSpread && <ErrorMessage>{errorSpread}</ErrorMessage>}
      {errorPce && <ErrorMessage>{errorPce}</ErrorMessage>}
      {errorPbi && <ErrorMessage>{errorPbi}</ErrorMessage>}
      {errorM2 && <ErrorMessage>{errorM2}</ErrorMessage>}
      {errorWalcl && <ErrorMessage>{errorWalcl}</ErrorMessage>}
      {errorHySpread && <ErrorMessage>{errorHySpread}</ErrorMessage>}
      {errorIgSpread && <ErrorMessage>{errorIgSpread}</ErrorMessage>}
      {errorPayems && <ErrorMessage>{errorPayems}</ErrorMessage>}
      {errorBreakeven5y && <ErrorMessage>{errorBreakeven5y}</ErrorMessage>}
      {errorBreakeven10y && <ErrorMessage>{errorBreakeven10y}</ErrorMessage>}
      {errorUmcsent && <ErrorMessage>{errorUmcsent}</ErrorMessage>}
      {errorEem && <ErrorMessage>{errorEem}</ErrorMessage>}
      {errorUst3m && <ErrorMessage>{errorUst3m}</ErrorMessage>}
      {errorIcsa && <ErrorMessage>{errorIcsa}</ErrorMessage>}
      {errorHoust && <ErrorMessage>{errorHoust}</ErrorMessage>}
      {errorRsxfs && <ErrorMessage>{errorRsxfs}</ErrorMessage>}
      {errorShanghai && <ErrorMessage>{errorShanghai}</ErrorMessage>}
      {errorYuan && <ErrorMessage>{errorYuan}</ErrorMessage>}
      {errorBrent && <ErrorMessage>{errorBrent}</ErrorMessage>}
      {errorCobre && <ErrorMessage>{errorCobre}</ErrorMessage>}
      {errorGasNatural && <ErrorMessage>{errorGasNatural}</ErrorMessage>}
      {errorIndices && <ErrorMessage>{errorIndices}</ErrorMessage>}
      {errorCommodities && <ErrorMessage>{errorCommodities}</ErrorMessage>}

      <WidgetErrorBoundary nombre="Franja de KPIs internacional">
        <FranjaKpisInternacional
          vix={vix}
          historicoVix={historicoVix}
          sp500={sp500}
          historicoSp500={historicoSp500}
          dxy={dxy}
          historicoDxy={historicoDxy}
          ust10y={ust10y}
          historicoUst10y={historicoUst10y}
          fedFunds={fedFunds}
          historicoFedFunds={historicoFedFunds}
          cpi={cpi}
          historicoCpi={historicoCpi}
          rango={rango}
          guiaDidactica={guiaDidactica}
        />
      </WidgetErrorBoundary>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
        <WidgetErrorBoundary nombre="Tasas y curva de rendimientos">
          <ColumnaTasasGlobal
            historicoFedFunds={historicoFedFunds}
            ust2y={ust2y}
            fechaUst2y={historicoUst2y.at(-1)?.fecha}
            ust10y={ust10y}
            fechaUst10y={historicoUst10y.at(-1)?.fecha}
            spread2s10s={spreadActual}
            fechaSpread={spread2s10s.at(-1)?.fecha}
            m2={m2Actual}
            fechaM2={m2.at(-1)?.fecha}
            walcl={walclActual}
            fechaWalcl={historicoWalcl.at(-1)?.fecha}
            hySpread={hySpreadActual}
            fechaHySpread={historicoHySpread.at(-1)?.fecha}
            igSpread={igSpreadActual}
            fechaIgSpread={historicoIgSpread.at(-1)?.fecha}
            ust3m={ust3mActual}
            fechaUst3m={ust3m.at(-1)?.fecha}
            rango={rango}
          />
        </WidgetErrorBoundary>

        <WidgetErrorBoundary nombre="Evolución y tendencias macro global">
          <ColumnaEvolucionGlobal
            historicoVix={historicoVix}
            historicoSp500={historicoSp500}
            historicoUst10y={historicoUst10y}
            historicoUst2y={historicoUst2y}
            historicoFedFunds={historicoFedFunds}
            historicoCpi={historicoCpi}
            historicoDesempleo={historicoDesempleo}
            historicoDxy={historicoDxy}
            historicoOro={historicoOro}
            historicoPetroleo={historicoPetroleo}
            historicoSoja={historicoSoja}
            historicoPayems={historicoPayems}
            historicoIcsa={historicoIcsa}
            historicoHoust={historicoHoust}
            historicoRsxfs={historicoRsxfs}
            pce={pceActual}
            pbi={pbiActual}
            spread2s10s={spreadActual}
            hySpread={hySpreadActual}
            breakeven5y={breakeven5yActual}
            breakeven10y={breakeven10yActual}
            umcsent={umcsentActual}
            rango={rango}
          />
        </WidgetErrorBoundary>

        <WidgetErrorBoundary nombre="Mercados y commodities">
          <ColumnaMercadosCommodities
            indices={indices}
            commodities={commodities}
            historicoEem={historicoEem}
            historicoShanghai={historicoShanghai}
            historicoYuan={historicoYuan}
            historicoBrent={historicoBrent}
            historicoCobre={historicoCobre}
            historicoGasNatural={historicoGasNatural}
          />
        </WidgetErrorBoundary>
      </div>
    </div>
  );
}
