"use client";

/** Selector de pestañas genérico — un solo lugar para el estilo del tab-bar, reusado por el panel de herramientas y las pestañas temáticas de la ficha de acción. */
export function TabsSimples<T extends string>({
  opciones,
  valor,
  onCambiar,
}: {
  opciones: { valor: T; etiqueta: string }[];
  valor: T;
  onCambiar: (valor: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-card/40 p-1">
      {opciones.map((opcion) => (
        <button
          key={opcion.valor}
          type="button"
          onClick={() => onCambiar(opcion.valor)}
          className={`min-h-8 rounded-md px-3 text-xs font-medium transition-colors ${
            valor === opcion.valor ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {opcion.etiqueta}
        </button>
      ))}
    </div>
  );
}
