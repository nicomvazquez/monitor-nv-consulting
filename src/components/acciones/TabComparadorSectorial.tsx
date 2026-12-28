import { VariacionBadge } from "@/components/cotizaciones/VariacionBadge";
import { formatPrice, formatVolumen } from "@/lib/format";
import { formatearRecomendacion } from "@/lib/yahoofinance/stockDetailAnalytics";
import type { ComparadorSectorial } from "@/lib/acciones/peersSectoriales";

/** Pestaña "Comparador sectorial": pares reales del mismo sector (`sectorDe`), con precio/variación en vivo de IOL + market cap/P-E de Yahoo. Si algún campo de Yahoo no está disponible para un par, se muestra N/D en vez de inventarlo. */
export function TabComparadorSectorial({ comparador, mensajeVacio }: { comparador: ComparadorSectorial | null; mensajeVacio?: string }) {
  if (!comparador) {
    return <p className="text-sm text-muted-foreground">{mensajeVacio ?? "No hay pares del mismo sector disponibles para comparar este instrumento."}</p>;
  }

  const prefijoMonto = comparador.monedaFundamentals === "USD" ? "US$" : "$";

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground">
        Sector: {comparador.sector}
        {comparador.monedaFundamentals === "USD" && " · Market cap y P/E de la empresa real detrás de cada CEDEAR, en dólares"}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border/60 text-left text-[0.65rem] uppercase tracking-wide text-muted-foreground">
              <th className="py-1.5 pr-3 font-medium">Símbolo</th>
              <th className="py-1.5 pr-3 font-medium">Precio</th>
              <th className="py-1.5 pr-3 font-medium">Var. %</th>
              <th className="py-1.5 pr-3 font-medium">Market cap</th>
              <th className="py-1.5 pr-3 font-medium">P/E</th>
              <th className="py-1.5 font-medium">Recomendación</th>
            </tr>
          </thead>
          <tbody>
            {comparador.pares.map((peer) => (
              <tr key={peer.simbolo} className="border-b border-border/30 last:border-b-0">
                <td className="py-1.5 pr-3 font-medium text-foreground">
                  {peer.simbolo}
                  <span className="ml-1.5 font-normal text-muted-foreground">{peer.descripcion}</span>
                </td>
                <td className="py-1.5 pr-3 font-mono tabular-nums text-foreground">{formatPrice(peer.precioArs)}</td>
                <td className="py-1.5 pr-3">
                  <VariacionBadge variacion={peer.variacionPorcentual} />
                </td>
                <td className="py-1.5 pr-3 font-mono tabular-nums text-foreground">{peer.marketCap != null ? `${prefijoMonto}${formatVolumen(peer.marketCap)}` : "N/D"}</td>
                <td className="py-1.5 pr-3 font-mono tabular-nums text-foreground">{peer.trailingPE != null ? peer.trailingPE.toFixed(1) : "N/D"}</td>
                <td className="py-1.5 text-muted-foreground">{formatearRecomendacion(peer.recommendationKey)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
