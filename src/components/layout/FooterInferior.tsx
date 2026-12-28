"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLineUp, Info } from "@phosphor-icons/react/dist/ssr";
import { FUENTES, type EstadoFuente } from "@/lib/estadoFuentes";
import { MetodologiaDrawer } from "./MetodologiaDrawer";

const AÑO = 2026;

const COLOR_CHIP: Record<EstadoFuente | "cargando", string> = {
  ok: "bg-emerald-400",
  error: "bg-red-400",
  cargando: "bg-muted-foreground/40",
};

/**
 * Fuentes (chips de estado real + drawer de metodología), disclaimer con huso horario/horarios de
 * mercado, y los links de pie de página — todo en un solo componente de cliente porque la trigger
 * del drawer aparece en dos lugares (la fila de fuentes y el link "Metodología") y así comparten
 * un único estado de apertura en vez de duplicar el drawer.
 */
export function FooterInferior() {
  const [estados, setEstados] = useState<Record<string, EstadoFuente | "cargando">>({});
  const [drawerAbierto, setDrawerAbierto] = useState(false);

  useEffect(() => {
    let cancelado = false;
    fetch("/api/estado-fuentes")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((datos: { nombre: string; estado: EstadoFuente }[]) => {
        if (cancelado) return;
        setEstados(Object.fromEntries(datos.map((d) => [d.nombre, d.estado])));
      })
      .catch(() => {
        // Si el chequeo de estado en sí falla, los chips quedan en "N/D" (su valor inicial): no se fuerza ningún estado.
      });
    return () => {
      cancelado = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-4 border-t border-border/40 pt-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="text-[0.7rem] tracking-wide text-muted-foreground/70 uppercase">Fuentes</span>
        {FUENTES.map((fuente) => {
          const estado = estados[fuente.nombre] ?? "cargando";
          return (
            <a
              key={fuente.nombre}
              href={fuente.href}
              target="_blank"
              rel="noopener noreferrer"
              title={`${fuente.nombre} · ${estado === "cargando" ? "N/D" : estado === "ok" ? "OK" : "Error"}`}
              className="flex items-center gap-1.5 rounded-full border border-border/50 px-2 py-0.5 text-[0.7rem] text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
            >
              <span className={`size-1.5 rounded-full ${COLOR_CHIP[estado]}`} aria-hidden="true" />
              {fuente.nombre}
            </a>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerAbierto(true)}
          className="flex items-center gap-1 text-[0.7rem] font-medium text-accent hover:underline"
        >
          <Info size={12} weight="bold" aria-hidden="true" />
          Metodología
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-xs text-muted-foreground/60">
            Información con fines de referencia, no constituye asesoramiento financiero. © {AÑO} Nicolás Vázquez
          </p>
          <p className="text-[0.7rem] text-muted-foreground/50">
            Hora de referencia: ART (UTC-3) · BYMA opera 11–17 h ART (lun. a vie.) · Cripto: 24/7
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground/70">
          <Link href="/privacidad" className="hover:text-accent">
            Privacidad
          </Link>
          <span className="text-muted-foreground/30">·</span>
          <Link href="/terminos" className="hover:text-accent">
            Términos de uso
          </Link>
          <span className="text-muted-foreground/30">·</span>
          <button type="button" onClick={() => setDrawerAbierto(true)} className="hover:text-accent">
            Metodología / Fuentes
          </button>
          <span className="text-muted-foreground/30">·</span>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-1 hover:text-accent"
          >
            <ArrowLineUp size={12} weight="bold" aria-hidden="true" />
            Subir
          </button>
        </div>
      </div>

      <MetodologiaDrawer abierto={drawerAbierto} fuentes={FUENTES} estados={estados} onClose={() => setDrawerAbierto(false)} />
    </div>
  );
}
