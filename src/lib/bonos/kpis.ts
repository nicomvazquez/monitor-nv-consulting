import type { FilaCaucion } from "@/lib/iol/caucion";
import type { BonoFila, LecapFila } from "@/lib/googlesheets/types";
import { datoFaltante, datoOk, type EstadoDato } from "./estado";

export interface KpiHardDollar {
  tickerLocal: string;
  tirLocal: number;
  tickerNy: string;
  tirNy: number;
  /** TIR ley local − TIR ley NY, en puntos porcentuales. Positivo: el mercado le exige más rendimiento a la ley local (más riesgo percibido de que un reestructuro la trate peor). */
  spreadPp: number;
}

/** Compara el bono más líquido de cada legislación (AL30 vs. GD30, el par de referencia habitual de la plaza) — no un promedio del tramo, para que el spread sea el que de verdad mira el mercado. */
export function construirKpiHardDollar(filasBonos: BonoFila[] | null): EstadoDato<KpiHardDollar> {
  const local = filasBonos?.find((f) => f.ticker === "AL30D" && f.tir !== null);
  const ny = filasBonos?.find((f) => f.ticker === "GD30D" && f.tir !== null);
  if (!local || !ny || local.tir === null || ny.tir === null) {
    return datoFaltante("No se encontró AL30/GD30 en la hoja de bonos.");
  }
  return datoOk({ tickerLocal: local.ticker, tirLocal: local.tir, tickerNy: ny.ticker, tirNy: ny.tir, spreadPp: local.tir - ny.tir });
}

export interface KpiTasaCortaPesos {
  lecapTicker: string;
  lecapTem: number;
  lecapDias: number;
  caucionTasaNominal: number;
  caucionPlazo: number;
}

/** LECAP de plazo más corto (referencia de tasa corta en pesos del mercado de capitales) vs. caución en pesos al plazo más corto disponible (referencia de tasa corta interbancaria/del call) — misma fuente IOL que ya usa la home (`getTasasCaucion`). */
export function construirKpiTasaCortaPesos(filasLecaps: LecapFila[] | null, filasCaucion: FilaCaucion[] | null): EstadoDato<KpiTasaCortaPesos> {
  const lecapsValidas = (filasLecaps ?? []).filter((f) => f.plazoAlVencimiento !== null && f.plazoAlVencimiento > 0 && f.tasaEfectivaMensual !== null);
  const lecapCorta = lecapsValidas.sort((a, b) => (a.plazoAlVencimiento as number) - (b.plazoAlVencimiento as number))[0];
  const caucionCorta = (filasCaucion ?? [])
    .filter((f) => f.pesos.tasa !== null && f.pesos.plazoDias !== null)
    .sort((a, b) => (a.pesos.plazoDias as number) - (b.pesos.plazoDias as number))[0];

  if (!lecapCorta || !caucionCorta) {
    return datoFaltante("Falta la LECAP más corta de la hoja o la caución en pesos más corta de IOL.");
  }

  return datoOk({
    lecapTicker: lecapCorta.ticker,
    lecapTem: lecapCorta.tasaEfectivaMensual as number,
    lecapDias: lecapCorta.plazoAlVencimiento as number,
    caucionTasaNominal: caucionCorta.pesos.tasa as number,
    caucionPlazo: caucionCorta.pesos.plazoDias as number,
  });
}

export interface KpiDolarImplicito {
  mep: number;
  ccl: number;
  /** CCL/MEP − 1, en %: el "canje" habitual entre liquidar en bolsa local o afuera. */
  canjePct: number;
}

export function construirKpiDolarImplicito(mep: number | null, ccl: number | null): EstadoDato<KpiDolarImplicito> {
  if (mep === null || ccl === null || mep <= 0) return datoFaltante("Falta MEP o CCL.");
  return datoOk({ mep, ccl, canjePct: (ccl / mep - 1) * 100 });
}

export interface ProximoVencimiento {
  ticker: string;
  dias: number;
  valorPago: number | null;
}

/** Los próximos pagos (cupón/amortización) entre bonos soberanos y LECAPs, ordenados por cercanía — no hay fuente real de calendario de licitaciones primarias todavía, así que esa parte del KPI original queda fuera (ver guía de la auditoría). */
export function construirProximosVencimientos(filasBonos: BonoFila[] | null, filasLecaps: LecapFila[] | null, cantidad = 3): EstadoDato<ProximoVencimiento[]> {
  const deBonos: ProximoVencimiento[] = (filasBonos ?? [])
    .filter((f) => f.diasAlProximoPago !== null && f.diasAlProximoPago >= 0)
    .map((f) => ({ ticker: f.ticker, dias: f.diasAlProximoPago as number, valorPago: f.valorPago }));
  // Algunas filas de la hoja de LECAPs quedan con "días al vto." negativos (dato vencido sin actualizar) — no son un "próximo" vencimiento, se descartan acá.
  const deLecaps: ProximoVencimiento[] = (filasLecaps ?? [])
    .filter((f) => f.plazoAlVencimiento !== null && f.plazoAlVencimiento >= 0)
    .map((f) => ({ ticker: f.ticker, dias: f.plazoAlVencimiento as number, valorPago: f.valorPagoVencimiento }));

  const todos = [...deBonos, ...deLecaps].sort((a, b) => a.dias - b.dias).slice(0, cantidad);
  if (todos.length === 0) return datoFaltante("No hay próximos pagos en la hoja de bonos ni de LECAPs.");
  return datoOk(todos);
}
