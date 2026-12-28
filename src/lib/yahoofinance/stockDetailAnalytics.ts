import { calcularPosicionEnRango } from "@/lib/iol/equityAnalytics";

/**
 * Módulo puro de normalización/derivación para la ficha individual de
 * acciones (`/acciones-argentinas/[simbolo]`): sin `fetch`, sin estado —
 * cada función toma datos ya resueltos (de Yahoo Finance u otra fuente ya
 * pedida) y devuelve un resultado determinístico, saneado y con unidades
 * explícitas. El resto de indicadores técnicos (RSI/EMA/ATR/RVOL/drawdown)
 * ya vive en `lib/iol/equityAnalytics.ts` — acá solo lo que es específico de
 * fundamentales/valuación de esta ficha.
 */

const RECOMENDACIONES: Record<string, string> = {
  strong_buy: "Compra fuerte",
  buy: "Compra",
  hold: "Mantener",
  sell: "Venta",
  strong_sell: "Venta fuerte",
  underperform: "Por debajo del mercado",
  outperform: "Por encima del mercado",
  none: "Sin recomendación",
};

/** `recommendationKey` de Yahoo (`strong_buy`, `hold`, ...) a español legible. `"-"` si no hay dato o no está en la tabla. */
export function formatearRecomendacion(key: string | null | undefined): string {
  if (!key) return "-";
  return RECOMENDACIONES[key.toLowerCase()] ?? key;
}

/** Prioriza el campo que ya trae Yahoo (`enterpriseToEbitda`); si falta, lo deriva de EV y EBITDA sueltos. `null` si no hay ninguno de los dos caminos. */
export function calcularEvEbitda(
  enterpriseToEbitda: number | null | undefined,
  enterpriseValue: number | null | undefined,
  ebitda: number | null | undefined,
): number | null {
  if (enterpriseToEbitda != null) return enterpriseToEbitda;
  if (enterpriseValue == null || !ebitda) return null;
  return enterpriseValue / ebitda;
}

/** `totalDebt - totalCash`. `null` si falta alguno de los dos. */
export function calcularDeudaNeta(totalDebt: number | null | undefined, totalCash: number | null | undefined): number | null {
  if (totalDebt == null || totalCash == null) return null;
  return totalDebt - totalCash;
}

/** `null` si falta la deuda neta o el EBITDA es 0/negativo (el ratio no informa nada útil ahí). */
export function calcularDeudaNetaEbitda(deudaNeta: number | null, ebitda: number | null | undefined): number | null {
  if (deudaNeta == null || !ebitda || ebitda <= 0) return null;
  return deudaNeta / ebitda;
}

export interface Rango52Semanas {
  minimo: number;
  maximo: number;
  /** De dónde salió el rango: directo de Yahoo, o calculado desde el histórico (fallback) cuando Yahoo no lo trae. */
  fuente: "yahoo" | "historico";
  /** 0 (en el mínimo) a 100 (en el máximo). `null` si falta el precio actual. */
  posicionPct: number | null;
  /** Caída %, negativa o 0, del precio actual respecto al máximo del rango. `null` si falta el precio actual. */
  drawdownPct: number | null;
}

/**
 * Yahoo a veces no trae `fiftyTwoWeekLow`/`fiftyTwoWeekHigh` para tickers
 * poco operados del Panel General (llegan como `undefined`, se mostraban
 * como "-" sin más). Acá, si falta cualquiera de los dos, se cae al mínimo y
 * máximo de los últimos 252 cierres del histórico (que para eso se pide con
 * ~13 meses de profundidad) en vez de mostrar el dato roto.
 */
export function calcularRango52Semanas(
  fiftyTwoWeekLow: number | null | undefined,
  fiftyTwoWeekHigh: number | null | undefined,
  cierresHistoricos: number[],
  precioActual: number | null,
): Rango52Semanas | null {
  let minimo = fiftyTwoWeekLow && fiftyTwoWeekLow > 0 ? fiftyTwoWeekLow : null;
  let maximo = fiftyTwoWeekHigh && fiftyTwoWeekHigh > 0 ? fiftyTwoWeekHigh : null;
  let fuente: "yahoo" | "historico" = "yahoo";

  if (minimo == null || maximo == null) {
    const ventana = cierresHistoricos.slice(-252);
    if (ventana.length === 0) return null;
    minimo = Math.min(...ventana);
    maximo = Math.max(...ventana);
    fuente = "historico";
  }

  const posicionPct = precioActual != null ? calcularPosicionEnRango(precioActual, minimo, maximo) : null;
  const drawdownPct = precioActual != null && maximo > 0 ? ((precioActual - maximo) / maximo) * 100 : null;

  return { minimo, maximo, fuente, posicionPct: posicionPct != null ? posicionPct * 100 : null, drawdownPct };
}

/** Potencial %, positivo o negativo, del precio objetivo promedio de analistas vs. el último precio. `null` si falta alguno. */
export function calcularUpside(precioActual: number | null | undefined, precioObjetivoPromedio: number | null | undefined): number | null {
  if (!precioActual || precioObjetivoPromedio == null) return null;
  return ((precioObjetivoPromedio - precioActual) / precioActual) * 100;
}

/**
 * CCL implícito de un papel con ADR: cuántos pesos locales equivalen a 1
 * dólar, según lo que realmente paga el mercado por ese papel en las dos
 * plazas — en vez del CCL "oficial" (el de bonos). `accionesPorAdr` viene de
 * `lib/yahoofinance/adrs.ts`. `null` si no hay ADR o falta algún precio.
 */
export function calcularCclImplicito(precioLocalArs: number | null, precioAdrUsd: number | null, accionesPorAdr: number | null): number | null {
  if (!precioLocalArs || !precioAdrUsd || !accionesPorAdr) return null;
  return (precioLocalArs * accionesPorAdr) / precioAdrUsd;
}

/** Spread %, positivo si el CCL implícito del papel está más caro que el de referencia (demanda de cobertura vía ese papel puntual). `null` si falta algún dato o el de referencia es 0. */
export function calcularSpreadVsCclReferencia(cclImplicito: number | null, cclReferencia: number | null): number | null {
  if (cclImplicito == null || !cclReferencia) return null;
  return ((cclImplicito - cclReferencia) / cclReferencia) * 100;
}

export interface EstadoDividendo {
  vigente: boolean;
  etiqueta: string;
}

/**
 * Yahoo siempre trae una "próxima fecha ex-dividendo", pero para varias
 * acciones del Panel General esa fecha quedó congelada años atrás (la
 * empresa dejó de repartir, o Yahoo no la actualizó) — mostrarla tal cual
 * como "próxima" es engañoso. Si la fecha ya pasó hace más de 400 días (una
 * rueda de dividendo anual con margen), se muestra como histórico en vez de
 * como una fecha futura.
 */
export function estadoDividendo(exDividendDate: Date | string | null | undefined, ahora: Date = new Date()): EstadoDividendo | null {
  if (!exDividendDate) return null;
  const fecha = new Date(exDividendDate);
  if (Number.isNaN(fecha.getTime())) return null;

  const diasDesde = (ahora.getTime() - fecha.getTime()) / (1000 * 60 * 60 * 24);
  const anio = fecha.getFullYear();

  if (diasDesde > 400) {
    return { vigente: false, etiqueta: `Sin dividendo reciente (último: ${anio})` };
  }
  if (diasDesde > 0) {
    return { vigente: true, etiqueta: `Último ex-dividendo: ${fecha.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" })}` };
  }
  return { vigente: true, etiqueta: `Próxima fecha ex-dividendo: ${fecha.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" })}` };
}
