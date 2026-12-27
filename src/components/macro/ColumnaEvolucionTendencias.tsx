"use client";

import { useState } from "react";
import { ChartLineUp } from "@phosphor-icons/react/dist/ssr";
import {
  ID_EMAE_SINTETICO,
  ID_ICC_SINTETICO,
  ID_INDICE_SALARIOS_SINTETICO,
  ID_IPC_ESTACIONALES_SINTETICO,
  ID_IPC_NUCLEO_SINTETICO,
  ID_IPC_REGULADOS_SINTETICO,
  ID_IPI_MANUFACTURERO_SINTETICO,
  ID_IPI_MINERO_SINTETICO,
  ID_IPP_SINTETICO,
  ID_SALDO_COMERCIAL_SINTETICO,
  ID_TASA_DESOCUPACION_SINTETICO,
} from "@/lib/bcra/config";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import type { BcraVariable } from "@/lib/bcra/types";
import { Modulo } from "@/components/ui/Modulo";
import {
  diagnosticoActividad,
  diagnosticoCambiario,
  diagnosticoPrecios,
  diagnosticoResumen,
  diagnosticoSocial,
} from "@/lib/macro/diagnostico";
import { formatPrice, formatTasa } from "@/lib/format";
import { formatFechaMensual } from "@/lib/macro/formato";
import { recortarPorRango, type RangoTiempo } from "@/lib/macro/rango";
import type { SectorEmae } from "@/lib/indec/sectores";
import type { PuntoBalanzaComercial } from "@/lib/indec/historico";
import { GraficoIndicador } from "./GraficoIndicador";
import { StatTile } from "./StatTile";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";

const PESTANAS = ["Resumen Analítico", "Precios e IPC", "Sector Cambiario", "Actividad y Fiscal", "Social y Laboral"] as const;
type Pestania = (typeof PESTANAS)[number];

function DiagnosticoCallout({ frases }: { frases: string[] }) {
  if (frases.length === 0) return null;
  return (
    <div className="rounded-xl border border-accent/25 bg-accent/5 p-3">
      <p className="mb-1 text-[0.65rem] font-semibold uppercase tracking-wide text-accent">Diagnóstico rápido</p>
      <ul className="flex flex-col gap-1 text-xs leading-relaxed text-foreground/90">
        {frases.map((frase) => (
          <li key={frase}>{frase}</li>
        ))}
      </ul>
    </div>
  );
}

export function ColumnaEvolucionTendencias({
  porId,
  historicoRiesgoPais,
  historicoTcMinorista,
  historicoTcMayorista,
  historicoInflacion,
  historicoIpcMensual,
  historicoEmae,
  historicoBalanzaComercial,
  sectoresEmae,
  brechaBlue,
  rango,
}: {
  porId: Map<number, BcraVariable>;
  historicoRiesgoPais: { fecha: string; valor: number }[];
  historicoTcMinorista: PuntoHistoricoBcra[];
  historicoTcMayorista: PuntoHistoricoBcra[];
  historicoInflacion: PuntoHistoricoBcra[];
  historicoIpcMensual: PuntoHistoricoBcra[];
  historicoEmae: PuntoHistoricoBcra[];
  historicoBalanzaComercial: PuntoBalanzaComercial[];
  sectoresEmae: SectorEmae[];
  brechaBlue: number | null;
  rango: RangoTiempo;
}) {
  const [pestania, setPestania] = useState<Pestania>("Resumen Analítico");

  const ipcMensual = porId.get(27)?.ultValorInformado ?? null;
  const ipcInteranual = porId.get(28)?.ultValorInformado ?? null;
  const ipcNucleo = porId.get(ID_IPC_NUCLEO_SINTETICO)?.ultValorInformado ?? null;
  const ippInteranual = porId.get(ID_IPP_SINTETICO)?.ultValorInformado ?? null;
  const tcMinorista = porId.get(4)?.ultValorInformado ?? null;
  const tcMayorista = porId.get(5)?.ultValorInformado ?? null;
  const emaeInteranual = porId.get(ID_EMAE_SINTETICO)?.ultValorInformado ?? null;
  const ipiManufacturero = porId.get(ID_IPI_MANUFACTURERO_SINTETICO)?.ultValorInformado ?? null;
  const ipiMinero = porId.get(ID_IPI_MINERO_SINTETICO)?.ultValorInformado ?? null;
  const saldoComercial = porId.get(ID_SALDO_COMERCIAL_SINTETICO)?.ultValorInformado ?? null;
  const desocupacion = porId.get(ID_TASA_DESOCUPACION_SINTETICO)?.ultValorInformado ?? null;
  const salarioInteranual = porId.get(ID_INDICE_SALARIOS_SINTETICO)?.ultValorInformado ?? null;

  const rRiesgoPais = recortarPorRango(historicoRiesgoPais, rango);
  const rTcMinorista = recortarPorRango(historicoTcMinorista, rango);
  const rTcMayorista = recortarPorRango(historicoTcMayorista, rango);
  const rInflacion = recortarPorRango(historicoInflacion, rango);
  const rIpcMensual = recortarPorRango(historicoIpcMensual, rango);
  const rEmae = recortarPorRango(historicoEmae, rango);
  const rBalanza = recortarPorRango(historicoBalanzaComercial, rango);

  const deltaPorcentual = (puntos: { valor: number }[]) =>
    puntos.length > 1 ? ((puntos[puntos.length - 1].valor - puntos[0].valor) / puntos[0].valor) * 100 : null;

  return (
    <Modulo titulo="Evolución y tendencias macro" Icono={ChartLineUp} contentClassName="flex flex-col gap-3 p-2.5 sm:p-3">
      <div role="tablist" aria-label="Secciones de evolución macro" className="flex flex-wrap gap-1 rounded-lg border border-border bg-background/40 p-1">
        {PESTANAS.map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={pestania === p}
            onClick={() => setPestania(p)}
            className={
              "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors " +
              (pestania === p ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground")
            }
          >
            {p}
          </button>
        ))}
      </div>

      {pestania === "Resumen Analítico" && (
        <div role="tabpanel" className="flex flex-col gap-3">
          <WidgetErrorBoundary nombre="Riesgo país">
            {rRiesgoPais.length > 1 && (
              <GraficoIndicador titulo="Riesgo país" puntos={rRiesgoPais} formatearValor={(v) => `${v.toLocaleString("es-AR")} pb`} />
            )}
          </WidgetErrorBoundary>
          <WidgetErrorBoundary nombre="Tipo de cambio minorista">
            {rTcMinorista.length > 1 && (
              <GraficoIndicador titulo="Tipo de cambio minorista" puntos={rTcMinorista} formatearValor={(v) => `$ ${formatPrice(v)}`} />
            )}
          </WidgetErrorBoundary>
          <WidgetErrorBoundary nombre="Inflación interanual">
            {rInflacion.length > 1 && (
              <GraficoIndicador
                titulo="Inflación interanual"
                puntos={rInflacion}
                formatearValor={formatTasa}
                formatearFecha={formatFechaMensual}
                tipoVariacion="puntos"
              />
            )}
          </WidgetErrorBoundary>
          <DiagnosticoCallout frases={diagnosticoResumen(deltaPorcentual(rRiesgoPais), ipcInteranual, deltaPorcentual(rTcMinorista))} />
        </div>
      )}

      {pestania === "Precios e IPC" && (
        <div role="tabpanel" className="flex flex-col gap-3">
          <WidgetErrorBoundary nombre="IPC mensual">
            {rIpcMensual.length > 1 && (
              <GraficoIndicador
                titulo="IPC mensual"
                puntos={rIpcMensual}
                formatearValor={formatTasa}
                formatearFecha={formatFechaMensual}
                tipoVariacion="puntos"
              />
            )}
          </WidgetErrorBoundary>
          <div className="grid grid-cols-3 gap-2">
            {[
              ID_IPC_NUCLEO_SINTETICO,
              ID_IPC_REGULADOS_SINTETICO,
              ID_IPC_ESTACIONALES_SINTETICO,
              ID_IPP_SINTETICO,
              ID_ICC_SINTETICO,
            ].map((id) => {
              const variable = porId.get(id);
              if (!variable) return null;
              return (
                <StatTile
                  key={id}
                  label={variable.descripcion.replace(/\.$/, "")}
                  value={formatTasa(variable.ultValorInformado)}
                  fecha={variable.ultFechaInformada}
                />
              );
            })}
          </div>
          <DiagnosticoCallout frases={diagnosticoPrecios(ipcMensual, ipcInteranual, ipcNucleo, ippInteranual)} />
        </div>
      )}

      {pestania === "Sector Cambiario" && (
        <div role="tabpanel" className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <WidgetErrorBoundary nombre="Tipo de cambio mayorista">
              {rTcMayorista.length > 1 && (
                <GraficoIndicador titulo="TC mayorista" puntos={rTcMayorista} formatearValor={(v) => `$ ${formatPrice(v)}`} />
              )}
            </WidgetErrorBoundary>
            <WidgetErrorBoundary nombre="Tipo de cambio minorista">
              {rTcMinorista.length > 1 && (
                <GraficoIndicador titulo="TC minorista" puntos={rTcMinorista} formatearValor={(v) => `$ ${formatPrice(v)}`} />
              )}
            </WidgetErrorBoundary>
          </div>
          <DiagnosticoCallout frases={diagnosticoCambiario(tcMinorista, tcMayorista, brechaBlue)} />
        </div>
      )}

      {pestania === "Actividad y Fiscal" && (
        <div role="tabpanel" className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <WidgetErrorBoundary nombre="EMAE interanual">
              {rEmae.length > 1 && (
                <GraficoIndicador
                  titulo="EMAE interanual"
                  puntos={rEmae}
                  formatearValor={formatTasa}
                  formatearFecha={formatFechaMensual}
                  tipoVariacion="puntos"
                />
              )}
            </WidgetErrorBoundary>
            <WidgetErrorBoundary nombre="Saldo comercial">
              {rBalanza.length > 1 && (
                <GraficoIndicador
                  titulo="Saldo comercial"
                  puntos={rBalanza.map((p) => ({ fecha: p.fecha, valor: p.saldo }))}
                  formatearValor={(v) => `US$ ${formatPrice(v)} M`}
                  formatearFecha={formatFechaMensual}
                />
              )}
            </WidgetErrorBoundary>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[ID_IPI_MANUFACTURERO_SINTETICO, ID_IPI_MINERO_SINTETICO].map((id) => {
              const variable = porId.get(id);
              if (!variable) return null;
              return (
                <StatTile
                  key={id}
                  label={variable.descripcion.replace(/\.$/, "")}
                  value={formatTasa(variable.ultValorInformado)}
                  fecha={variable.ultFechaInformada}
                />
              );
            })}
          </div>
          {sectoresEmae.length > 0 && (
            <WidgetErrorBoundary nombre="EMAE por sector">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {sectoresEmae.map((sector) => (
                  <StatTile key={sector.codigo} label={sector.descripcion} value={formatTasa(sector.variacionInteranual)} />
                ))}
              </div>
            </WidgetErrorBoundary>
          )}
          <p className="text-[0.7rem] text-muted-foreground/60">
            Resultado fiscal y deuda pública: pendientes de una fuente gratuita verificada (ver glosario).
          </p>
          <DiagnosticoCallout frases={diagnosticoActividad(emaeInteranual, saldoComercial, ipiManufacturero, ipiMinero)} />
        </div>
      )}

      {pestania === "Social y Laboral" && (
        <div role="tabpanel" className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <StatTile label="Salario nominal (i.a.)" value={salarioInteranual !== null ? formatTasa(salarioInteranual) : "—"} />
            <StatTile label="Inflación (i.a.)" value={ipcInteranual !== null ? formatTasa(ipcInteranual) : "—"} />
          </div>
          <DiagnosticoCallout frases={diagnosticoSocial(desocupacion, salarioInteranual, ipcInteranual)} />
        </div>
      )}
    </Modulo>
  );
}
