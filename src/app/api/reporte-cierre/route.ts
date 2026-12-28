import { auth } from "@/auth";
import { obtenerReporteDiario } from "@/lib/reportes/reporteDiario";
import { obtenerReportePng } from "@/lib/reportes/reportePng";

export const maxDuration = 60;

const MENSAJE_NO_LISTO = "El reporte de hoy todavía no está listo — se genera solo después del cierre de mercado (18hs).";

// El login requerido es cosa del front (ver `AccionesReporteResumenDia.tsx`), pero esta
// ruta tiene que exigirlo igual — `proxy.ts` no la cubre (un redirect no tiene sentido
// para una descarga de archivo) y es la única barrera real contra un pedido directo.
export async function GET(request: Request) {
  const sesion = await auth();
  if (!sesion) return new Response("No autenticado", { status: 401 });

  const formato = new URL(request.url).searchParams.get("formato") === "png" ? "png" : "pdf";

  if (formato === "png") {
    const resultado = await obtenerReportePng();
    if (!resultado) return new Response(MENSAJE_NO_LISTO, { status: 503 });

    return new Response(new Uint8Array(resultado.png), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="reporte-cierre-${resultado.fechaCierre.toISOString().slice(0, 10)}.png"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const resultado = await obtenerReporteDiario();
  if (!resultado) return new Response(MENSAJE_NO_LISTO, { status: 503 });

  return new Response(new Uint8Array(resultado.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="reporte-cierre-${resultado.fechaCierre.toISOString().slice(0, 10)}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
