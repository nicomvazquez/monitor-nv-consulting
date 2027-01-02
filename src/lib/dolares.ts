import { getDolaresCriptoYa, type DolaresCriptoYa, type PrecioUnicoCriptoYa, type PuntaDolarCriptoYa } from "@/lib/criptoya/dolar";
import { getDolares as getDolaresDolarApi } from "@/lib/dolarapi/dolares";
import type { Dolar } from "@/lib/dolarapi/types";

export type { Dolar };

/**
 * CriptoYa da un solo precio (sin lado compra propio) para mayorista/MEP/CCL — se
 * arma el par usando el spread compra/venta vigente en dolarapi.com (que no se
 * mueve tan seguido como la cotización en sí) aplicado sobre ese precio fresco, en
 * vez de inventar un spread sin ninguna referencia real.
 */
function conSpreadDeDolarapi(precioUnico: PrecioUnicoCriptoYa | null, dolar: Dolar): PuntaDolarCriptoYa | null {
  if (!precioUnico || !(dolar.compra > 0) || !(dolar.venta > 0)) return null;
  const spread = dolar.compra / dolar.venta;
  return { compra: precioUnico.precio * spread, venta: precioUnico.precio, fechaActualizacion: precioUnico.fechaActualizacion };
}

function reemplazoPara(dolar: Dolar, criptoYa: DolaresCriptoYa): PuntaDolarCriptoYa | null {
  if (dolar.casa === "oficial") return criptoYa.oficial;
  if (dolar.casa === "blue") return criptoYa.blue;
  if (dolar.casa === "tarjeta") return criptoYa.tarjeta;
  if (dolar.casa === "cripto") return criptoYa.cripto;
  if (dolar.casa === "mayorista") return conSpreadDeDolarapi(criptoYa.mayoristaPrecio, dolar);
  if (dolar.casa === "bolsa") return conSpreadDeDolarapi(criptoYa.mepPrecio, dolar);
  if (dolar.casa === "contadoconliqui") return conSpreadDeDolarapi(criptoYa.cclPrecio, dolar);
  return null;
}

/**
 * Punto de entrada único para la lista de dólares: la base siempre es
 * dolarapi.com, pero las 7 casas se reemplazan por CriptoYa cuando responde,
 * porque ese proveedor se actualiza antes (ver `lib/criptoya/dolar.ts` para el
 * detalle de MEP/CCL, que usan AL30 24hs en vez de la cifra ya combinada de
 * dolarapi.com). Si CriptoYa falla (alguna fila, o todas), esas filas de
 * dolarapi.com quedan como estaban — nunca se pierde el dato, en el peor caso
 * queda tan fresco como antes de este cambio.
 */
export async function getDolares(): Promise<Dolar[]> {
  const [dolares, criptoYa] = await Promise.all([getDolaresDolarApi(), getDolaresCriptoYa()]);

  return dolares.map((dolar) => {
    const reemplazo = reemplazoPara(dolar, criptoYa);
    return reemplazo ? { ...dolar, ...reemplazo } : dolar;
  });
}
