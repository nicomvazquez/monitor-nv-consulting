import type { FilaIndicador } from "@/lib/types";

/** Fila destacada: mismo tratamiento responsive que `RiesgoPaisCard` en el panel argentino. */
export function VixRow({ vix }: { vix: FilaIndicador }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg bg-accent/10 px-2 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-2.5 sm:py-2.5">
      <p className="min-w-0 truncate text-[0.7rem] font-semibold tracking-wide text-accent uppercase sm:text-xs">{vix.nombre}</p>
      <p className="font-mono text-base font-bold tabular-nums text-accent sm:flex-none">{vix.valor}</p>
    </div>
  );
}
