"use client";

import { useState } from "react";
import { ChartLineUp } from "@phosphor-icons/react/dist/ssr";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { Modulo } from "@/components/ui/Modulo";
import {
  diagnosticoActividadConsumo,
  diagnosticoMercadosCommodities,
  diagnosticoPreciosEmpleoGlobal,
  diagnosticoResumenGlobal,
  diagnosticoTasasCurva,
} from "@/lib/macro/diagnosticoInternacional";
import { formatPrice, formatTasa } from "@/lib/format";
import { formatFechaMensual } from "@/lib/macro/formato";
import { recortarPorRango, type RangoTiempo } from "@/lib/macro/rango";
import { configInternacionalDe } from "@/lib/macro/seriesConfigInternacional";
import { GraficoIndicador } from "./GraficoIndicador";
import { StatTile } from "./StatTile";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";

const PESTANAS = ["Resumen Analítico", "Tasas y Curva", "Precios y Empleo", "Actividad y Consumo", "Mercados y Commodities"] as const;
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

function deltaPorcentual(puntos: { valor: number }[]): number | null {
  return puntos.length > 1 ? ((puntos[puntos.length - 1].valor - puntos[0].valor) / puntos[0].valor) * 100 : null;
}

function deltaPuntos(puntos: { valor: number }[]): number | null {
  return puntos.length > 1 ? puntos[puntos.length - 1].valor - puntos[0].valor : null;
}

export function ColumnaEvolucionGlobal({
  historicoVix,
  historicoSp500,
  historicoUst10y,
  historicoUst2y,
  historicoFedFunds,
  historicoCpi,
  historicoDesempleo,
  historicoDxy,
  historicoOro,
  historicoPetroleo,
  historicoSoja,
  historicoPayems,
  historicoIcsa,
  historicoHoust,
  historicoRsxfs,
  pce,
  pbi,
  spread2s10s,
  hySpread,
  breakeven5y,
  breakeven10y,
  umcsent,
  rango,
}: {
  historicoVix: PuntoHistoricoBcra[];
  historicoSp500: PuntoHistoricoBcra[];
  historicoUst10y: PuntoHistoricoBcra[];
  historicoUst2y: PuntoHistoricoBcra[];
  historicoFedFunds: PuntoHistoricoBcra[];
  historicoCpi: PuntoHistoricoBcra[];
  historicoDesempleo: PuntoHistoricoBcra[];
  historicoDxy: PuntoHistoricoBcra[];
  historicoOro: PuntoHistoricoBcra[];
  historicoPetroleo: PuntoHistoricoBcra[];
  historicoSoja: PuntoHistoricoBcra[];
  historicoPayems: PuntoHistoricoBcra[];
  historicoIcsa: PuntoHistoricoBcra[];
  historicoHoust: PuntoHistoricoBcra[];
  historicoRsxfs: PuntoHistoricoBcra[];
  pce: number | null;
  pbi: number | null;
  spread2s10s: number | null;
  hySpread: number | null;
  breakeven5y: number | null;
  breakeven10y: number | null;
  umcsent: number | null;
  rango: RangoTiempo;
}) {
  const [pestania, setPestania] = useState<Pestania>("Resumen Analítico");

  const rVix = recortarPorRango(historicoVix, rango);
  const rSp500 = recortarPorRango(historicoSp500, rango);
  const rUst10y = recortarPorRango(historicoUst10y, rango);
  const rUst2y = recortarPorRango(historicoUst2y, rango);
  const rFedFunds = recortarPorRango(historicoFedFunds, rango);
  const rCpi = recortarPorRango(historicoCpi, rango);
  const rDesempleo = recortarPorRango(historicoDesempleo, rango);
  const rOro = recortarPorRango(historicoOro, rango);
  const rPetroleo = recortarPorRango(historicoPetroleo, rango);
  const rSoja = recortarPorRango(historicoSoja, rango);
  const rDxy = recortarPorRango(historicoDxy, rango);
  const rIcsa = recortarPorRango(historicoIcsa, rango).map((p) => ({ fecha: p.fecha, valor: p.valor / 1000 }));
  const rHoust = recortarPorRango(historicoHoust, rango);
  const rRsxfs = recortarPorRango(historicoRsxfs, rango).map((p) => ({ fecha: p.fecha, valor: p.valor / 1000 }));

  const vixActual = historicoVix.at(-1)?.valor ?? null;
  const fedFundsActual = historicoFedFunds.at(-1)?.valor ?? null;
  const cpiActual = historicoCpi.at(-1)?.valor ?? null;
  const desempleoActual = historicoDesempleo.at(-1)?.valor ?? null;
  const payemsDelta = deltaPuntos(historicoPayems);
  const joblessClaimsActual = historicoIcsa.at(-1)?.valor ?? null;
  const housingDeltaPct = deltaPorcentual(recortarPorRango(historicoHoust, rango));
  const retailDeltaPct = deltaPorcentual(recortarPorRango(historicoRsxfs, rango));

  return (
    <Modulo titulo="Evolución y tendencias macro global" Icono={ChartLineUp} contentClassName="flex flex-col gap-3 p-2.5 sm:p-3">
      <div
        role="tablist"
        aria-label="Secciones de evolución macro global"
        className="flex flex-wrap gap-1 rounded-lg border border-border bg-background/40 p-1"
      >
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
          <WidgetErrorBoundary nombre="VIX">
            {rVix.length > 1 && <GraficoIndicador titulo="VIX" puntos={rVix} formatearValor={formatPrice} />}
          </WidgetErrorBoundary>
          <WidgetErrorBoundary nombre="S&P 500">
            {rSp500.length > 1 && <GraficoIndicador titulo="S&P 500" puntos={rSp500} formatearValor={(v) => formatPrice(v)} />}
          </WidgetErrorBoundary>
          <WidgetErrorBoundary nombre="UST 10 años">
            {rUst10y.length > 1 && (
              <GraficoIndicador titulo="UST 10 años" puntos={rUst10y} formatearValor={(v) => `${formatTasa(v)}`} tipoVariacion="puntos" />
            )}
          </WidgetErrorBoundary>
          <DiagnosticoCallout frases={diagnosticoResumenGlobal(vixActual, deltaPorcentual(rSp500), deltaPuntos(rUst10y))} />
        </div>
      )}

      {pestania === "Tasas y Curva" && (
        <div role="tabpanel" className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <WidgetErrorBoundary nombre="UST 10 años">
              {rUst10y.length > 1 && (
                <GraficoIndicador titulo="UST 10 años" puntos={rUst10y} formatearValor={formatTasa} tipoVariacion="puntos" />
              )}
            </WidgetErrorBoundary>
            <WidgetErrorBoundary nombre="UST 2 años">
              {rUst2y.length > 1 && (
                <GraficoIndicador titulo="UST 2 años" puntos={rUst2y} formatearValor={formatTasa} tipoVariacion="puntos" />
              )}
            </WidgetErrorBoundary>
          </div>
          <WidgetErrorBoundary nombre="Tasa de la Fed">
            {rFedFunds.length > 1 && (
              <GraficoIndicador titulo="Tasa de la Fed" puntos={rFedFunds} formatearValor={(v) => `${v.toFixed(2)}%`} tipoVariacion="puntos" />
            )}
          </WidgetErrorBoundary>
          <DiagnosticoCallout frases={diagnosticoTasasCurva(fedFundsActual, spread2s10s, hySpread)} />
        </div>
      )}

      {pestania === "Precios y Empleo" && (
        <div role="tabpanel" className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <WidgetErrorBoundary nombre="Inflación CPI">
              {rCpi.length > 1 && (
                <GraficoIndicador
                  titulo="Inflación CPI (i.a.)"
                  puntos={rCpi}
                  formatearValor={formatTasa}
                  formatearFecha={formatFechaMensual}
                  tipoVariacion="puntos"
                />
              )}
            </WidgetErrorBoundary>
            <WidgetErrorBoundary nombre="Desempleo">
              {rDesempleo.length > 1 && (
                <GraficoIndicador
                  titulo="Desempleo"
                  puntos={rDesempleo}
                  formatearValor={formatTasa}
                  formatearFecha={formatFechaMensual}
                  tipoVariacion="puntos"
                />
              )}
            </WidgetErrorBoundary>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {payemsDelta !== null && (
              <StatTile
                label="Nómina no agrícola"
                tituloCompleto={configInternacionalDe("PAYEMS")?.descripcionCorta}
                value={`${payemsDelta >= 0 ? "+" : ""}${formatPrice(payemsDelta)} mil`}
              />
            )}
            {umcsent !== null && (
              <StatTile
                label="Confianza del consumidor"
                tituloCompleto={configInternacionalDe("UMCSENT")?.descripcionCorta}
                value={formatPrice(umcsent)}
              />
            )}
            {breakeven5y !== null && (
              <StatTile
                label="Inflación esperada 5 años"
                tituloCompleto={configInternacionalDe("BREAKEVEN_5Y")?.descripcionCorta}
                value={formatTasa(breakeven5y)}
              />
            )}
            {breakeven10y !== null && (
              <StatTile
                label="Inflación esperada 10 años"
                tituloCompleto={configInternacionalDe("BREAKEVEN_10Y")?.descripcionCorta}
                value={formatTasa(breakeven10y)}
              />
            )}
          </div>
          <DiagnosticoCallout frases={diagnosticoPreciosEmpleoGlobal(cpiActual, pce, desempleoActual, payemsDelta, umcsent)} />
        </div>
      )}

      {pestania === "Actividad y Consumo" && (
        <div role="tabpanel" className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <WidgetErrorBoundary nombre="Solicitudes de desempleo">
              {rIcsa.length > 1 && (
                <GraficoIndicador
                  titulo="Solicitudes de desempleo (semanal)"
                  puntos={rIcsa}
                  formatearValor={(v) => `${formatPrice(v)} mil`}
                />
              )}
            </WidgetErrorBoundary>
            <WidgetErrorBoundary nombre="Permisos de construcción">
              {rHoust.length > 1 && (
                <GraficoIndicador titulo="Permisos de construcción" puntos={rHoust} formatearValor={(v) => `${formatPrice(v)} mil u.`} />
              )}
            </WidgetErrorBoundary>
          </div>
          <WidgetErrorBoundary nombre="Ventas minoristas">
            {rRsxfs.length > 1 && (
              <GraficoIndicador titulo="Ventas minoristas" puntos={rRsxfs} formatearValor={(v) => `US$ ${formatPrice(v)} MM`} />
            )}
          </WidgetErrorBoundary>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {pbi !== null && <StatTile label="PBI (trim. anualizado)" tituloCompleto={configInternacionalDe("PBI")?.descripcionCorta} value={formatTasa(pbi)} />}
          </div>
          <DiagnosticoCallout frases={diagnosticoActividadConsumo(pbi, joblessClaimsActual, housingDeltaPct, retailDeltaPct)} />
        </div>
      )}

      {pestania === "Mercados y Commodities" && (
        <div role="tabpanel" className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <WidgetErrorBoundary nombre="S&P 500">
              {rSp500.length > 1 && <GraficoIndicador titulo="S&P 500" puntos={rSp500} formatearValor={formatPrice} />}
            </WidgetErrorBoundary>
            <WidgetErrorBoundary nombre="Oro">
              {rOro.length > 1 && <GraficoIndicador titulo="Oro" puntos={rOro} formatearValor={(v) => `US$ ${formatPrice(v)}`} />}
            </WidgetErrorBoundary>
          </div>
          <WidgetErrorBoundary nombre="Petróleo WTI">
            {rPetroleo.length > 1 && (
              <GraficoIndicador titulo="Petróleo WTI" puntos={rPetroleo} formatearValor={(v) => `US$ ${formatPrice(v)}`} />
            )}
          </WidgetErrorBoundary>
          <DiagnosticoCallout
            frases={diagnosticoMercadosCommodities(deltaPorcentual(rSoja), deltaPorcentual(rPetroleo), deltaPorcentual(rDxy))}
          />
        </div>
      )}
    </Modulo>
  );
}
