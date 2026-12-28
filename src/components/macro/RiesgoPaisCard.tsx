import type { RiesgoPais } from "@/lib/argentinadatos/types";

/** `fecha` es solo calendario ("YYYY-MM-DD", sin hora): reformatear como texto
 * evita el corrimiento de un día que da pasar por `Date` + timezone. */
function formatFecha(fechaISO: string): string {
  const [anio, mes, dia] = fechaISO.split("-");
  return `${dia}/${mes}/${anio}`;
}

/** Fila destacada (fondo acento): una sola línea de `sm:` para arriba, label arriba / valor abajo más angosto (mismo criterio que `MacroCard`). */
export function RiesgoPaisCard({ riesgoPais }: { riesgoPais: RiesgoPais }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg bg-accent/10 px-2 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-2.5 sm:py-2.5">
      <p className="min-w-0 truncate text-[0.7rem] font-semibold tracking-wide text-accent uppercase sm:text-xs">
        Riesgo país <span className="font-normal text-accent/60 normal-case">· Al {formatFecha(riesgoPais.fecha)}</span>
      </p>
      <p className="font-mono text-base font-bold tabular-nums text-accent sm:flex-none">
        {riesgoPais.valor.toLocaleString("es-AR")} <span className="text-xs font-medium">pb</span>
      </p>
    </div>
  );
}
