"use client";

import { useState } from "react";

export type FormatoReporte = "pdf" | "png";

/**
 * Lógica de descarga compartida por todos los puntos de entrada al reporte (antes vivía
 * duplicada adentro de `DescargarReporteButton`): pide `/api/reporte-cierre` (o la variante
 * que le pasen), que no genera nada al momento del click — solo sirve el PDF/PNG que el cron
 * arma una vez por día, justo después del cierre de mercado (ver
 * `app/api/cron/reporte-cierre/route.ts`). Si todavía no corrió para hoy, la ruta devuelve 503
 * con un mensaje explicando cuándo va a estar listo, que se expone tal cual en vez de un error genérico.
 */
export function useDescargarReporte(apiPath: string, nombreArchivo: string) {
  const [descargando, setDescargando] = useState<FormatoReporte | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function descargar(formato: FormatoReporte) {
    setDescargando(formato);
    setError(null);
    try {
      const response = await fetch(`${apiPath}?formato=${formato}`);
      if (!response.ok) {
        const mensaje = response.status === 503 ? await response.text() : `Pedido del reporte falló (${response.status})`;
        throw new Error(mensaje);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `${nombreArchivo}-${new Date().toISOString().slice(0, 10)}.${formato}`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      URL.revokeObjectURL(url);
    } catch (cause) {
      console.error("[descargar-reporte]", cause);
      setError(cause instanceof Error ? cause.message : "No se pudo descargar el reporte. Probá de nuevo en unos minutos.");
    } finally {
      setDescargando(null);
    }
  }

  return { descargando, error, descargar };
}
