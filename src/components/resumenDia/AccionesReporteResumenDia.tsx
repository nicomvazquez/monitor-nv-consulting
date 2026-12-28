"use client";

import Link from "next/link";
import { FilePdf, FilePng } from "@phosphor-icons/react/dist/ssr";
import { Spinner } from "@/components/ui/Spinner";
import { formatFecha } from "@/lib/format";
import { useDescargarReporte, type FormatoReporte } from "@/lib/reportes/useDescargarReporte";

const ICONO_FORMATO: Record<FormatoReporte, typeof FilePdf> = { pdf: FilePdf, png: FilePng };
const ETIQUETA_FORMATO: Record<FormatoReporte, string> = { pdf: "Descargar PDF", png: "Descargar PNG" };

/**
 * Las descargas incorporadas como acciones del header de `HeroResumenDia`, no como una
 * tarjeta propia aparte: dos botones ícono-solo (con tooltip nativo) sobre `useDescargarReporte`.
 * Genérico en qué reporte descarga (`apiPath`/`nombreArchivo`/`etiqueta`): `/resumen-del-dia` lo usa
 * para el reporte de cierre público, `/panel-privado` para la nota interna de Arata — misma lógica,
 * sin duplicarla.
 */
export function AccionesReporteResumenDia({
  estaLogueado,
  apiPath = "/api/reporte-cierre",
  nombreArchivo = "reporte-cierre",
  etiqueta = "Reporte de cierre",
  fechaDisponible,
}: {
  estaLogueado: boolean;
  apiPath?: string;
  nombreArchivo?: string;
  etiqueta?: string;
  /**
   * Fecha de cierre del reporte que se descargaría ahora mismo (el que ya dejó guardado el
   * cron, ver `obtenerReporteDiario`/`obtenerReportePrivadoDiario` sin `regenerar`) — `null`
   * si todavía no corrió para el día en curso. Útil para notar a simple vista que lo
   * descargado quedó desactualizado (pasó justo lo que motivó agregar esto), sin tener que
   * descargarlo primero para enterarse.
   */
  fechaDisponible?: Date | null;
}) {
  const { descargando, error, descargar } = useDescargarReporte(apiPath, nombreArchivo);

  if (!estaLogueado) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-1 text-[0.7rem] text-muted-foreground/70 hover:text-accent hover:underline"
      >
        Iniciá sesión para descargar el reporte
      </Link>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        <span className="hidden flex-col items-end text-right sm:flex">
          <span className="text-[0.7rem] text-muted-foreground/70">{etiqueta}</span>
          {fechaDisponible !== undefined &&
            (fechaDisponible ? (
              <span className="text-[0.65rem] text-muted-foreground/50">Último disponible: {formatFecha(fechaDisponible)}</span>
            ) : (
              <span className="text-[0.65rem] text-amber-400/80">El de hoy todavía no se generó</span>
            ))}
        </span>
        {(["pdf", "png"] as const).map((formato) => {
          const Icono = ICONO_FORMATO[formato];
          return (
            <button
              key={formato}
              type="button"
              onClick={() => descargar(formato)}
              disabled={descargando !== null}
              title={ETIQUETA_FORMATO[formato]}
              aria-label={ETIQUETA_FORMATO[formato]}
              className="flex size-8 flex-none items-center justify-center rounded-lg border border-border bg-card/40 text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent disabled:cursor-wait disabled:opacity-60"
            >
              {descargando === formato ? <Spinner className="size-4" /> : <Icono size={16} weight="bold" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      {error && <p className="max-w-[16rem] text-right text-[0.65rem] text-red-400">{error}</p>}
    </div>
  );
}
