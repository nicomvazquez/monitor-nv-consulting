import type { FilaCotizacion } from "@/lib/types";
import { formatPercent, formatPrice } from "@/lib/format";
import { SimularEnCalcLink } from "./SimularEnCalcLink";

const COLUMNAS = ["Ticker", "Descripción", "Precio ARS", "Var. %", "", ""];

interface DolarLinkedTableProps {
  filas: FilaCotizacion[];
  onVerSensibilidad: (ticker: string, precioSucio: number) => void;
}

/** Universo acotado a los 3 tickers que Docta reconoce como `DOLLAR_LINKED` — ver auditoría del panel. */
export function DolarLinkedTable({ filas, onVerSensibilidad }: DolarLinkedTableProps) {
  if (filas.length === 0) {
    return <p className="text-sm text-muted-foreground">No hay datos para mostrar.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border/50">
      <table className="min-w-full divide-y divide-border/60 text-left text-xs sm:text-sm">
        <thead className="bg-card">
          <tr>
            {COLUMNAS.map((titulo, i) => (
              <th
                key={titulo + i}
                scope="col"
                className={
                  "px-2 py-1 sm:px-3 sm:py-2 text-[0.7rem] font-semibold uppercase tracking-wide text-accent " +
                  (i === 0 ? "max-sm:sticky max-sm:left-0 max-sm:z-10 max-sm:bg-card" : "text-right")
                }
              >
                {titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40">
          {filas.map((fila) => (
            <tr key={fila.simbolo} className="transition-colors hover:bg-accent/5">
              <td className="px-2 py-1 sm:px-3 sm:py-2 max-sm:sticky max-sm:left-0 max-sm:bg-background font-medium text-foreground">{fila.simbolo}</td>
              <td className="px-2 py-1 sm:px-3 sm:py-2 text-foreground/80">{fila.descripcion}</td>
              <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">
                {fila.ultimoPrecio !== null ? formatPrice(fila.ultimoPrecio) : "N/D"}
              </td>
              <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">
                {fila.variacionPorcentual !== null ? formatPercent(fila.variacionPorcentual) : "-"}
              </td>
              <td className="px-2 py-1 sm:px-3 sm:py-2 text-right">
                {fila.ultimoPrecio !== null && (
                  <button
                    type="button"
                    onClick={() => onVerSensibilidad(fila.simbolo, fila.ultimoPrecio as number)}
                    className="text-[0.7rem] font-medium text-muted-foreground transition-colors hover:text-accent"
                  >
                    Sensibilidad
                  </button>
                )}
              </td>
              <td className="px-2 py-1 sm:px-3 sm:py-2 text-right">
                <SimularEnCalcLink ticker={fila.simbolo} compacto />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
