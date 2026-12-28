"use client";

import Link from "next/link";
import { Spinner } from "@/components/ui/Spinner";
import { TituloTabla } from "@/components/ui/TituloTabla";
import { useDescargarReporte } from "@/lib/reportes/useDescargarReporte";

const ICONO_DESCARGA = (
  <svg viewBox="0 0 20 20" fill="currentColor" className="size-4 flex-none">
    <path d="M10 2a.75.75 0 0 1 .75.75v8.69l2.72-2.72a.75.75 0 1 1 1.06 1.06l-4 4a.75.75 0 0 1-1.06 0l-4-4a.75.75 0 1 1 1.06-1.06l2.72 2.72V2.75A.75.75 0 0 1 10 2Z" />
    <path d="M3.5 12.75a.75.75 0 0 1 .75.75v2A.75.75 0 0 0 5 16.25h10a.75.75 0 0 0 .75-.75v-2a.75.75 0 0 1 1.5 0v2A2.25 2.25 0 0 1 15 17.75H5a2.25 2.25 0 0 1-2.25-2.25v-2a.75.75 0 0 1 .75-.75Z" />
  </svg>
);

/**
 * Tarjeta propia (antes era un bloque suelto arriba de "Indicadores macro",
 * sin tarjeta): mismo header que el resto de las tarjetas-tabla del sitio
 * (`TituloTabla`), para que se vea como un módulo más, no como un elemento
 * huérfano flotando en el sidebar. La descarga en sí la resuelve
 * `useDescargarReporte` — compartida con `AccionesReporteResumenDia`, que la
 * incorpora como acciones del header en vez de como una tarjeta propia.
 */
export function DescargarReporteButton({
  estaLogueado,
  titulo = "Reporte de cierre",
  apiPath = "/api/reporte-cierre",
  nombreArchivo = "reporte-cierre",
}: {
  estaLogueado: boolean;
  /** Para reusar esta misma tarjeta con otro reporte (ver `/panel-privado`, que pide `/api/panel-privado/reporte`). */
  titulo?: string;
  apiPath?: string;
  nombreArchivo?: string;
}) {
  const { descargando, error, descargar } = useDescargarReporte(apiPath, nombreArchivo);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card/40 shadow-sm shadow-black/30">
      <TituloTabla titulo={titulo} />

      <div className="p-3">
        {!estaLogueado ? (
          <p className="text-xs text-muted-foreground">
            <Link href="/login" className="font-medium text-accent hover:underline">
              Iniciá sesión
            </Link>{" "}
            para descargar el reporte diario.
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div className="flex gap-1.5">
              {(["pdf", "png"] as const).map((formato) => (
                <button
                  key={formato}
                  type="button"
                  onClick={() => descargar(formato)}
                  disabled={descargando !== null}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs font-medium text-accent transition-colors hover:bg-accent/15 disabled:cursor-wait disabled:opacity-70"
                >
                  {descargando === formato ? <Spinner className="size-4" /> : ICONO_DESCARGA}
                  {descargando === formato ? "Descargando..." : formato.toUpperCase()}
                </button>
              ))}
            </div>
            {error && <p className="text-[0.7rem] text-red-400">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
