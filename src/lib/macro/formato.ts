import type { BcraVariable } from "@/lib/bcra/types";
import { formatPrice, formatTasa } from "@/lib/format";

/**
 * `unidadExpresion`/`moneda` vienen de la API en vivo (BCRA) o se completan
 * a mano para las series sintéticas (ArgentinaDatos/datos.gob.ar/INDEC) — se
 * lee de ahí en vez de duplicar la unidad en `seriesConfig` para no arriesgar
 * que ese registro quede desactualizado respecto al dato real.
 */
export function formatearValorSerie(variable: BcraVariable): string {
  const unidad = variable.unidadExpresion.toLowerCase();
  if (unidad.includes("porcentaje")) return formatTasa(variable.ultValorInformado);
  if (unidad.includes("índice")) return formatPrice(variable.ultValorInformado);
  if (unidad.includes("dólar") || (unidad.includes("pesos") && !unidad.includes("millones"))) {
    return `$ ${formatPrice(variable.ultValorInformado)}`;
  }
  const prefijo = variable.moneda === "ME" ? "US$" : "$";
  return `${prefijo} ${formatPrice(variable.ultValorInformado)} M`;
}

/**
 * `fecha` es solo calendario ("YYYY-MM-DD", sin hora): reformatear como texto
 * evita el corrimiento de un día que da pasar por `Date` + timezone (`new
 * Date("2027-04-01")` es medianoche UTC, que en Argentina, UTC-3, ya es el
 * 31/3 — con `Intl.DateTimeFormat` eso se mostraba mal).
 */
export function formatFechaDiaMes(fechaISO: string): string {
  const [, mes, dia] = fechaISO.split("-");
  return `${dia}/${mes}`;
}

/** "2026-11-30" -> "11/2026": para series mensuales (siempre día fijo); mostrar el día sugeriría una precisión que no tienen. */
export function formatFechaMensual(fechaISO: string): string {
  const [anio, mes] = fechaISO.split("-");
  return `${mes}/${anio}`;
}
