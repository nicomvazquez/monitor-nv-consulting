import { renderToBuffer } from "@react-pdf/renderer";
import { ReportePrivadoDocument } from "@/components/reportes/ReportePrivadoDocument";
import { getFechaUltimoCierre } from "@/lib/iol/market-hours";
import { guardarReportePrivado, leerReportePrivado } from "./almacenamiento";
import { getDatosReporte } from "./datosReporte";
import { getResumenIA } from "./resumenIA";

export interface ReportePrivado {
  pdf: Buffer;
  fechaCierre: Date;
}

/** Mismos datos que el reporte público (`getDatosReporte`) — lo único propio acá es el resumen, redactado con el prompt "interno" (ver `resumenIA.ts`). */
async function generar(): Promise<ReportePrivado> {
  const datos = await getDatosReporte();
  const resumen = await getResumenIA(datos, "interno");
  const pdf = await renderToBuffer(<ReportePrivadoDocument datos={datos} resumen={resumen} />);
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
