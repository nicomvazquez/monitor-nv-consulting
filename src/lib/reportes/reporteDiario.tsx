import { renderToBuffer } from "@react-pdf/renderer";
import { ReporteCierreDocument } from "@/components/reportes/ReporteCierreDocument";
import { getFechaUltimoCierre } from "@/lib/iol/market-hours";
import { guardarReporte, leerReporte } from "./almacenamiento";
import { getDatosReporte } from "./datosReporte";
import { getResumenIA } from "./resumenIA";

export interface ReporteDiario {
  pdf: Buffer;
  fechaCierre: Date;
}

async function generar(): Promise<ReporteDiario> {
  const datos = await getDatosReporte();
  const resumen = await getResumenIA(datos);
  const pdf = await renderToBuffer(<ReporteCierreDocument datos={datos} resumen={resumen} />);
  return { pdf, fechaCierre: datos.fechaCierre };
}

/**
 * Generación en curso (si hay una) — solo relevante para `regenerar: true`
 * (el cron): dos corridas casi al mismo tiempo no disparan cada una su
 * propia generación, y como el resumen lo redacta un modelo, nunca da el
 * mismo texto dos veces.
 */
let generacionEnCurso: { fecha: string; promesa: Promise<ReporteDiario> } | null = null;

/**
 * El reporte del último cierre, uno por día. A propósito **no** genera nada
 * al pedirlo (`regenerar: false`, el caso de `/api/reporte-cierre`): si
 * todavía no hay uno guardado para hoy, devuelve `null` en vez de armarlo en
 * el momento — eso es lo que hace el cron (`regenerar: true`, ver
 * `app/api/cron/reporte-cierre/route.ts`), que corre una sola vez por día
 * justo después del cierre, cuando los datos (precio y variación) todavía
 * son consistentes entre sí. Generarlo bajo demanda con el mercado abierto
 * mezclaría el cierre de ayer con la variación en vivo de hoy — ver el
 * comentario de `aFila` en `lib/iol/cotizaciones.ts`.
 */
export async function obtenerReporteDiario({ regenerar = false } = {}): Promise<ReporteDiario | null> {
  const fechaCierre = await getFechaUltimoCierre();
  const clave = fechaCierre.toISOString().slice(0, 10);

  if (!regenerar) {
    const guardado = await leerReporte(fechaCierre).catch((cause) => {
      console.error("[reporte-cierre:leer]", cause);
      return null;
    });
    return guardado ? { pdf: guardado, fechaCierre } : null;
  }

  if (generacionEnCurso?.fecha === clave) return generacionEnCurso.promesa;

  const promesa = (async () => {
    const reporte = await generar();
    await guardarReporte(reporte.fechaCierre, reporte.pdf).catch((cause) => {
      console.error("[reporte-cierre:guardar]", cause);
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
