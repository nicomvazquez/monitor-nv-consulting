import { formatPrice } from "@/lib/format";
import { aUsdCcl } from "./equityAnalytics";

/** Moneda global del screener de `/acciones-argentinas` — afecta cómo se muestran precios, no los datos subyacentes (que IOL siempre da en pesos). */
export type Moneda = "ARS" | "USD_CCL";

/**
 * Formatea un valor en pesos según la moneda global elegida: tal cual en
 * ARS, o convertido a dólares CCL con el prefijo "US$" (mismo criterio que
 * ya usa `getIndicesAmericanos` para expresar el Merval en dólares). Si
 * falta el dato, o se pide USD CCL sin tener cotización de CCL disponible,
 * devuelve "-" en vez de `NaN`/`undefined`.
 */
export function formatMontoSegunMoneda(valorArs: number | null | undefined, moneda: Moneda, cclVenta: number | null): string {
  if (valorArs == null) return "-";
  if (moneda === "ARS") return formatPrice(valorArs);
  const enUsd = aUsdCcl(valorArs, cclVenta);
  return enUsd != null ? `US$ ${formatPrice(enUsd)}` : "-";
}

/**
 * Igual que `formatMontoSegunMoneda`, pero para un valor que ya es
 * nativamente en dólares (ej. el índice S&P 500 de `/acciones-internacionales`
 * — a diferencia del Merval, que es un índice en pesos) — la conversión va
 * al revés: multiplica por el CCL para expresarlo en ARS, en vez de dividir.
 */
export function formatMontoSegunMonedaDesdeUsd(valorUsd: number | null | undefined, moneda: Moneda, cclVenta: number | null): string {
  if (valorUsd == null) return "-";
  if (moneda === "USD_CCL") return `US$ ${formatPrice(valorUsd)}`;
  if (cclVenta == null) return "-";
  return formatPrice(valorUsd * cclVenta);
}
