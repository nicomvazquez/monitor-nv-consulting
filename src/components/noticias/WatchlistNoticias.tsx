import { useState } from "react";
import { Plus, X } from "@phosphor-icons/react/dist/ssr";
import { useFavoritos } from "@/lib/useFavoritos";
import type { Titular } from "@/lib/reportes/noticias";

const SUGERIDAS = ["AL30", "Riesgo país", "Bitcoin", "LECAP", "FMI"];

/** Watchlist de palabras clave, persistida en localStorage (misma mecánica que los favoritos de acciones/cripto: `alternar` agrega si no está, saca si ya está). */
export function WatchlistNoticias({ titulares }: { titulares: Titular[] }) {
  const { favoritos, alternar } = useFavoritos("noticias:watchlist");
  const [nueva, setNueva] = useState("");

  const contarCoincidencias = (palabra: string) => {
    const q = palabra.toLowerCase();
    return titulares.filter((t) => t.titulo.toLowerCase().includes(q)).length;
  };

  const agregar = () => {
    const palabra = nueva.trim();
    if (palabra && !favoritos.has(palabra)) alternar(palabra);
    setNueva("");
  };

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border/50 bg-card/40 p-3">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Watchlist</h3>

      <div className="flex gap-1.5">
        <input
          type="text"
          value={nueva}
          onChange={(e) => setNueva(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") agregar();
          }}
          placeholder="Agregar palabra clave…"
          className="min-h-9 w-full rounded-lg border border-border/60 bg-card/40 px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button
          type="button"
          onClick={agregar}
          aria-label="Agregar a la watchlist"
          className="flex size-9 flex-none items-center justify-center rounded-lg border border-border/60 text-muted-foreground hover:border-accent/50 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus size={14} weight="bold" aria-hidden="true" />
        </button>
      </div>

      {favoritos.size === 0 ? (
        <div className="flex flex-wrap gap-1.5">
          <p className="w-full text-[0.7rem] text-muted-foreground/70">Sugeridas:</p>
          {SUGERIDAS.map((s) => (
            <button key={s} type="button" onClick={() => alternar(s)} className="rounded-full border border-border/60 px-2 py-0.5 text-[0.7rem] text-muted-foreground hover:border-accent/50 hover:text-accent">
              + {s}
            </button>
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-1">
          {[...favoritos].map((palabra) => {
            const n = contarCoincidencias(palabra);
            return (
              <li key={palabra} className="flex items-center justify-between gap-2 rounded-lg bg-background/40 px-2 py-1 text-xs">
                <span className="truncate text-foreground">{palabra}</span>
                <div className="flex flex-none items-center gap-1.5">
                  <span className={`font-mono tabular-nums ${n > 0 ? "text-accent" : "text-muted-foreground/50"}`}>{n}</span>
                  <button type="button" onClick={() => alternar(palabra)} aria-label={`Quitar ${palabra}`} className="text-muted-foreground/50 hover:text-foreground">
                    <X size={12} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
