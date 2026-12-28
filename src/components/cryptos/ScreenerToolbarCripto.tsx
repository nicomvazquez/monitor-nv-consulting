"use client";

import { DownloadSimple, MagnifyingGlass, Star, X } from "@phosphor-icons/react/dist/ssr";
import type { FiltroCategoriaScreener, VistaScreenerCripto } from "@/lib/cripto/screenerAnalytics";

const claseCampo =
  "min-h-10 rounded-xl border border-border/60 bg-card/40 px-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

const PILLS: { id: FiltroCategoriaScreener; etiqueta: string }[] = [
  { id: "Top100", etiqueta: "Top 100" },
  { id: "L1", etiqueta: "Layer 1" },
  { id: "L2", etiqueta: "Layer 2" },
  { id: "DeFi", etiqueta: "DeFi" },
  { id: "AIRWA", etiqueta: "AI / RWA" },
];

const VISTAS: { id: VistaScreenerCripto; etiqueta: string }[] = [
  { id: "onchain", etiqueta: "On-Chain / Fundamentales" },
  { id: "tecnico", etiqueta: "Técnico / Ejecución" },
  { id: "tokenomics", etiqueta: "Tokenomics / Unlocks" },
];

/** Mismo patrón visual que `ScreenerToolbar` (acciones): pills de categoría en vez de `<select>` de sector, selector de 3 vistas en vez de 2 — totalmente controlado, el estado vive en el componente padre. */
export function ScreenerToolbarCripto({
  vista,
  onCambiarVista,
  busqueda,
  onCambiarBusqueda,
  filtro,
  onCambiarFiltro,
  soloFavoritas,
  onAlternarSoloFavoritas,
  onExportarCsv,
}: {
  vista: VistaScreenerCripto;
  onCambiarVista: (vista: VistaScreenerCripto) => void;
  busqueda: string;
  onCambiarBusqueda: (valor: string) => void;
  filtro: FiltroCategoriaScreener;
  onCambiarFiltro: (filtro: FiltroCategoriaScreener) => void;
  soloFavoritas: boolean;
  onAlternarSoloFavoritas: () => void;
  onExportarCsv: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-card/40 p-1">
        {VISTAS.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => onCambiarVista(v.id)}
            className={`inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-medium transition-colors sm:text-sm ${
              vista === v.id ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {v.etiqueta}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <MagnifyingGlass size={16} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={busqueda}
            onChange={(evento) => onCambiarBusqueda(evento.target.value)}
            placeholder="Buscar por ticker o nombre..."
            aria-label="Buscar por ticker o nombre"
            className={`${claseCampo} w-full pl-9 pr-8 [&::-webkit-search-cancel-button]:hidden`}
          />
          {busqueda !== "" && (
            <button
              type="button"
              onClick={() => onCambiarBusqueda("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
            >
              <X size={14} weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onExportarCsv}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border/60 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
        >
          <DownloadSimple size={14} weight="bold" aria-hidden="true" />
          Exportar CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PILLS.map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => onCambiarFiltro(pill.id)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              filtro === pill.id ? "border-accent bg-accent/15 text-accent" : "border-border/60 text-muted-foreground hover:border-accent/50 hover:text-foreground"
            }`}
          >
            {pill.etiqueta}
          </button>
        ))}
        <button
          type="button"
          onClick={onAlternarSoloFavoritas}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            soloFavoritas ? "border-accent bg-accent/15 text-accent" : "border-border/60 text-muted-foreground hover:border-accent/50 hover:text-foreground"
          }`}
        >
          <Star size={14} weight={soloFavoritas ? "fill" : "bold"} aria-hidden="true" />
          Favoritas
        </button>
      </div>
    </div>
  );
}
