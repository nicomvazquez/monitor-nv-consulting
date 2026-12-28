import type { NoticiaListado } from "@/components/noticias/ListadoNoticias";
import type { RiesgoPais } from "@/lib/argentinadatos/types";
import { getRiesgoPaisHistorico } from "@/lib/argentinadatos/riesgoPais";
import { datoFaltante, datoOk, type EstadoDato } from "@/lib/cripto/estado";
import { construirKpiDolarCriptoArs, type KpiDolarCriptoArs } from "@/lib/cripto/kpis";
import { getFearGreedResumen, getMercadoTop30, type FearGreedResumen } from "@/lib/coingecko/mercadoGlobal";
import { getDolarCriptoArs } from "@/lib/criptoya/ars";
import { getDolares } from "@/lib/dolarapi/dolares";
import type { Dolar } from "@/lib/dolarapi/types";
import {
  calcularBreadth,
  calcularProxyPanelLider,
  calcularTopMovers,
  type Breadth,
  type TopMovers,
} from "@/lib/iol/equityAnalytics";
import { getBonosSoberanosDolaresMep, getCedearsPrincipales, getPanelLider } from "@/lib/iol/cotizaciones";
import { isMercadoAbierto } from "@/lib/iol/market-hours";
import { getNoticiasSemana } from "@/lib/noticias/googleNews";
import type { FilaCotizacion } from "@/lib/types";
import { calcularSentimientoDia, type SentimientoDia } from "./sentimiento";

function logError(fuente: string, cause: unknown) {
  console.error(`[resumen-dia:${fuente}]`, cause);
}

async function fetchSeguro<T>(fuente: string, fetcher: () => Promise<T>): Promise<T | null> {
  try {
    return await fetcher();
  } catch (cause) {
    logError(fuente, cause);
    return null;
  }
}

export interface PanelResumen {
  proxyPonderado: number | null;
  breadth: Breadth;
  topMovers: TopMovers<FilaCotizacion>;
}

function construirPanelResumen(panel: FilaCotizacion[]): PanelResumen {
  return {
    proxyPonderado: calcularProxyPanelLider(panel).variacionPonderada,
    breadth: calcularBreadth(panel),
    topMovers: calcularTopMovers(panel, 3),
  };
}

export interface DolaresResumen {
  oficial: Dolar;
  blue: Dolar;
  mep: Dolar;
  ccl: Dolar;
  brechaBlueOficialPct: number;
}

function construirDolaresResumen(dolares: Dolar[]): DolaresResumen | null {
  const oficial = dolares.find((d) => d.casa === "oficial");
  const blue = dolares.find((d) => d.casa === "blue");
  const mep = dolares.find((d) => d.casa === "bolsa");
  const ccl = dolares.find((d) => d.casa === "contadoconliqui");
  if (!oficial || !blue || !mep || !ccl) return null;
  return { oficial, blue, mep, ccl, brechaBlueOficialPct: (blue.venta / oficial.venta - 1) * 100 };
}

export interface RiesgoPaisResumen {
  valor: number;
  fecha: string;
  /** `null` si no hay un dato anterior con el que comparar. */
  deltaPct: number | null;
}

function construirRiesgoPaisResumen(serie: RiesgoPais[]): RiesgoPaisResumen | null {
  if (serie.length === 0) return null;
  const ultimo = serie[serie.length - 1];
  const anterior = serie.length >= 2 ? serie[serie.length - 2] : null;
  const deltaPct = anterior && anterior.valor > 0 ? ((ultimo.valor - anterior.valor) / anterior.valor) * 100 : null;
  return { valor: ultimo.valor, fecha: ultimo.fecha, deltaPct };
}

export interface CriptoResumen {
  btcVariacion24hPct: number | null;
  fearGreed: FearGreedResumen | null;
  dolarCripto: EstadoDato<KpiDolarCriptoArs>;
}

const MAX_NOTICIAS = 8;

export interface DatosResumenDia {
  /** Hora de Buenos Aires al momento del pedido, ya formateada ("14:32"). */
  horaConsulta: string;
  mercadoAbierto: boolean;
  dolares: EstadoDato<DolaresResumen>;
  merval: EstadoDato<PanelResumen>;
  cedears: EstadoDato<PanelResumen>;
  bonos: EstadoDato<PanelResumen>;
  riesgoPais: EstadoDato<RiesgoPaisResumen>;
  cripto: CriptoResumen;
  noticias: NoticiaListado[];
  sentimiento: SentimientoDia | null;
}

const formateadorHoraBsAs = new Intl.DateTimeFormat("es-AR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
});

export async function getDatosResumenDia(): Promise<DatosResumenDia> {
  const [dolares, mercadoAbierto, panelLider, cedears, bonos, riesgoPaisSerie, mercadoTop30, fearGreed, dolarCriptoArs, noticiasRaw] =
    await Promise.all([
      fetchSeguro("dolares", getDolares),
      isMercadoAbierto(),
      fetchSeguro("panel-lider", getPanelLider),
      fetchSeguro("cedears", getCedearsPrincipales),
      fetchSeguro("bonos-mep", getBonosSoberanosDolaresMep),
      fetchSeguro("riesgo-pais", () => getRiesgoPaisHistorico(2)),
      fetchSeguro("mercado-top30", getMercadoTop30),
      getFearGreedResumen(),
      getDolarCriptoArs(),
      fetchSeguro("noticias", getNoticiasSemana),
    ]);

  const dolaresResumen = dolares ? construirDolaresResumen(dolares) : null;
  const dolaresEstado: EstadoDato<DolaresResumen> = dolaresResumen
    ? datoOk(dolaresResumen)
    : datoFaltante("No se pudo obtener la cotización de dólares (dolarapi.com).");

  const mervalEstado: EstadoDato<PanelResumen> = panelLider
    ? datoOk(construirPanelResumen(panelLider))
    : datoFaltante("No se pudo obtener el Panel Líder (IOL).");
  const cedearsEstado: EstadoDato<PanelResumen> = cedears
    ? datoOk(construirPanelResumen(cedears))
    : datoFaltante("No se pudieron obtener los CEDEARs (IOL).");
  const bonosEstado: EstadoDato<PanelResumen> = bonos
    ? datoOk(construirPanelResumen(bonos))
    : datoFaltante("No se pudieron obtener los bonos soberanos en dólares (IOL).");

  const riesgoPaisResumen = riesgoPaisSerie ? construirRiesgoPaisResumen(riesgoPaisSerie) : null;
  const riesgoPaisEstado: EstadoDato<RiesgoPaisResumen> = riesgoPaisResumen
    ? datoOk(riesgoPaisResumen)
    : datoFaltante("No se pudo obtener el riesgo país (ArgentinaDatos).");

  const mep = dolares?.find((d) => d.casa === "bolsa")?.venta ?? null;
  const ccl = dolares?.find((d) => d.casa === "contadoconliqui")?.venta ?? null;
  const btc = mercadoTop30?.find((m) => m.id === "bitcoin") ?? null;
  const cripto: CriptoResumen = {
    btcVariacion24hPct: btc?.price_change_percentage_24h ?? null,
    fearGreed,
    dolarCripto: construirKpiDolarCriptoArs(dolarCriptoArs, mep, ccl),
  };

  const noticias = (noticiasRaw ?? [])
    .slice()
    .sort((a, b) => b.cobertura - a.cobertura || b.fecha.getTime() - a.fecha.getTime())
    .slice(0, MAX_NOTICIAS)
    .map<NoticiaListado>((n) => ({ titulo: n.titulo, medio: n.medio, url: n.url, fecha: n.fecha.toISOString(), cobertura: n.cobertura }));

  const sentimiento = calcularSentimientoDia({
    proxyMerval: mervalEstado.estado === "ok" ? mervalEstado.valor.proxyPonderado : null,
    proxyCedears: cedearsEstado.estado === "ok" ? cedearsEstado.valor.proxyPonderado : null,
    variacionBtc: cripto.btcVariacion24hPct,
    deltaRiesgoPais: riesgoPaisEstado.estado === "ok" ? riesgoPaisEstado.valor.deltaPct : null,
  });

  return {
    horaConsulta: formateadorHoraBsAs.format(new Date()),
    mercadoAbierto,
    dolares: dolaresEstado,
    merval: mervalEstado,
    cedears: cedearsEstado,
    bonos: bonosEstado,
    riesgoPais: riesgoPaisEstado,
    cripto,
    noticias,
    sentimiento,
  };
}
