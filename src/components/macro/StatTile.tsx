/** Tarjeta de un solo indicador: label, valor grande y fecha chica — la unidad de la grilla de `MacroLocalPanel`. `destacado` la usa Riesgo país como tarjeta ancha de apertura. */
export function StatTile({
  label,
  tituloCompleto,
  value,
  fecha,
  destacado = false,
}: {
  label: string;
  /** Texto del `title` (tooltip) cuando difiere del label mostrado — por ejemplo, la descripción completa detrás de un label acortado a mano. */
  tituloCompleto?: string;
  value: string;
  fecha?: string;
  destacado?: boolean;
}) {
  /** Los montos largos (agregados monetarios en millones) no entran en una tarjeta angosta al tamaño normal — se achican antes de partirse en una línea nueva. */
  const tamanioValor = destacado ? "text-2xl" : value.length > 14 ? "text-sm sm:text-base" : "text-base sm:text-lg";

  return (
    <div
      className={
        "flex min-w-0 flex-col gap-1 rounded-xl border px-3 py-2.5 transition-colors " +
        (destacado ? "border-accent/30 bg-accent/10" : "border-border bg-card/40 hover:border-accent/25")
      }
    >
      <p
        className="truncate text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground"
        title={tituloCompleto ?? label}
      >
        {label}
      </p>
      <p className={"break-words font-mono font-bold tabular-nums " + tamanioValor + (destacado ? " text-accent" : " text-foreground")}>
        {value}
      </p>
      {fecha && <p className="text-[0.65rem] text-muted-foreground/60">{fecha}</p>}
    </div>
  );
}
