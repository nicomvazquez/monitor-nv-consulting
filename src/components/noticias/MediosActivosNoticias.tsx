/**
 * Reemplaza al "Calendario de Catalizadores Financieros" del pedido original: no hay en el repo
 * ninguna fuente real de agenda económica (fechas de licitaciones, IPC, REM, etc.) — inventar
 * fechas violaría la regla de no fabricar datos financieros. En su lugar, un panel honesto con
 * datos reales ya disponibles: qué medios más publicaron hoy.
 */
export function MediosActivosNoticias({ medios }: { medios: { medio: string; cantidad: number }[] }) {
  if (medios.length === 0) return null;
  const max = medios[0]?.cantidad || 1;

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/50 bg-card/40 p-3">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Medios más activos hoy</h3>
      <ul className="flex flex-col gap-1.5">
        {medios.map(({ medio, cantidad }) => (
          <li key={medio} className="flex items-center gap-2 text-xs">
            <span className="w-24 flex-none truncate text-muted-foreground">{medio}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border/40">
              <div className="h-full rounded-full bg-accent/60" style={{ width: `${(cantidad / max) * 100}%` }} />
            </div>
            <span className="w-4 flex-none text-right font-mono tabular-nums text-muted-foreground">{cantidad}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
