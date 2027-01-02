import { CRIPTOYA_BASE_URL, REVALIDATE_SECONDS_CRIPTOYA } from "./config";
import type { CriptoYaBono, CriptoYaDolarPunta, CriptoYaRespuestaDolar } from "./types";

export interface PuntaDolarCriptoYa {
  compra: number;
  venta: number;
  fechaActualizacion: string;
}

/** Un solo precio, sin lado compra/venta propio — ver comentario de `mayoristaPrecio` en `DolaresCriptoYa`. */
export interface PrecioUnicoCriptoYa {
  precio: number;
  fechaActualizacion: string;
}

export interface DolaresCriptoYa {
  oficial: PuntaDolarCriptoYa | null;
  blue: PuntaDolarCriptoYa | null;
  tarjeta: PuntaDolarCriptoYa | null;
  cripto: PuntaDolarCriptoYa | null;
  /**
   * Mayorista, MEP y CCL no traen ask/bid acá, solo un precio — y a diferencia de
   * tarjeta no hay otra punta propia de CriptoYa de la que derivar un lado compra.
   * Se exponen crudos para que `lib/dolares.ts`, que sí tiene a mano el spread
   * compra/venta vigente de dolarapi.com, arme el par completo — acá no se inventa
   * un spread sin ninguna referencia real.
   */
  mayoristaPrecio: PrecioUnicoCriptoYa | null;
  /** MEP vía AL30 24hs: el bono de referencia que ya usa este dashboard en `/bonos`. */
  mepPrecio: PrecioUnicoCriptoYa | null;
  /** CCL vía AL30 24hs, misma referencia que MEP. */
  cclPrecio: PrecioUnicoCriptoYa | null;
}

const SIN_DATOS: DolaresCriptoYa = {
  oficial: null,
  blue: null,
  tarjeta: null,
  cripto: null,
  mayoristaPrecio: null,
  mepPrecio: null,
  cclPrecio: null,
};

function puntaDeAskBid(punta: CriptoYaDolarPunta | undefined): PuntaDolarCriptoYa | null {
  if (!punta || !punta.ask || !punta.bid || punta.ask <= 0 || punta.bid <= 0) return null;
  return { compra: punta.bid, venta: punta.ask, fechaActualizacion: new Date(punta.timestamp * 1000).toISOString() };
}

function precioUnico(punta: { price?: number; timestamp?: number } | undefined): PrecioUnicoCriptoYa | null {
  if (!punta?.price || punta.price <= 0 || !punta.timestamp) return null;
  return { precio: punta.price, fechaActualizacion: new Date(punta.timestamp * 1000).toISOString() };
}

function precioBonoAl30(bono: CriptoYaBono | undefined): PrecioUnicoCriptoYa | null {
  return precioUnico(bono?.["24hs"]);
}

/**
 * CriptoYa también expone dólar oficial/blue/mayorista/tarjeta (no solo cripto, a
 * pesar del nombre del módulo) — reemplaza a dolarapi.com como fuente primaria para
 * todas las casas de `Dolar`. Ver `lib/dolares.ts` para qué hace cada valor con
 * esto. MEP y CCL no vienen acá como una única cifra ya combinada (como la de
 * dolarapi.com): vienen desglosados por bono (AL30/GD30/letras/BPO27) y por plazo
 * (24hs/CI) — se usa AL30 24hs, el bono de referencia que ya usa este dashboard en
 * `/bonos`, aun sabiendo que puede no coincidir centavo a centavo con lo que daba
 * antes dolarapi.com.
 */
export async function getDolaresCriptoYa(): Promise<DolaresCriptoYa> {
  try {
    const response = await fetch(`${CRIPTOYA_BASE_URL}/dolar`, { next: { revalidate: REVALIDATE_SECONDS_CRIPTOYA } });
    if (!response.ok) {
      console.error(`[criptoya] /dolar → ${response.status} ${response.statusText}`);
      return SIN_DATOS;
    }

    const datos = (await response.json()) as CriptoYaRespuestaDolar;
    const oficial = puntaDeAskBid(datos.oficial);
    const blue = puntaDeAskBid(datos.blue);
    // "Cripto" en dolarapi.com es una única referencia; acá se toma USDT (no USDC
    // ni el "ccb" propio de CriptoYa) porque es la misma moneda que ya usa este
    // proyecto como referencia de dólar cripto en `lib/criptoya/ars.ts`.
    const cripto = puntaDeAskBid(datos.cripto?.usdt);

    // Tarjeta no trae compra/venta propios acá, solo "price" (el lado venta): se
    // deriva aplicando a oficial el mismo multiplicador implícito en tarjeta/oficial
    // que ya calcula CriptoYa, en vez de hardcodear el % de impuestos (que cambia
    // por ley y quedaría viejo).
    const multiplicadorTarjeta =
      oficial && datos.tarjeta?.price && datos.oficial?.ask ? datos.tarjeta.price / datos.oficial.ask : null;
    const tarjeta =
      oficial && multiplicadorTarjeta
        ? { compra: oficial.compra * multiplicadorTarjeta, venta: oficial.venta * multiplicadorTarjeta, fechaActualizacion: oficial.fechaActualizacion }
        : null;

    const mayoristaPrecio = precioUnico(datos.mayorista);
    const mepPrecio = precioBonoAl30(datos.mep?.al30);
    const cclPrecio = precioBonoAl30(datos.ccl?.al30);

    return { oficial, blue, tarjeta, cripto, mayoristaPrecio, mepPrecio, cclPrecio };
  } catch (cause) {
    console.error("[criptoya] /dolar", cause);
    return SIN_DATOS;
  }
}
