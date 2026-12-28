import { LinkSimple } from "@phosphor-icons/react/dist/ssr";
import { FaviconMedio } from "./FaviconMedio";
import { TEMAS, COLOR_TEMA } from "@/lib/noticias/temas";
import type { GrupoNoticia } from "@/lib/noticias/datos";

/**
 * Hecho destacado del día (el más cubierto). Sin "extracto" de 2-3 líneas: Google Noticias no
 * trae snippet real, solo el título — mostrar otros titulares del mismo hecho es el contexto
 * honesto que sí se puede dar, en vez de inventar un resumen que el feed no tiene.
 */
export function TarjetaNoticiaDestacada({ grupo, onVerCobertura }: { grupo: GrupoNoticia; onVerCobertura: () => void }) {
  const { representante, fuentes, tema, tickers } = grupo;
  const otras = fuentes.filter((f) => f !== representante).slice(0, 2);

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-accent/40 bg-accent/5 p-4 shadow-sm shadow-black/40">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.65rem] font-semibold tracking-wide text-accent uppercase">Hecho destacado</span>
        {tema && <span className={`rounded-full px-2 py-0.5 text-[0.65rem] font-medium ${COLOR_TEMA[tema] ?? "bg-border/40 text-muted-foreground"}`}>{TEMAS.find((t) => t.id === tema)?.nombre}</span>}
      </div>

      <a href={representante.url} target="_blank" rel="noopener noreferrer" className="text-lg leading-snug font-semibold text-foreground hover:text-accent">
        {representante.titulo}
      </a>

      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <FaviconMedio dominio={representante.dominio} />
        {representante.medio || "Medio"}
      </div>

      {otras.length > 0 && (
        <ul className="flex flex-col gap-1 border-t border-border/40 pt-2 text-xs text-muted-foreground">
          {otras.map((f) => (
            <li key={f.titulo} className="line-clamp-1">
              <span className="text-muted-foreground/70">{f.medio}:</span> {f.titulo}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap gap-1.5">
          {tickers.map((t) => (
            <a key={t.etiqueta} href={t.href} className="rounded-full border border-border/60 px-2 py-0.5 font-mono text-[0.65rem] font-medium text-accent hover:bg-accent/10">
              {t.etiqueta}
            </a>
          ))}
        </div>
        {fuentes.length > 1 && (
          <button
            type="button"
            onClick={onVerCobertura}
            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border/60 px-2.5 text-[0.7rem] font-medium text-accent hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <LinkSimple size={12} weight="bold" aria-hidden="true" />
            {fuentes.length} medios coinciden
          </button>
        )}
      </div>
    </div>
  );
}
