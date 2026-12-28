"use client";

import Link from "next/link";
import { FilePdf, FilePng } from "@phosphor-icons/react/dist/ssr";
import { Spinner } from "@/components/ui/Spinner";
import { useDescargarReporte, type FormatoReporte } from "@/lib/reportes/useDescargarReporte";

const ICONO_FORMATO: Record<FormatoReporte, typeof FilePdf> = { pdf: FilePdf, png: FilePng };
const ETIQUETA_FORMATO: Record<FormatoReporte, string> = { pdf: "Descargar PDF", png: "Descargar PNG" };

/**
 * Las descargas incorporadas como acciones del header de `HeroResumenDia`, no como una
 * tarjeta propia aparte: dos botones ícono-solo (con tooltip nativo) que comparten la lógica
 * de `useDescargarReporte` con `DescargarReporteButton` (la tarjeta que sigue usando
 * `/panel-privado`). Mismo reporte que antes vivía en un recuadro en el home.
 */
export function AccionesReporteResumenDia({ estaLogueado }: { estaLogueado: boolean }) {
  const { descargando, error, descargar } = useDescargarReporte("/api/reporte-cierre", "reporte-cierre");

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
        <span className="hidden text-[0.7rem] text-muted-foreground/70 sm:inline">Reporte de cierre</span>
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
