"use client";

import { useState } from "react";
import type { RiesgoPais } from "@/lib/argentinadatos/types";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import type { BcraVariable } from "@/lib/bcra/types";
import type { PuntoBalanzaComercial } from "@/lib/indec/historico";
import type { SectorEmae } from "@/lib/indec/sectores";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import type { RangoTiempo } from "@/lib/macro/rango";
import { ColumnaEvolucionTendencias } from "./ColumnaEvolucionTendencias";
import { ColumnaLaboralSocial } from "./ColumnaLaboralSocial";
import { ColumnaPreciosTasas } from "./ColumnaPreciosTasas";
import { FranjaKpis } from "./FranjaKpis";
import { type BaseValuacion, PanelMacroHeader } from "./PanelMacroHeader";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";

interface MacroLocalPanelProps {
  indicadores: BcraVariable[];
  error: string | null;
  errorExtra: string | null;
  errorIndec: string | null;
  riesgoPais: RiesgoPais | null;
  riesgoPaisError: string | null;
  historicoRiesgoPais: { fecha: string; valor: number }[];
  historicoRiesgoPaisError: string | null;
  historicoTcMinorista: PuntoHistoricoBcra[];
  historicoTcMinoristaError: string | null;
  historicoTcMayorista: PuntoHistoricoBcra[];
  historicoTcMayoristaError: string | null;
  historicoReservas: PuntoHistoricoBcra[];
  historicoReservasError: string | null;
  historicoIpcMensual: PuntoHistoricoBcra[];
  historicoIpcMensualError: string | null;
  historicoInflacion: PuntoHistoricoBcra[];
  historicoInflacionError: string | null;
  historicoBadlar: PuntoHistoricoBcra[];
  historicoBadlarError: string | null;
  historicoEmae: PuntoHistoricoBcra[];
  historicoEmaeError: string | null;
  historicoBalanzaComercial: PuntoBalanzaComercial[];
  historicoBalanzaComercialError: string | null;
  sectoresEmae: SectorEmae[];
  brechaBlue: number | null;
}

/**
 * Reemplaza a `MacroLocalGrid`: header con controles globales (rango,
 * valuación, guía didáctica), franja de KPIs ancla y una grilla de 3
 * columnas con pestañas analíticas en el centro. El estado de los controles
 * vive acá porque la franja de KPIs, la columna de evolución y la de
 * ingresos lo necesitan al mismo tiempo.
 */
export function MacroLocalPanel({
  indicadores,
  error,
  errorExtra,
  errorIndec,
  riesgoPais,
  riesgoPaisError,
  historicoRiesgoPais,
  historicoRiesgoPaisError,
  historicoTcMinorista,
  historicoTcMinoristaError,
  historicoTcMayorista,
  historicoTcMayoristaError,
  historicoReservas,
  historicoReservasError,
  historicoIpcMensual,
  historicoIpcMensualError,
  historicoInflacion,
  historicoInflacionError,
  historicoBadlar,
  historicoBadlarError,
  historicoEmae,
  historicoEmaeError,
  historicoBalanzaComercial,
  historicoBalanzaComercialError,
  sectoresEmae,
  brechaBlue,
}: MacroLocalPanelProps) {
  const [rango, setRango] = useState<RangoTiempo>("6m");
  const [valuacion, setValuacion] = useState<BaseValuacion>("nominal");
  const [guiaDidactica, setGuiaDidactica] = useState(true);

  const porId = new Map(indicadores.map((variable) => [variable.idVariable, variable]));
  const hayDatos = riesgoPais !== null || indicadores.length > 0;

  if (!hayDatos) {
    return (
      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card/40 px-3 py-3">
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {riesgoPaisError && <ErrorMessage>{riesgoPaisError}</ErrorMessage>}
        {!error && !riesgoPaisError && <p className="text-sm text-muted-foreground">No hay indicadores para mostrar.</p>}
      </div>
    );
  }

  const fechaMasReciente = [riesgoPais?.fecha, ...indicadores.map((v) => v.ultFechaInformada)]
    .filter((f): f is string => !!f)
    .sort()
    .at(-1);

  return (
    <div className="flex flex-col gap-4">
      <PanelMacroHeader
        rango={rango}
        onRangoChange={setRango}
        valuacion={valuacion}
        onValuacionChange={setValuacion}
        guiaDidactica={guiaDidactica}
        onGuiaDidacticaChange={setGuiaDidactica}
        actualizadoAl={fechaMasReciente ?? "—"}
      />

      {error && <ErrorMessage>{error}</ErrorMessage>}
      {errorExtra && <ErrorMessage>{errorExtra}</ErrorMessage>}
      {errorIndec && <ErrorMessage>{errorIndec}</ErrorMessage>}
      {riesgoPaisError && <ErrorMessage>{riesgoPaisError}</ErrorMessage>}
      {historicoRiesgoPaisError && <ErrorMessage>{historicoRiesgoPaisError}</ErrorMessage>}
      {historicoTcMinoristaError && <ErrorMessage>{historicoTcMinoristaError}</ErrorMessage>}
      {historicoTcMayoristaError && <ErrorMessage>{historicoTcMayoristaError}</ErrorMessage>}
      {historicoReservasError && <ErrorMessage>{historicoReservasError}</ErrorMessage>}
      {historicoIpcMensualError && <ErrorMessage>{historicoIpcMensualError}</ErrorMessage>}
      {historicoInflacionError && <ErrorMessage>{historicoInflacionError}</ErrorMessage>}
      {historicoBadlarError && <ErrorMessage>{historicoBadlarError}</ErrorMessage>}
      {historicoEmaeError && <ErrorMessage>{historicoEmaeError}</ErrorMessage>}
      {historicoBalanzaComercialError && <ErrorMessage>{historicoBalanzaComercialError}</ErrorMessage>}

      <WidgetErrorBoundary nombre="Franja de KPIs">
        <FranjaKpis
          riesgoPais={riesgoPais}
          historicoRiesgoPais={historicoRiesgoPais}
          tcMinorista={porId.get(4)?.ultValorInformado ?? null}
          historicoTcMinorista={historicoTcMinorista}
          tcMayorista={porId.get(5)?.ultValorInformado ?? null}
          historicoTcMayorista={historicoTcMayorista}
          reservas={porId.get(1)?.ultValorInformado ?? null}
          historicoReservas={historicoReservas}
          ipcMensual={porId.get(27)?.ultValorInformado ?? null}
          historicoIpcMensual={historicoIpcMensual}
          ipcInteranual={porId.get(28)?.ultValorInformado ?? null}
          historicoIpcInteranual={historicoInflacion}
          rango={rango}
          guiaDidactica={guiaDidactica}
        />
      </WidgetErrorBoundary>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
        <WidgetErrorBoundary nombre="Precios, moneda y tasas">
          <ColumnaPreciosTasas porId={porId} historicoBadlar={historicoBadlar} rango={rango} />
        </WidgetErrorBoundary>

        <WidgetErrorBoundary nombre="Evolución y tendencias macro">
          <ColumnaEvolucionTendencias
            porId={porId}
            historicoRiesgoPais={historicoRiesgoPais}
            historicoTcMinorista={historicoTcMinorista}
            historicoTcMayorista={historicoTcMayorista}
            historicoInflacion={historicoInflacion}
            historicoIpcMensual={historicoIpcMensual}
            historicoEmae={historicoEmae}
            historicoBalanzaComercial={historicoBalanzaComercial}
            sectoresEmae={sectoresEmae}
            brechaBlue={brechaBlue}
            rango={rango}
          />
        </WidgetErrorBoundary>

        <WidgetErrorBoundary nombre="Mercado laboral, social y fiscal">
          <ColumnaLaboralSocial porId={porId} indicadores={indicadores} valuacion={valuacion} />
        </WidgetErrorBoundary>
      </div>
    </div>
  );
}
