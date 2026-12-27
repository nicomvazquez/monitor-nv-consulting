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
