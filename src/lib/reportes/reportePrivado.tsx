import type { Titular } from "./noticias";
import { renderToBuffer } from "@react-pdf/renderer";
import { ReportePrivadoDocument } from "@/components/reportes/ReportePrivadoDocument";
import type { DatosReporte } from "./datosReporte";
import { getRiesgoPaisHistorico } from "@/lib/argentinadatos/riesgoPais";
import type { RiesgoPais } from "@/lib/argentinadatos/types";
import { getFechaUltimoCierre } from "@/lib/iol/market-hours";
import { guardarReportePrivado, leerReportePrivado } from "./almacenamiento";
import { getDatosReporte } from "./datosReporte";
import { agruparPorHecho, ES_CRIPTO, getTitulares } from "./noticias";
import { temasDinamicos } from "./resumenIA";

interface ContextoRiesgoPais {
  deltaPuntos: number;
  etiqueta: "Compresión" | "Ampliación" | "Estable";
}

/**
 * Variación en puntos básicos vs. la rueda anterior (no en %, a diferencia
 * del `deltaPct` que calcula `resumenDia/datos.ts` para el mismo dato — acá
 * interesa el delta en pb, que es como se habla de riesgo país en la mesa).
 * Reutiliza `getRiesgoPaisHistorico` (misma fuente que ya usa esa pantalla),
 * pedida acá aparte porque `datosReporte.ts` (compartido con el reporte
 * público, que no necesita esto) solo trae el último valor, sin serie.
 */
function construirContextoRiesgoPais(serie: RiesgoPais[] | null): ContextoRiesgoPais | null {
  if (!serie || serie.length < 2) return null;
  const ultimo = serie[serie.length - 1];
  const anterior = serie[serie.length - 2];
  const deltaPuntos = Math.round(ultimo.valor - anterior.valor);
  const etiqueta = deltaPuntos < 0 ? "Compresión" : deltaPuntos > 0 ? "Ampliación" : "Estable";
  return { deltaPuntos, etiqueta };
}

export interface ReportePrivado {
  pdf: Buffer;
  fechaCierre: Date;
}

/**
 * "Noticias más relevantes" muestra siempre las 3 noticias más cubiertas del
 * día (sin cripto, ver filtro en `generar`) — 3 es el objetivo, no un tope
 * adaptativo: el resto de la lista (2, 1, 0) es solo una red de seguridad
 * por si un día puntual esas 3 no entraran en una sola página (titulares
 * larguísimos), midiendo el PDF real en vez de estimarlo.
 */
const TOPES_NOTICIAS = [3, 2, 1, 0] as const;

/**
 * Cuenta páginas leyendo el PDF como texto: pdfkit (lo que usa
 * `@react-pdf/renderer` por debajo) escribe el árbol de páginas sin
 * comprimir, con un único `/Count N` en el nodo raíz — más liviano que
 * sumar una librería nueva solo para esto. Si la estructura no es la
 * esperada (debería ser rarísimo), devuelve `null` en vez de arriesgar un
 * número inventado, y el llamador lo trata como "no se sabe, seguí probando".
 */
function contarPaginasPdf(pdf: Buffer): number | null {
  const texto = pdf.toString("latin1");
  const coincidencias = [...texto.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)/g)];
  if (coincidencias.length !== 1) return null;
  return Number(coincidencias[0][1]);
}

/**
 * Genera el PDF probando `TOPES_NOTICIAS` de mayor a menor hasta que el
 * resultado mida una sola página de verdad (no una estimación) — si ningún
 * tope alcanza (no debería pasar nunca: hasta 0 noticias el resto del
 * reporte por sí solo entra siempre), el último recurso es publicar sin
 * "Noticias más relevantes".
 */
async function renderizarConUnaSolaPagina(datos: DatosReporte, titulares: Titular[], riesgoPaisContexto: ContextoRiesgoPais | null): Promise<Buffer> {
  let ultimoIntento: Buffer | null = null;
  for (const tope of TOPES_NOTICIAS) {
    const recortadas = titulares.slice(0, tope);
    const pdf = await renderToBuffer(<ReportePrivadoDocument datos={datos} noticias={recortadas} riesgoPaisContexto={riesgoPaisContexto} />);
    ultimoIntento = pdf;
    if (contarPaginasPdf(pdf) === 1) return pdf;
  }

  console.error("[reporte-privado] ninguna cantidad de noticias entró en una página; se publica sin \"Noticias más relevantes\"");
  return ultimoIntento ?? renderToBuffer(<ReportePrivadoDocument datos={datos} noticias={[]} riesgoPaisContexto={riesgoPaisContexto} />);
}

/**
 * Las 3 que entran acá tienen que ser 3 hechos distintos, no el mismo hecho
 * contado 3 veces con otras palabras (ej. "dólar sube" + "blue arranca en
 * $X" + "riesgo país sube" un mismo día de Nochebuena, los tres sobre el
 * mismo cierre) — elegir por `cobertura` individual (pairwise) no lo evita,
 * porque esos 3 titulares se matchean entre sí y "ganan" juntos. Se agrupa
 * por hecho real primero (`agruparPorHecho`, misma partición que usa
 * `/noticias`), se ordenan los grupos por cantidad de medios (el hecho más
 * cubierto primero) y se toma un representante de cada uno de los primeros
 * `cantidad`. El `cobertura` del representante se pisa con el tamaño del
 * grupo (fuente de verdad real, no el pairwise — ver el comentario de
 * `agruparPorHecho`), para que "cubierta por N medios" en el PDF sea exacto.
 */
function seleccionarHechosDestacados(titulares: Titular[], cantidad: number): Titular[] {
  return agruparPorHecho(titulares)
    .sort((a, b) => b.length - a.length)
    .slice(0, cantidad)
    .map((grupo) => ({ ...grupo[0], cobertura: grupo.length }));
}

/**
 * Mismos datos que el reporte público (`getDatosReporte`) — lo único propio
 * acá son las noticias: a diferencia del reporte público, la nota interna no
 * le pide a Gemini un resumen, muestra los titulares del día en bruto (ver
 * `ReportePrivadoDocument`), así que alcanza con `getTitulares` directo.
 * Se descartan las de cripto antes de elegir los 3 hechos: ya tiene su
 * propio lugar en el sitio y no es el foco de esta nota (ver `ES_CRIPTO`).
 */
async function generar(): Promise<ReportePrivado> {
  const datos = await getDatosReporte();
  const [titularesRaw, riesgoPaisSerie] = await Promise.all([
    getTitulares(datos.fechaCierre, temasDinamicos(datos)),
    getRiesgoPaisHistorico(2).catch((cause) => {
      console.error("[reporte-privado:riesgo-pais-historico]", cause);
      return null;
    }),
  ]);
  const titulares = titularesRaw.filter((t) => !ES_CRIPTO.test(t.titulo));
  const destacadas = seleccionarHechosDestacados(titulares, 3);
  const riesgoPaisContexto = construirContextoRiesgoPais(riesgoPaisSerie);
  const pdf = await renderizarConUnaSolaPagina(datos, destacadas, riesgoPaisContexto);
  return { pdf, fechaCierre: datos.fechaCierre };
}

/** Misma razón que `generacionEnCurso` de `reporteDiario.tsx`; no comparte el lock con el reporte público: son documentos distintos. */
let generacionEnCurso: { fecha: string; promesa: Promise<ReportePrivado> } | null = null;

/**
 * Mismo criterio que `obtenerReporteDiario` (ver ese comentario): sin
 * `regenerar`, nunca genera nada — solo sirve lo que el cron ya dejó
 * guardado después del cierre, o `null` si todavía no hay nada para hoy.
 */
export async function obtenerReportePrivadoDiario({ regenerar = false } = {}): Promise<ReportePrivado | null> {
  const fechaCierre = await getFechaUltimoCierre();
  const clave = fechaCierre.toISOString().slice(0, 10);

  if (!regenerar) {
    const guardado = await leerReportePrivado(fechaCierre).catch((cause) => {
      console.error("[reporte-privado:leer]", cause);
      return null;
    });
    return guardado ? { pdf: guardado, fechaCierre } : null;
  }

  if (generacionEnCurso?.fecha === clave) return generacionEnCurso.promesa;

  const promesa = (async () => {
    const reporte = await generar();
    await guardarReportePrivado(reporte.fechaCierre, reporte.pdf).catch((cause) => {
      console.error("[reporte-privado:guardar]", cause);
    });
    return reporte;
  })();

  generacionEnCurso = { fecha: clave, promesa };
  try {
    return await promesa;
  } finally {
    if (generacionEnCurso?.promesa === promesa) generacionEnCurso = null;
  }
}
