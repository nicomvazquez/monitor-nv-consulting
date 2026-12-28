import { VariacionBadge } from "@/components/cotizaciones/VariacionBadge";
import { formatPrice, formatVolumen } from "@/lib/format";
import type { IndicadoresTecnicos } from "@/lib/iol/equityAnalytics";
import type { ComparadorCripto } from "@/lib/cripto/peersCripto";
import { BloqueTecnicoCripto } from "./BloqueTecnicoCripto";

function FilaMedia({ etiqueta, valor, distanciaPct }: { etiqueta: string; valor: number | null; distanciaPct: number | null }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border/30 py-1.5 last:border-b-0">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
        <span className="text-foreground">{valor != null ? formatPrice(valor) : "-"}</span>
        {distanciaPct != null && (
          <span className={distanciaPct >= 0 ? "text-emerald-400" : "text-red-400"}>
            ({distanciaPct >= 0 ? "+" : ""}
            {distanciaPct.toFixed(1)}%)
          </span>
        )}
      </div>
    </div>
  );
}

/** Pestaña "Técnico & Peers": medias móviles (igual formato que acciones) + el bloque de momentum/confluencia + una tabla de pares de la misma categoría cripto (L1/L2/DeFi/AI/RWA/Meme), análoga al "Comparador sectorial" de acciones. */
export function TabTecnicoPeersCripto({
  tecnicos,
  sma50,
  sma200,
  ultimoPrecio,
  comparador,
}: {
  tecnicos: IndicadoresTecnicos | null;
  sma50: number | null;
  sma200: number | null;
  ultimoPrecio: number;
  comparador: ComparadorCripto | null;
}) {
  const distancia = (valor: number | null) => (valor != null && ultimoPrecio ? ((ultimoPrecio - valor) / valor) * 100 : null);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">Medias móviles</h3>
          <div className="rounded-xl border border-border/60 bg-card/40 px-3">
            <FilaMedia etiqueta="EMA 20" valor={tecnicos?.ema20 ?? null} distanciaPct={tecnicos?.distanciaEma20 ?? null} />
            <FilaMedia etiqueta="EMA 50" valor={tecnicos?.ema50 ?? null} distanciaPct={tecnicos?.distanciaEma50 ?? null} />
            <FilaMedia etiqueta="EMA 200" valor={tecnicos?.ema200 ?? null} distanciaPct={tecnicos?.distanciaEma200 ?? null} />
            <FilaMedia etiqueta="SMA 50" valor={sma50} distanciaPct={distancia(sma50)} />
            <FilaMedia etiqueta="SMA 200" valor={sma200} distanciaPct={distancia(sma200)} />
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">Momentum, volatilidad y confluencia</h3>
          <BloqueTecnicoCripto tecnicos={tecnicos} />
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Peers ({comparador?.categoria ?? "misma categoría"})</h3>
        {comparador ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-border/60 text-left text-[0.65rem] uppercase tracking-wide text-muted-foreground">
                  <th className="py-1.5 pr-3 font-medium">Símbolo</th>
                  <th className="py-1.5 pr-3 font-medium">Precio</th>
                  <th className="py-1.5 pr-3 font-medium">Var. 24h</th>
                  <th className="py-1.5 font-medium">Market cap</th>
                </tr>
              </thead>
              <tbody>
                {comparador.pares.map((peer) => (
                  <tr key={peer.simbolo} className="border-b border-border/30 last:border-b-0">
                    <td className="py-1.5 pr-3 font-medium text-foreground">
                      {peer.simbolo}
                      <span className="ml-1.5 font-normal text-muted-foreground">{peer.nombre}</span>
                    </td>
                    <td className="py-1.5 pr-3 font-mono tabular-nums text-foreground">{peer.precioUsd != null ? `US$ ${formatPrice(peer.precioUsd)}` : "N/D"}</td>
                    <td className="py-1.5 pr-3">
                      <VariacionBadge variacion={peer.variacion24hPct} />
                    </td>
                    <td className="py-1.5 font-mono tabular-nums text-foreground">{peer.marketCapUsd != null ? `US$ ${formatVolumen(peer.marketCapUsd)}` : "N/D"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No hay pares de la misma categoría disponibles entre las 30 monedas de este panel.</p>
        )}
      </div>
    </div>
  );
}
