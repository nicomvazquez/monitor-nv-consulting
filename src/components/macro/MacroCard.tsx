import { formatPrice } from "@/lib/format";
import type { BcraVariable } from "@/lib/bcra/types";

const formateadorFecha = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
});

export function formatValor({ unidadExpresion, moneda, ultValorInformado }: BcraVariable): string {
  if (unidadExpresion.toLowerCase().includes("porcentaje")) {
    return `${formatPrice(ultValorInformado)}%`;
  }
  // Valor de índice (ej. UVA): no es ni un porcentaje ni un monto en pesos/dólares.
  if (unidadExpresion.toLowerCase().includes("índice")) {
    return formatPrice(ultValorInformado);
  }
  const prefijo = moneda === "ME" ? "US$" : "$";
  // Espacio irrompible entre el número y la unidad: en una columna angosta,
  // un espacio normal ahí deja a la "M" sola colgando en su propia línea.
  return `${prefijo} ${formatPrice(ultValorInformado)} M`;
}

/**
 * Fila de una sola línea en pantallas `sm:` y más anchas (label + fecha
 * abreviada, truncados juntos, más el valor a la derecha). Más angosto (la
 * columna "Local" al lado de "Internacional" en mobile) pasa a dos líneas:
 * label arriba, valor abajo — si compiten por el mismo renglón, el valor le
 * come todo el ancho al label y encima el valor mismo queda apretado.
 * `title` en el contenedor recupera el texto completo si quedó truncado.
 */
export function MacroCard({ variable, zebra = false }: { variable: BcraVariable; zebra?: boolean }) {
  return (
    <div
      title={variable.descripcion.replace(/\.$/, "")}
      className={
        "flex flex-col gap-0.5 px-2 py-2 transition-colors hover:bg-accent/10 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-2.5 sm:py-2.5 " +
        (zebra ? "bg-white/[0.025]" : "")
      }
    >
      <p className="min-w-0 truncate text-[0.7rem] text-muted-foreground sm:text-xs">
        {variable.descripcion.replace(/\.$/, "")}
        <span className="text-muted-foreground/50"> · {formateadorFecha.format(new Date(variable.ultFechaInformada))}</span>
      </p>
      <p className="font-mono text-sm font-semibold tabular-nums text-foreground sm:flex-none">{formatValor(variable)}</p>
    </div>
  );
}
