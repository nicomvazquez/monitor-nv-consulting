import { BookOpenText } from "@phosphor-icons/react/dist/ssr";

/** Caja didáctica: explica las propias heurísticas de esta página (cobertura, ruido SEO), no un tutorial genérico de mercados. */
export function GuiaDidacticaNoticias() {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/50 bg-card/40 p-3">
      <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <BookOpenText size={14} weight="bold" aria-hidden="true" />
        Guía didáctica
      </h3>
      <ul className="flex flex-col gap-2 text-[0.75rem] leading-snug text-muted-foreground">
        <li>
          <span className="font-medium text-foreground">&quot;N medios&quot;</span> cuenta cuántos titulares hablan del mismo hecho, comparando palabras clave entre títulos — no es un dato oficial, es una estimación automática.
        </li>
        <li>
          Un hecho cubierto por un solo medio no es necesariamente menos importante: puede ser muy reciente, o un medio muy chico tapando algo que después escala.
        </li>
        <li>Muchos titulares casi idénticos de medios poco conocidos suelen ser ruido de SEO, no una señal real de mercado — desconfiá si ninguno de los grandes lo cubre.</li>
        <li>Los pills de tickers (AL30, BTC, etc.) te llevan a la ficha de ese activo en la app, para cruzar la noticia con el precio real del momento.</li>
      </ul>
    </div>
  );
}
