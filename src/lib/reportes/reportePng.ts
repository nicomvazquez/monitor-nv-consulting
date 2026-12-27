import { pdfToPng } from "pdf-to-png-converter";
import { obtenerReporteDiario } from "./reporteDiario";

/**
 * 1x alcanza: a diferencia de cuando la página era A4 (595x842pt, muy chica
 * para texto nítido), `ReporteCierreDocument` ya define la página al tamaño
 * final en píxeles (historia de Instagram, 1080x1920 — ver
 * `tamanioHistoria.ts`), así que a escala 1 el PNG sale exactamente a ese
 * tamaño sin necesidad de agrandarlo.
 */
const ESCALA = 1;

export interface ReportePng {
  png: Buffer;
  fechaCierre: Date;
}

/**
 * Mismo reporte que `obtenerReporteDiario`, rasterizado a PNG — el PDF que
 * arma `ReporteCierreDocument` es la única fuente de verdad del layout; acá
 * no se vuelve a dibujar nada, solo se convierte el PDF (ya cacheado, uno
 * por día) a imagen. El reporte entra en una sola página, así que alcanza
 * con la primera.
 */
export async function obtenerReportePng(): Promise<ReportePng | null> {
  const reporte = await obtenerReporteDiario();
  if (!reporte) return null;

  const [pagina] = await pdfToPng(reporte.pdf, { viewportScale: ESCALA });
  if (!pagina?.content) throw new Error("pdf-to-png-converter no devolvió ninguna página");
  return { png: pagina.content, fechaCierre: reporte.fechaCierre };
}
