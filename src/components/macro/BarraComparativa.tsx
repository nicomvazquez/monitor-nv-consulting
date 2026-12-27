export interface ItemComparativo {
  label: string;
  valor: number;
  destacado?: boolean;
}

/** Barras horizontales a escala común — para comparar ingresos (SMVM) contra canastas (CBA/CBT/líneas de pobreza-indigencia). */
export function BarraComparativa({ items, formatearValor }: { items: ItemComparativo[]; formatearValor: (valor: number) => string }) {
  if (items.length === 0) return null;
  const maximo = Math.max(...items.map((item) => item.valor));

  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="min-w-0 truncate text-muted-foreground">{item.label}</span>
            <span className="shrink-0 break-words font-mono font-semibold tabular-nums text-foreground">
              {formatearValor(item.valor)}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-border/60">
            <div
              className={"h-full rounded-full " + (item.destacado ? "bg-accent" : "bg-muted-foreground/40")}
              style={{ width: `${maximo > 0 ? (item.valor / maximo) * 100 : 0}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
