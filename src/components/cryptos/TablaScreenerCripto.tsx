"use client";

import { CaretDown, CaretUp, Star } from "@phosphor-icons/react/dist/ssr";
import { VariacionBadge } from "@/components/cotizaciones/VariacionBadge";
import { MiniSparkline } from "@/components/ui/MiniSparkline";
import { formatPercent, formatPrice, formatTasa, formatVolumen } from "@/lib/format";
import {
  calcularFdvMcapRatio,
  UMBRAL_ALERTA_FDV_MCAP,
  type ColumnaOrdenCripto,
  type ConfigOrdenCripto,
  type FilaScreenerCripto,
  type VistaScreenerCripto,
} from "@/lib/cripto/screenerAnalytics";

function Sparkline({ puntos }: { puntos: number[] | null }) {
  if (!puntos || puntos.length < 2) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="h-5 w-16">
      <MiniSparkline puntos={puntos} positivo={puntos[puntos.length - 1] >= puntos[0]} />
    </div>
  );
}

function Th({
  children,
  derecha = false,
  sticky = false,
  columna,
  config,
  onOrdenar,
}: {
  children: React.ReactNode;
  derecha?: boolean;
  sticky?: boolean;
  columna?: ColumnaOrdenCripto;
  config: ConfigOrdenCripto;
  onOrdenar: (c: ColumnaOrdenCripto) => void;
}) {
  const activa = columna && config.columna === columna;
  return (
    <th
      scope="col"
      className={`whitespace-nowrap px-2.5 py-1.5 max-sm:px-2 max-sm:py-1 text-[0.7rem] font-semibold tracking-wide text-accent uppercase ${derecha ? "text-right" : "text-left"} ${sticky ? "sticky left-0 z-10 bg-card" : ""}`}
    >
      {columna ? (
        <button type="button" onClick={() => onOrdenar(columna)} className={`inline-flex items-center gap-0.5 transition-colors hover:text-foreground ${derecha ? "flex-row-reverse" : ""}`}>
          {children}
          {activa && (config.direccion === "asc" ? <CaretUp size={10} weight="bold" /> : <CaretDown size={10} weight="bold" />)}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

function Td({ children, derecha = false, muted = false, sticky = false }: { children: React.ReactNode; derecha?: boolean; muted?: boolean; sticky?: boolean }) {
  return (
    <td
      className={`whitespace-nowrap px-2.5 py-1.5 max-sm:px-2 max-sm:py-1 font-mono tabular-nums ${derecha ? "text-right " : ""}${muted ? "text-muted-foreground" : "text-foreground/90"} ${sticky ? "sticky left-0 z-10 bg-card" : ""}`}
    >
      {children}
    </td>
  );
}

function celdaNumero(valor: number | null, formatear: (v: number) => string) {
  return valor != null ? formatear(valor) : <span className="text-muted-foreground">—</span>;
}

/** Screener de `/criptomonedas`: columnas dinámicas según la vista (On-Chain/Técnico/Tokenomics), sorting por columna, "—" honesto cuando falta el dato. */
export function TablaScreenerCripto({
  filas,
  vista,
  config,
  onOrdenar,
  favoritos,
  onAlternarFavorito,
  onAbrirDetalle,
}: {
  filas: FilaScreenerCripto[];
  vista: VistaScreenerCripto;
  config: ConfigOrdenCripto;
  onOrdenar: (columna: ColumnaOrdenCripto) => void;
  favoritos: Set<string>;
  onAlternarFavorito: (simbolo: string) => void;
  /** Abre el drawer de detalle (igual que en acciones) en vez de navegar a otra página — así no se pierde el scroll ni los filtros activos. */
  onAbrirDetalle: (fila: FilaScreenerCripto) => void;
}) {
  if (filas.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-border/50 px-3 py-8 max-sm:px-2.5 max-sm:py-6">
        <p className="text-sm text-muted-foreground">No hay monedas que coincidan con el filtro.</p>
      </div>
    );
  }

  const th = (columna: ColumnaOrdenCripto | undefined, derecha: boolean, children: React.ReactNode) => (
    <Th columna={columna} derecha={derecha} config={config} onOrdenar={onOrdenar}>
      {children}
    </Th>
  );

  return (
    <div className="scrollbar-accent overflow-x-auto rounded-lg border border-border/50">
      <table className="min-w-full divide-y divide-border/50 text-left text-xs sm:text-sm">
        <thead className="sticky top-0 z-20 bg-card">
          <tr>
            <th scope="col" className="w-8 px-2 py-1.5" aria-label="Favorita" />
            <Th columna="simbolo" config={config} onOrdenar={onOrdenar} sticky>
              Activo
            </Th>
            {th("precio", true, "Precio")}
            {th("variacion24h", true, "Var 24h")}
            {vista === "onchain" && (
              <>
                {th("variacion7d", true, "Var 7D")}
                {th("marketCap", true, "Market Cap")}
                {th("tvl", true, "TVL")}
                {th("fees24h", true, "Fees 24h")}
                {th("fdvMcap", true, "FDV/MCap")}
                <th scope="col" className="px-2.5 py-1.5 text-right text-[0.7rem] font-semibold uppercase text-accent">
                  Tendencia 7D
                </th>
              </>
            )}
            {vista === "tecnico" && (
              <>
                {th("rsi14", true, "RSI(14)")}
                {th("distEma20", true, "Dist. EMA20")}
                {th("distEma50", true, "Dist. EMA50")}
                {th("distEma200", true, "Dist. EMA200")}
                {th("atrPorcentual", true, "ATR%")}
                {th("rvol", true, "RVOL")}
                {th("drawdown", true, "Drawdown")}
                {th("fundingRate", true, "Funding")}
                {th("oiUsd", true, "Open Interest")}
              </>
            )}
            {vista === "tokenomics" && (
              <>
                {th("circulantePct", true, "Circulante %")}
                {th("marketCap", true, "Market Cap")}
                {th(undefined, true, "FDV")}
                {th("fdvMcap", true, "FDV/MCap")}
                <th scope="col" className="px-2.5 py-1.5 text-right text-[0.7rem] font-semibold uppercase text-accent">
                  Próx. unlock
                </th>
              </>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40">
          {filas.map((fila) => {
            const fdvMcap = calcularFdvMcapRatio(fila.onChain.fdvUsd, fila.onChain.marketCapUsd);
            const alertaFdv = fdvMcap != null && fdvMcap > UMBRAL_ALERTA_FDV_MCAP;
            return (
              <tr key={fila.simbolo} className="cursor-pointer transition-colors hover:bg-accent/5" onClick={() => onAbrirDetalle(fila)}>
                <td className="px-2 py-1.5">
                  <button
                    type="button"
                    onClick={(evento) => {
                      evento.stopPropagation();
                      onAlternarFavorito(fila.simbolo);
                    }}
                    aria-label={favoritos.has(fila.simbolo) ? "Quitar de favoritas" : "Agregar a favoritas"}
                    className="text-muted-foreground transition-colors hover:text-amber-400"
                  >
                    <Star size={14} weight={favoritos.has(fila.simbolo) ? "fill" : "regular"} className={favoritos.has(fila.simbolo) ? "text-amber-400" : ""} />
                  </button>
                </td>
                <Td sticky>
                  <span className="font-sans font-semibold text-foreground">{fila.simbolo}</span>
                  <span className="ml-1.5 font-sans text-[0.7rem] text-muted-foreground">{fila.nombre}</span>
                </Td>
                <Td derecha>{fila.precioUsd != null ? formatPrice(fila.precioUsd) : "—"}</Td>
                <Td derecha>
                  <VariacionBadge variacion={fila.variacion24hPct} />
                </Td>
                {vista === "onchain" && (
                  <>
                    <Td derecha muted>{celdaNumero(fila.variacion7dPct, formatPercent)}</Td>
                    <Td derecha muted>{celdaNumero(fila.onChain.marketCapUsd, formatVolumen)}</Td>
                    <Td derecha muted>{celdaNumero(fila.onChain.tvlUsd, formatVolumen)}</Td>
                    <Td derecha muted>{celdaNumero(fila.onChain.fees24hUsd, formatVolumen)}</Td>
                    <Td derecha>
                      {fdvMcap != null ? (
                        <span className={alertaFdv ? "rounded border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-amber-400" : ""}>{fdvMcap.toFixed(2)}x</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </Td>
                    <Td derecha>
                      <div className="flex justify-end">
                        <Sparkline puntos={fila.onChain.sparkline7d} />
                      </div>
                    </Td>
                  </>
                )}
                {vista === "tecnico" && (
                  <>
                    <Td derecha muted>{celdaNumero(fila.tecnico.rsi14, (v) => v.toFixed(1))}</Td>
                    <Td derecha muted>{celdaNumero(fila.tecnico.distEma20Pct, formatPercent)}</Td>
                    <Td derecha muted>{celdaNumero(fila.tecnico.distEma50Pct, formatPercent)}</Td>
                    <Td derecha muted>{celdaNumero(fila.tecnico.distEma200Pct, formatPercent)}</Td>
                    <Td derecha muted>{celdaNumero(fila.tecnico.atrPorcentual, formatTasa)}</Td>
                    <Td derecha muted>{celdaNumero(fila.tecnico.rvol, (v) => `${v.toFixed(2)}x`)}</Td>
                    <Td derecha muted>{celdaNumero(fila.tecnico.drawdownPct, formatPercent)}</Td>
                    <Td derecha muted>{celdaNumero(fila.derivados.fundingRatePct, (v) => `${v >= 0 ? "+" : ""}${v.toFixed(4)}%`)}</Td>
                    <Td derecha muted>{celdaNumero(fila.derivados.oiUsd, formatVolumen)}</Td>
                  </>
                )}
                {vista === "tokenomics" && (
                  <>
                    <Td derecha muted>{celdaNumero(fila.tokenomics.circulantePct, formatTasa)}</Td>
                    <Td derecha muted>{celdaNumero(fila.onChain.marketCapUsd, formatVolumen)}</Td>
                    <Td derecha muted>{celdaNumero(fila.onChain.fdvUsd, formatVolumen)}</Td>
                    <Td derecha>
                      {fdvMcap != null ? (
                        <span className={alertaFdv ? "rounded border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-amber-400" : ""}>{fdvMcap.toFixed(2)}x</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </Td>
                    <Td derecha muted>—</Td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
