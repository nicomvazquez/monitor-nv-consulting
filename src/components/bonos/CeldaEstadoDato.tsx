import type { EstadoDato } from "@/lib/bonos/estado";

/**
 * Celda que respeta el estado del dato en vez de mostrar siempre un número:
 * "missing"/"error" muestran "N/D" (con el motivo en el título, si hay uno);
 * "partial"/"stale" muestran el valor igual pero con un asterisco y el motivo
 * en el título, para que se note que es una aproximación sin ocultarla.
 */
export function CeldaEstadoDato<T>({ dato, formatear }: { dato: EstadoDato<T>; formatear: (valor: T) => string }) {
  if (dato.estado === "missing" || dato.estado === "error") {
    return (
      <span className="text-muted-foreground/50" title={dato.detalle ?? "Sin dato disponible."}>
        N/D
      </span>
    );
  }

  const aproximado = dato.estado === "partial" || dato.estado === "stale";
  return (
    <span title={aproximado ? dato.detalle : undefined}>
      {formatear(dato.valor)}
      {aproximado && <span className="text-accent/70">*</span>}
    </span>
  );
}
