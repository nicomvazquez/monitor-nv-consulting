import { obtenerReporteDiario } from "@/lib/reportes/reporteDiario";
import { obtenerReportePrivadoDiario } from "@/lib/reportes/reportePrivado";

// En paralelo entran los dos en el límite anterior (60s) casi siempre, pero el
// fallback de modelos de IA de cada uno puede sumar hasta ~45s por separado —
// con algo de margen para no cortar justo si a los dos les toca fallback.
export const maxDuration = 90;

/**
 * Lo dispara el cron de Vercel (ver `vercel.json`) después del cierre de
 * mercado. Vercel manda `Authorization: Bearer $CRON_SECRET`; sin
 * `CRON_SECRET` definido la ruta rechaza todo, para que nadie pueda gatillar
 * la generación (y gastar cuota de la IA) desde afuera.
 *
 * Genera los dos reportes (público y privado) acá, no al primer pedido del
 * día: si alguien pide el reporte privado durante la rueda y todavía no se
 * generó hoy, `aFila` anula la variación (ver `lib/iol/cotizaciones.ts` —
 * mezclar el cierre de ayer con la variación en vivo de hoy sería
 * inconsistente), así que esas filas saldrían vacías. Generándolo acá, justo
 * después del cierre, la variación de ayer sí está disponible y queda
 * guardada — lo que se pida durante la próxima rueda sirve ese PDF ya hecho,
 * no uno nuevo a medio armar.
 */
export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || request.headers.get("authorization") !== `Bearer ${secreto}`) {
    return new Response("No autorizado", { status: 401 });
  }

  const [publico, privado] = await Promise.allSettled([
    obtenerReporteDiario({ regenerar: true }),
    obtenerReportePrivadoDiario({ regenerar: true }),
  ]);

  // Con `regenerar: true` las dos funciones siempre generan y devuelven un reporte real — el
  // `null` de la firma es solo para el caso sin `regenerar` (ver `obtenerReporteDiario`). Si
  // igual llegara a pasar acá, se loguea y se cuenta como fallo, no se rompe la respuesta.
  const publicoOk = publico.status === "fulfilled" && publico.value !== null;
  const privadoOk = privado.status === "fulfilled" && privado.value !== null;

  if (publico.status === "rejected") console.error("[cron:reporte-cierre] reporte público falló", publico.reason);
  else if (!publicoOk) console.error("[cron:reporte-cierre] reporte público devolvió null inesperadamente");
  if (privado.status === "rejected") console.error("[cron:reporte-cierre] reporte privado falló", privado.reason);
  else if (!privadoOk) console.error("[cron:reporte-cierre] reporte privado devolvió null inesperadamente");

  return Response.json({
    ok: publicoOk && privadoOk,
    publico: publicoOk ? { fechaCierre: publico.value!.fechaCierre.toISOString().slice(0, 10), bytes: publico.value!.pdf.length } : { error: true },
    privado: privadoOk ? { fechaCierre: privado.value!.fechaCierre.toISOString().slice(0, 10), bytes: privado.value!.pdf.length } : { error: true },
  });
}
