import type { Titular } from "./noticias";
import { renderToBuffer } from "@react-pdf/renderer";
import { ReportePrivadoDocument } from "@/components/reportes/ReportePrivadoDocument";
import type { DatosReporte } from "./datosReporte";
import { getFechaUltimoCierre } from "@/lib/iol/market-hours";
import { guardarReportePrivado, leerReportePrivado } from "./almacenamiento";
import { getDatosReporte } from "./datosReporte";
import { getTitulares } from "./noticias";
import { temasDinamicos } from "./resumenIA";

export interface ReportePrivado {
  pdf: Buffer;
  fechaCierre: Date;
}

/**
 * Cantidad de noticias que se le va probando a "Noticias más relevantes"
 * hasta que el PDF entre en una sola página — de mayor a menor, porque
 * `getTitulares` ya las devuelve ordenadas por relevancia (más cobertura de
 * prensa primero): si hay que recortar, se pierden las menos relevantes, no
 * las primeras. No son números calculados a mano (eso falló antes con el
 * resumen de IA): acá lo único que importa es que midamos el resultado real
 * contra cada intento, no que el primer tope ya sea el correcto.
 */
const TOPES_NOTICIAS = [12, 10, 8, 6, 4, 2, 0] as const;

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
async function renderizarConUnaSolaPagina(datos: DatosReporte, titulares: Titular[]): Promise<Buffer> {
  let ultimoIntento: Buffer | null = null;
  for (const tope of TOPES_NOTICIAS) {
    const recortadas = titulares.slice(0, tope);
    const pdf = await renderToBuffer(<ReportePrivadoDocument datos={datos} noticias={recortadas} />);
    ultimoIntento = pdf;
    if (contarPaginasPdf(pdf) === 1) return pdf;
  }

  console.error("[reporte-privado] ninguna cantidad de noticias entró en una página; se publica sin \"Noticias más relevantes\"");
  return ultimoIntento ?? renderToBuffer(<ReportePrivadoDocument datos={datos} noticias={[]} />);
}

/**
 * Mismos datos que el reporte público (`getDatosReporte`) — lo único propio
 * acá son las noticias: a diferencia del reporte público, la nota interna no
 * le pide a Gemini un resumen, muestra los titulares del día en bruto (ver
 * `ReportePrivadoDocument`), así que alcanza con `getTitulares` directo.
 */
async function generar(): Promise<ReportePrivado> {
  const datos = await getDatosReporte();
  const titulares = await getTitulares(datos.fechaCierre, temasDinamicos(datos));
  const pdf = await renderizarConUnaSolaPagina(datos, titulares);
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
