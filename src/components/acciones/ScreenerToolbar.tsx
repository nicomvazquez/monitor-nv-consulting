"use client";

import { DownloadSimple, MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";

export type VistaTabla = "operativa" | "tecnica";

/** Una pestaña de universo (panel) del screener — página-específica: cada página arma su propia lista (ver `PanelAccionesArgentinas`/`PanelAccionesInternacionales`). */
export interface TabUniverso {
  id: string;
  etiqueta: string;
  cantidad?: number;
  deshabilitado?: boolean;
  titulo?: string;
}

export type FiltroRapido = "con_puntas" | "con_actividad" | "gap_alcista" | "cerca_maximo" | "mayor_actividad";

export const FILTROS_RAPIDOS: { id: FiltroRapido; etiqueta: string }[] = [
  { id: "con_puntas", etiqueta: "Con puntas activas" },
  { id: "con_actividad", etiqueta: "Con volumen/ops" },
  { id: "gap_alcista", etiqueta: "Gap alcista" },
  { id: "cerca_maximo", etiqueta: "Cerca de máx. diario" },
  { id: "mayor_actividad", etiqueta: "Mayor actividad" },
];

const claseChip = (activo: boolean) =>
  `inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
    activo ? "border-accent bg-accent/15 text-accent" : "border-border/60 text-muted-foreground hover:border-accent/50 hover:text-foreground"
  }`;

const claseCampo =
  "min-h-10 rounded-xl border border-border/60 bg-card/40 px-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

function BotonUniverso({
  etiqueta,
  cantidad,
  activo,
  onClick,
  deshabilitado = false,
  titulo,
}: {
  etiqueta: string;
  cantidad?: number;
  activo: boolean;
  onClick?: () => void;
  deshabilitado?: boolean;
  titulo?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={deshabilitado}
      title={titulo}
      className={
        "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors " +
        (deshabilitado
          ? "cursor-not-allowed text-muted-foreground/40"
          : activo
            ? "bg-accent/15 text-accent"
            : "text-muted-foreground hover:text-foreground")
      }
    >
      {etiqueta}
      {cantidad !== undefined && <span className="font-mono text-xs tabular-nums opacity-70">{cantidad}</span>}
    </button>
  );
}

/**
 * Nivel 3 — barra de herramientas del screener: tabs de universo, búsqueda,
 * filtro por sector, pills combinables y selector de vista. Es puramente
 * controlado (todo el estado vive en `ScreenerAcciones`, el padre) para que
 * el filtrado/ordenamiento no quede duplicado en dos componentes.
 */
export function ScreenerToolbar({
  tabs,
  universo,
  onCambiarUniverso,
  busqueda,
  onCambiarBusqueda,
  sectores,
  sector,
  onCambiarSector,
  filtrosActivos,
  onAlternarFiltro,
  vista,
  onCambiarVista,
  onExportarCsv,
}: {
  tabs: TabUniverso[];
  universo: string;
  onCambiarUniverso: (universo: string) => void;
  busqueda: string;
  onCambiarBusqueda: (valor: string) => void;
  sectores: readonly string[];
  sector: string;
  onCambiarSector: (valor: string) => void;
  filtrosActivos: Set<FiltroRapido>;
  onAlternarFiltro: (filtro: FiltroRapido) => void;
  vista: VistaTabla;
  onCambiarVista: (vista: VistaTabla) => void;
  onExportarCsv: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-card/40 p-1">
        {tabs.map((tab) => (
          <BotonUniverso
            key={tab.id}
            etiqueta={tab.etiqueta}
            cantidad={tab.cantidad}
            activo={universo === tab.id}
            deshabilitado={tab.deshabilitado}
            titulo={tab.titulo}
            onClick={() => onCambiarUniverso(tab.id)}
          />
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

        <select
          value={sector}
          onChange={(evento) => onCambiarSector(evento.target.value)}
          aria-label="Filtrar por sector económico"
          className={claseCampo}
        >
          <option value="todos">Todos los sectores</option>
          {sectores.map((sectorOpcion) => (
            <option key={sectorOpcion} value={sectorOpcion}>
              {sectorOpcion}
            </option>
          ))}
        </select>

        <div className="inline-flex gap-1 rounded-xl border border-border bg-card/40 p-1">
          <button
            type="button"
            onClick={() => onCambiarVista("operativa")}
            className={`min-h-8 rounded-lg px-3 text-xs font-medium transition-colors ${
              vista === "operativa" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Operativa
          </button>
          <button
            type="button"
            onClick={() => onCambiarVista("tecnica")}
            className={`min-h-8 rounded-lg px-3 text-xs font-medium transition-colors ${
              vista === "tecnica" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Técnica
          </button>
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
        {FILTROS_RAPIDOS.map((filtro) => (
          <button key={filtro.id} type="button" onClick={() => onAlternarFiltro(filtro.id)} className={claseChip(filtrosActivos.has(filtro.id))}>
            {filtro.etiqueta}
          </button>
        ))}
      </div>
    </div>
  );
}
