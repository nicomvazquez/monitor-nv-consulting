import type { EstadoDato } from "@/lib/cripto/estado";

/** Mismo criterio que `components/bonos/CeldaEstadoDato.tsx`: nunca se muestra un número sin pasar por el estado de su dato. */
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
