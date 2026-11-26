import { pdfToPng } from "pdf-to-png-converter";
import { obtenerReportePrivadoDiario } from "./reportePrivado";

const ESCALA = 2;

export interface ReportePngPrivado {
  png: Buffer;
  fechaCierre: Date;
}

/** Mismo criterio que `reportePng.ts`: rasteriza el PDF ya cacheado, una sola página. */
export async function obtenerReportePngPrivado(): Promise<ReportePngPrivado | null> {
  const reporte = await obtenerReportePrivadoDiario();
  if (!reporte) return null;

  const [pagina] = await pdfToPng(reporte.pdf, { viewportScale: ESCALA });
  if (!pagina?.content) throw new Error("pdf-to-png-converter no devolvió ninguna página");
  return { png: pagina.content, fechaCierre: reporte.fechaCierre };
}
