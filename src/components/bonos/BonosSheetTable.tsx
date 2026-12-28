import { Fragment } from "react";
import type { BonoFila } from "@/lib/googlesheets/types";
import { formatPrice } from "@/lib/format";
import { SimularEnCalcLink } from "./SimularEnCalcLink";

const COLUMNAS = [
  "Ticker",
  "Precio USD",
  "TIR",
  "Próx. pago",
  "Días",
  "Valor pago",
  "Duration",
  "Dur. mod.",
  "Convexidad",
  "",
];

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function celda(valor: number | null, sufijo = ""): string {
  return valor !== null ? `${formatPrice(valor)}${sufijo}` : "-";
}

interface BonosSheetTableProps {
  filas: BonoFila[];
  /** Abre el drawer de sensibilidad (paridad, current yield, matriz ±200/±400pb) con el precio de esta fila. Omitido en tablas que no lo necesitan (ej. el reporte PDF reusa el mismo tipo de fila en otro contexto). */
  onVerSensibilidad?: (ticker: string, precioSucio: number) => void;
}

export function BonosSheetTable({ filas, onVerSensibilidad }: BonosSheetTableProps) {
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
                key={titulo}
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
          {filas.map((fila, index) => {
            const esNuevaSeccion = index === 0 || filas[index - 1].seccion !== fila.seccion;
            return (
              <Fragment key={fila.ticker}>
                {esNuevaSeccion && fila.seccion && (
                  <tr className="bg-card">
                    <td
                      colSpan={COLUMNAS.length}
                      className="px-2 py-1.5 sm:px-3 text-[0.7rem] font-semibold uppercase tracking-wide text-accent"
                    >
                      {capitalizar(fila.seccion)}
                    </td>
                  </tr>
                )}
                <tr className="transition-colors hover:bg-accent/5">
                  <td className="px-2 py-1 sm:px-3 sm:py-2 max-sm:sticky max-sm:left-0 max-sm:bg-background font-medium text-foreground">{fila.ticker}</td>
                  <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">
                    {celda(fila.precioUsd)}
                  </td>
                  <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono font-semibold tabular-nums text-accent">
                    {celda(fila.tir, "%")}
                  </td>
                  <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">
                    {fila.proximoPago || "-"}
                  </td>
                  <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">
                    {fila.diasAlProximoPago ?? "-"}
                  </td>
                  <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono font-semibold tabular-nums text-accent">
                    {celda(fila.valorPago)}
                  </td>
                  <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">
                    {celda(fila.duration)}
                  </td>
                  <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">
                    {celda(fila.durationModificada)}
                  </td>
                  <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">
                    {celda(fila.convexidad)}
                  </td>
                  <td className="px-2 py-1 sm:px-3 sm:py-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {onVerSensibilidad && fila.precioUsd !== null && (
                        <button
                          type="button"
                          onClick={() => onVerSensibilidad(fila.ticker, fila.precioUsd as number)}
                          className="text-[0.7rem] font-medium text-muted-foreground transition-colors hover:text-accent"
                        >
                          Sensibilidad
                        </button>
                      )}
                      <SimularEnCalcLink ticker={fila.ticker} compacto />
                    </div>
                  </td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
