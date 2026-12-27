import { MiniSparkline } from "@/components/ui/MiniSparkline";

/** Tarjeta de la franja ejecutiva de KPIs: valor vigente + frecuencia/fecha + delta + sparkline + "¿Qué mide?" (colapsable desde el header del panel). */
export function TarjetaAncla({
  label,
  value,
  fecha,
  frecuencia,
  delta,
  sufijoDelta,
  sparklinePuntos,
  descripcionCorta,
  mostrarGuia,
}: {
  label: string;
  value: string;
  fecha: string;
  frecuencia: string;
  /** `null`: no hay suficiente historial para calcular variación. */
  delta: number | null;
  sufijoDelta: string;
  sparklinePuntos: number[];
  descripcionCorta?: string;
  mostrarGuia: boolean;
}) {
  const positivo = (delta ?? 0) >= 0;

  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-card/40 p-3 transition-colors hover:border-accent/25">
      <div className="flex items-start justify-between gap-2">
        <p className="truncate text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground" title={label}>
          {label}
        </p>
        <span className="flex-none rounded-full border border-border/60 px-1.5 py-0.5 text-[0.6rem] text-muted-foreground/70">
          {frecuencia}
        </span>
      </div>

      <p className="break-words font-mono text-xl font-bold tabular-nums text-foreground">{value}</p>

      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[0.7rem]">
        <span className="text-muted-foreground/60">{fecha}</span>
        {delta !== null && (
          <span className={"font-mono font-medium tabular-nums " + (positivo ? "text-emerald-400" : "text-red-400")}>
            {positivo ? "+" : ""}
            {delta.toFixed(2)}
            {sufijoDelta}
          </span>
        )}
      </div>

      {sparklinePuntos.length > 1 && <MiniSparkline puntos={sparklinePuntos} positivo={positivo} />}

      {mostrarGuia && descripcionCorta && <p className="text-[0.7rem] leading-snug text-muted-foreground">{descripcionCorta}</p>}
    </div>
  );
}
