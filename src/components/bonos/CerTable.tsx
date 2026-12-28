import type { FilaCer } from "@/lib/bonos/cer";
import { formatPercent, formatPrice } from "@/lib/format";
import { CeldaEstadoDato } from "./CeldaEstadoDato";
import { SimularEnCalcLink } from "./SimularEnCalcLink";

const COLUMNAS = ["Ticker", "Descripción", "Precio ARS", "Var. %", "Próx. pago", "TIR real", ""];

function fechaAr(iso: string): string {
  const [anio, mes, dia] = iso.split("-");
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : iso;
}

function proximoPagoDe(fila: FilaCer): string {
  if (!fila.catalogo) return "-";
  const hoy = new Date().toISOString().slice(0, 10);
  const proximaAmortizacion = fila.catalogo.pagosAmortizacion.find((p) => p.fecha >= hoy);
  if (!proximaAmortizacion) return "Vencido";
  return `${fechaAr(proximaAmortizacion.fecha)} (${proximaAmortizacion.porcentaje}%)`;
}

export function CerTable({ filas }: { filas: FilaCer[] }) {
  if (filas.length === 0) {
    return <p className="text-sm text-muted-foreground">No hay datos para mostrar.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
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
            {filas.map((fila) => (
              <tr key={fila.ticker} className="transition-colors hover:bg-accent/5">
                <td className="px-2 py-1 sm:px-3 sm:py-2 max-sm:sticky max-sm:left-0 max-sm:bg-background font-medium text-foreground">
                  {fila.ticker}
                  {fila.esDualTamar && (
                    <span className="ml-1.5 rounded-full border border-amber-500/40 px-1.5 py-0.5 text-[0.6rem] font-normal text-amber-300" title="Paga el máximo entre una fórmula CER y una TAMAR — no es un BONCER puro, no se incluye en la curva.">
                      dual TAMAR
                    </span>
                  )}
                </td>
                <td className="px-2 py-1 sm:px-3 sm:py-2 text-foreground/80">{fila.descripcion}</td>
                <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">
                  <CeldaEstadoDato dato={fila.precio} formatear={formatPrice} />
                </td>
                <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">
                  {fila.variacionPorcentual !== null ? formatPercent(fila.variacionPorcentual) : "-"}
                </td>
                <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono tabular-nums text-foreground/90">{proximoPagoDe(fila)}</td>
                <td className="px-2 py-1 sm:px-3 sm:py-2 text-right font-mono font-semibold tabular-nums text-accent">
                  <CeldaEstadoDato dato={fila.tirReal} formatear={(v) => `${formatPrice(v)}%`} />
                </td>
                <td className="px-2 py-1 sm:px-3 sm:py-2 text-right">
                  {/* Docta (la fuente del cronograma que usa la Calculadora) conoce este bono por su propio ticker, distinto del de IOL cuando hay catálogo cargado (ej. DIP0 en IOL es DICP en Docta). */}
                  <SimularEnCalcLink ticker={fila.catalogo?.ticker ?? fila.ticker} compacto />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[0.7rem] text-muted-foreground">
        N/D en TIR real: falta verificar el valor técnico de emisión (CER base) contra una fuente oficial — el cronograma de pagos sí está
        cargado para DICP, PARP y TZXM7. Los marcados &ldquo;dual TAMAR&rdquo; pagan el máximo entre una fórmula CER y una TAMAR futura, no
        un cronograma CER determinístico.
      </p>
    </div>
  );
}
