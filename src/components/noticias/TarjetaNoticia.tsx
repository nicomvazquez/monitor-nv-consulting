import { LinkSimple } from "@phosphor-icons/react/dist/ssr";
import { FaviconMedio } from "./FaviconMedio";
import { TEMAS, COLOR_TEMA } from "@/lib/noticias/temas";
import type { GrupoNoticia } from "@/lib/noticias/datos";

const formateadorHoraCompleta = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
});

/** Tarjeta compacta del stream editorial — sin la inicial gigante de color del diseño anterior: el favicon real del medio ocupa su lugar, a un cuarto del tamaño. */
export function TarjetaNoticia({ grupo, fechaRelativa, onVerCobertura }: { grupo: GrupoNoticia; fechaRelativa: string; onVerCobertura: () => void }) {
  const { representante, fuentes, tema, tickers } = grupo;

  return (
    <li className="flex flex-col gap-1.5 rounded-xl border border-border/60 bg-card/40 p-3 shadow-sm shadow-black/40 transition-colors hover:border-accent/50">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-[0.7rem] text-muted-foreground/80">
          <FaviconMedio dominio={representante.dominio} />
          <span className="truncate">{representante.medio || "Medio"}</span>
          <span aria-hidden="true">·</span>
          <span className="flex-none" title={formateadorHoraCompleta.format(representante.fecha)}>
            {fechaRelativa}
          </span>
        </div>
        {tema && <span className={`flex-none rounded-full px-2 py-0.5 text-[0.65rem] font-medium ${COLOR_TEMA[tema]}`}>{TEMAS.find((t) => t.id === tema)?.nombre}</span>}
      </div>

      <a href={representante.url} target="_blank" rel="noopener noreferrer" className="line-clamp-2 text-sm leading-snug font-semibold text-foreground hover:text-accent">
        {representante.titulo}
      </a>

      {(tickers.length > 0 || fuentes.length > 1) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {tickers.map((t) => (
            <a key={t.etiqueta} href={t.href} className="rounded-full border border-border/60 px-1.5 py-0.5 font-mono text-[0.6rem] font-medium text-accent hover:bg-accent/10">
              {t.etiqueta}
            </a>
          ))}
          {fuentes.length > 1 && (
            <button
              type="button"
              onClick={onVerCobertura}
              className="ml-auto inline-flex min-h-7 items-center gap-1 rounded-full bg-accent/10 px-2 text-[0.65rem] font-medium text-accent hover:bg-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <LinkSimple size={11} weight="bold" aria-hidden="true" />
              {fuentes.length} medios
            </button>
          )}
        </div>
      )}
    </li>
  );
}
