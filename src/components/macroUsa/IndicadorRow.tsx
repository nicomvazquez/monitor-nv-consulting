import type { FilaIndicador } from "@/lib/types";

/** Misma estructura responsive que `MacroCard`: una línea de `sm:` para arriba, label arriba / valor abajo más angosto. */
export function IndicadorRow({ indicador, zebra = false }: { indicador: FilaIndicador; zebra?: boolean }) {
  return (
    <div
      title={indicador.nombre}
      className={
        "flex flex-col gap-0.5 px-2 py-2 transition-colors hover:bg-accent/10 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-2.5 sm:py-2.5 " +
        (zebra ? "bg-white/[0.025]" : "")
      }
    >
      <p className="min-w-0 truncate text-[0.7rem] text-muted-foreground sm:text-xs">
        {indicador.nombre}
        {indicador.fecha && <span className="text-muted-foreground/50"> · {indicador.fecha}</span>}
      </p>
      <p className="font-mono text-sm font-semibold tabular-nums text-foreground sm:flex-none">{indicador.valor}</p>
    </div>
  );
}
