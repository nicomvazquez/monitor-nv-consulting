import { OPCIONES_RANGO, type RangoTiempo } from "@/lib/macro/rango";

export type BaseValuacion = "nominal" | "usd";

const OPCIONES_VALUACION: { valor: BaseValuacion; etiqueta: string }[] = [
  { valor: "nominal", etiqueta: "ARS Nominales" },
  { valor: "usd", etiqueta: "USD" },
];

/**
 * Controles globales del panel — estado dueño de `MacroLocalPanel` (no acá
 * adentro), porque la franja de KPIs, los gráficos y la columna de ingresos
 * necesitan el mismo `rango`/`valuacion` a la vez.
 */
export function PanelMacroHeader({
  rango,
  onRangoChange,
  valuacion,
  onValuacionChange,
  guiaDidactica,
  onGuiaDidacticaChange,
  actualizadoAl,
}: {
  rango: RangoTiempo;
  onRangoChange: (rango: RangoTiempo) => void;
  /** Ausente (como en el panel Internacional, sin noción de pesos/dólares): no se muestra el selector. */
  valuacion?: BaseValuacion;
  onValuacionChange?: (valuacion: BaseValuacion) => void;
  guiaDidactica: boolean;
  onGuiaDidacticaChange: (valor: boolean) => void;
  actualizadoAl: string;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card/40 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex gap-1 rounded-lg border border-border bg-background/40 p-1">
          {OPCIONES_RANGO.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              onClick={() => onRangoChange(opcion.valor)}
              className={
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors " +
                (rango === opcion.valor ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground")
              }
            >
              {opcion.etiqueta}
            </button>
          ))}
        </div>

        {valuacion && onValuacionChange && (
          <div className="inline-flex gap-1 rounded-lg border border-border bg-background/40 p-1">
            {OPCIONES_VALUACION.map((opcion) => (
              <button
                key={opcion.valor}
                type="button"
                onClick={() => onValuacionChange(opcion.valor)}
                className={
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors " +
                  (valuacion === opcion.valor ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground")
                }
                title="Afecta solo a la columna de Ingresos y pobreza"
              >
                {opcion.etiqueta}
              </button>
            ))}
          </div>
        )}

        <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/40 px-2.5 py-1.5 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={guiaDidactica}
            onChange={(evento) => onGuiaDidacticaChange(evento.target.checked)}
            className="size-3.5 accent-accent"
          />
          Guía didáctica
        </label>
      </div>

      <p className="text-[0.7rem] text-muted-foreground/70">Actualizado al {actualizadoAl}</p>
    </div>
  );
}
