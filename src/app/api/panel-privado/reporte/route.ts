import { auth } from "@/auth";
import { env } from "@/config/env";
import { obtenerReportePrivadoDiario } from "@/lib/reportes/reportePrivado";
import { obtenerReportePngPrivado } from "@/lib/reportes/reportePngPrivado";

export const maxDuration = 60;

const MENSAJE_NO_LISTO = "La nota de hoy todavía no está lista — se genera sola después del cierre de mercado (18hs).";

/**
 * A diferencia de `/api/reporte-cierre` (cualquier usuario logueado con
 * Google), acá el chequeo es por mail exacto — mismo criterio que
 * `/panel-privado`: nadie más que `OWNER_EMAIL` puede descargar esta nota,
 * esté logueado o no.
 */
export async function GET(request: Request) {
  const sesion = await auth();
  if (!env.ownerEmail || sesion?.user?.email !== env.ownerEmail) {
    return new Response("No autenticado", { status: 401 });
  }

  const formato = new URL(request.url).searchParams.get("formato") === "png" ? "png" : "pdf";

  if (formato === "png") {
    const resultado = await obtenerReportePngPrivado();
    if (!resultado) return new Response(MENSAJE_NO_LISTO, { status: 503 });

    return new Response(new Uint8Array(resultado.png), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="nota-interna-${resultado.fechaCierre.toISOString().slice(0, 10)}.png"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const resultado = await obtenerReportePrivadoDiario();
  if (!resultado) return new Response(MENSAJE_NO_LISTO, { status: 503 });

  return new Response(new Uint8Array(resultado.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="nota-interna-${resultado.fechaCierre.toISOString().slice(0, 10)}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
