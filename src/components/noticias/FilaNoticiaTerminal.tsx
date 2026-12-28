import { LinkSimple } from "@phosphor-icons/react/dist/ssr";
import { TEMAS, COLOR_TEMA } from "@/lib/noticias/temas";
import type { GrupoNoticia } from "@/lib/noticias/datos";

const formateadorHora = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Buenos_Aires" });

/** Modo terminal: una fila densa por hecho, en monoespaciado — mismo lenguaje visual que las tablas de cotizaciones del resto de la app. */
export function FilaNoticiaTerminal({ grupo, onVerCobertura }: { grupo: GrupoNoticia; onVerCobertura: () => void }) {
  const { representante, fuentes, tema, tickers } = grupo;

  return (
    <li className="flex items-center gap-2 border-b border-border/40 px-2 py-1.5 font-mono text-xs transition-colors hover:bg-card/60">
      <span className="flex-none tabular-nums text-muted-foreground/70">{formateadorHora.format(representante.fecha)}</span>
      <span className="w-28 flex-none truncate text-muted-foreground/80 max-sm:hidden">{representante.medio || "Medio"}</span>
      <a href={representante.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-foreground hover:text-accent">
        {representante.titulo}
      </a>
      {tema && <span className={`hidden flex-none rounded px-1.5 py-0.5 text-[0.6rem] font-medium sm:inline ${COLOR_TEMA[tema]}`}>{TEMAS.find((t) => t.id === tema)?.nombre}</span>}
      {tickers.length > 0 && <span className="hidden flex-none text-[0.6rem] text-accent md:inline">{tickers.map((t) => t.etiqueta).join(" ")}</span>}
      {fuentes.length > 1 ? (
        <button
          type="button"
          onClick={onVerCobertura}
          className="flex-none rounded bg-accent/10 px-1.5 py-0.5 text-[0.6rem] font-semibold tabular-nums text-accent hover:bg-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <LinkSimple size={10} weight="bold" aria-hidden="true" className="mr-0.5 inline" />
          {fuentes.length}
        </button>
      ) : (
        <span className="flex-none text-[0.6rem] text-muted-foreground/40">1</span>
      )}
    </li>
  );
}
