import type { ResumenIA } from "./resumenIA";
import { renderToBuffer } from "@react-pdf/renderer";
import { ReportePrivadoDocument } from "@/components/reportes/ReportePrivadoDocument";
import type { DatosReporte } from "./datosReporte";
import { getFechaUltimoCierre } from "@/lib/iol/market-hours";
import { guardarReportePrivado, leerReportePrivado } from "./almacenamiento";
import { getDatosReporte } from "./datosReporte";
import { getResumenIA, limitarTexto } from "./resumenIA";

export interface ReportePrivado {
  pdf: Buffer;
  fechaCierre: Date;
}

/**
 * Tope de caracteres que se le va probando a "Lectura interna" hasta que el
 * PDF entre en una sola página — `undefined` primero (el texto completo,
 * por si ya entra tal cual) y después cada vez más chico. No son números
 * calculados a mano (eso falló antes): acá lo único que importa es que
 * midamos el resultado real contra cada intento, no que el primer tope ya
 * sea el correcto.
 */
const TOPES_RESUMEN = [undefined, 1600, 1200, 900, 650, 450, 300] as const;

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
 * Genera el PDF probando `TOPES_RESUMEN` de mayor a menor hasta que el
 * resultado mida una sola página de verdad (no una estimación) — si ningún
 * tope alcanza (no debería pasar nunca: hasta 300 caracteres es casi nada),
 * el último recurso es sacar "Lectura interna" del todo, ya que el resto
 * del reporte por sí solo entra siempre.
 */
async function renderizarConUnaSolaPagina(datos: DatosReporte, resumen: ResumenIA | null): Promise<Buffer> {
  if (!resumen) return renderToBuffer(<ReportePrivadoDocument datos={datos} resumen={null} />);

  let ultimoIntento: Buffer | null = null;
  for (const tope of TOPES_RESUMEN) {
    const recortado: ResumenIA = tope === undefined ? resumen : { ...resumen, texto: limitarTexto(resumen.texto, tope) };
    const pdf = await renderToBuffer(<ReportePrivadoDocument datos={datos} resumen={recortado} />);
    ultimoIntento = pdf;
    if (contarPaginasPdf(pdf) === 1) return pdf;
  }

  console.error("[reporte-privado] ningún recorte del resumen entró en una página; se publica sin \"Lectura interna\"");
  return ultimoIntento ?? renderToBuffer(<ReportePrivadoDocument datos={datos} resumen={null} />);
}

/** Mismos datos que el reporte público (`getDatosReporte`) — lo único propio acá es el resumen, redactado con el prompt "interno" (ver `resumenIA.ts`). */
async function generar(): Promise<ReportePrivado> {
  const datos = await getDatosReporte();
  const resumen = await getResumenIA(datos, "interno");
  const pdf = await renderizarConUnaSolaPagina(datos, resumen);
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
