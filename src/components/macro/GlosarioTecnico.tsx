export interface FilaGlosario {
  label: string;
  fuente: string;
  descripcionCorta: string;
  reglaInterpretacion?: string;
}

/**
 * `<details>`/`<summary>` nativos: foco y teclado (Enter/Space para
 * abrir-cerrar, Tab para navegar) vienen gratis del navegador, sin JS ni
 * manejo de `aria-expanded` a mano. Genérico (no atado a `BcraVariable`): lo
 * arma cada panel (Local, Internacional) con las filas que le correspondan.
 */
export function GlosarioTecnico({ filas, notaPendiente }: { filas: FilaGlosario[]; notaPendiente?: string }) {
  if (filas.length === 0) return null;

  return (
    <details className="rounded-xl border border-border bg-card/40">
      <summary className="cursor-pointer select-none px-3 py-2.5 text-sm font-semibold text-foreground">
        Glosario y notas técnicas
      </summary>
      <div className="flex flex-col gap-3 border-t border-border/60 px-3 py-3">
        {filas.map(({ label, fuente, descripcionCorta, reglaInterpretacion }) => (
          <div key={label}>
            <p className="text-xs font-semibold text-foreground">
              {label} <span className="font-normal text-muted-foreground/70">· {fuente}</span>
            </p>
            <p className="text-xs text-muted-foreground">{descripcionCorta}</p>
            {reglaInterpretacion && <p className="mt-0.5 text-[0.7rem] italic text-muted-foreground/80">{reglaInterpretacion}</p>}
          </div>
        ))}
        {notaPendiente && <p className="text-[0.7rem] text-muted-foreground/60">{notaPendiente}</p>}
      </div>
    </details>
  );
}
