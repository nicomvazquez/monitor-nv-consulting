import { getAccionesArgentinas, getAccionesInternacionales } from "@/lib/iol/cotizaciones";
import { sectorDe as sectorDeByma } from "@/lib/iol/sectoresByma";
import { sectorDe as sectorDeCedear } from "@/lib/iol/sectoresCedears";
import type { AccionCompleta } from "@/lib/iol/types";
import { getFundamentals } from "@/lib/yahoofinance/fundamentals";

/** Tope de pares a comparar: ningún sector tiene tantas empresas reales como para que esto sea un recorte sensible, y acota el abanico de pedidos a Yahoo (uno por par, además del propio). */
const MAX_PARES = 8;

export interface PeerSectorial {
  simbolo: string;
  descripcion: string;
  /** Precio/variación en vivo del instrumento tal como se opera en BYMA — siempre en ARS (acción local o CEDEAR), venga del universo que venga. */
  precioArs: number;
  variacionPorcentual: number | null;
  /** Market cap y P/E vienen de Yahoo, en la moneda del balance de esa empresa (`monedaFundamentals` dice cuál) — para un CEDEAR es la empresa real en EE.UU. (USD), no el CEDEAR. */
  marketCap: number | null;
  trailingPE: number | null;
  recommendationKey: string | null;
}

export interface ComparadorSectorial {
  sector: string;
  /** Moneda en la que vienen `marketCap`/fundamentals de Yahoo para estos pares ("ARS" para acciones de BYMA, "USD" para las empresas detrás de los CEDEARs). */
  monedaFundamentals: "ARS" | "USD";
  pares: PeerSectorial[];
}

/**
 * Arma la lista de pares ya con fundamentals de Yahoo — compartido por
 * acciones argentinas y CEDEARs, que solo difieren en de dónde sale la
 * lista de candidatos y con qué sufijo de ticker se pide Yahoo (".BA" vs.
 * nada, porque el símbolo del CEDEAR coincide con el de la empresa real).
 * Si un par no tiene fundamentals en Yahoo, queda con esos campos en `null`
 * (N/D) en vez de excluirlo de la lista.
 */
async function construirComparador(sector: string, monedaFundamentals: "ARS" | "USD", candidatos: AccionCompleta[], sufijoYahoo: string): Promise<ComparadorSectorial> {
  const pares = candidatos.slice(0, MAX_PARES);
  const conFundamentals = await Promise.all(
    pares.map(async (accion) => {
      const fundamentals = await getFundamentals(accion.simbolo, sufijoYahoo);
      return {
        simbolo: accion.simbolo,
        descripcion: accion.descripcion,
        precioArs: accion.ultimoPrecio,
        variacionPorcentual: accion.variacionPorcentual,
        marketCap: fundamentals?.summaryDetail?.marketCap ?? null,
        trailingPE: fundamentals?.summaryDetail?.trailingPE ?? null,
        recommendationKey: fundamentals?.financialData?.recommendationKey ?? null,
      } satisfies PeerSectorial;
    }),
  );

  return { sector, monedaFundamentals, pares: conFundamentals };
}

/** Pares del mismo sector BYMA (vía `sectorDe` de `sectoresByma`), para `/acciones-argentinas/[simbolo]`. */
export async function getComparadorSectorialAccionArgentina(simbolo: string): Promise<ComparadorSectorial | null> {
  const simboloNormalizado = simbolo.toUpperCase();
  const sector = sectorDeByma(simboloNormalizado);
  if (sector === "Otros / Diversos") return null;

  const [lider, general] = await Promise.all([getAccionesArgentinas("lider"), getAccionesArgentinas("general")]);
  const candidatos = [...lider, ...general].filter((accion) => accion.simbolo !== simboloNormalizado && sectorDeByma(accion.simbolo) === sector);
  if (candidatos.length === 0) return null;

  return construirComparador(sector, "ARS", candidatos, ".BA");
}

/** Pares del mismo sector (vía `sectorDe` de `sectoresCedears`, clasificado por la empresa real detrás de cada CEDEAR), para `/acciones-internacionales/[simbolo]`. */
export async function getComparadorSectorialCedear(simbolo: string): Promise<ComparadorSectorial | null> {
  const simboloNormalizado = simbolo.toUpperCase();
  const sector = sectorDeCedear(simboloNormalizado);
  if (sector === "Otros / Diversos") return null;

  const { general } = await getAccionesInternacionales();
  const candidatos = general.filter((accion) => accion.simbolo !== simboloNormalizado && sectorDeCedear(accion.simbolo) === sector);
  if (candidatos.length === 0) return null;

  return construirComparador(sector, "USD", candidatos, "");
}
