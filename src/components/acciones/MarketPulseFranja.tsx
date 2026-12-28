"use client";

import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import {
  calcularBreadth,
  calcularConcentracionActividad,
  calcularLiquidezTotal,
  calcularTopMovers,
  type ProxyPanelLider,
} from "@/lib/iol/equityAnalytics";
import type { AccionCompleta } from "@/lib/iol/types";
import { formatMontoSegunMoneda, formatMontoSegunMonedaDesdeUsd, type Moneda } from "@/lib/iol/moneda";
import { formatPercent, formatVolumen } from "@/lib/format";
import { MiniSparkline } from "@/components/ui/MiniSparkline";
import { VariacionBadge } from "@/components/cotizaciones/VariacionBadge";
import type { FilaCotizacion } from "@/lib/types";

function Tarjeta({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[140px] flex-col gap-2 rounded-xl border border-border bg-card/40 px-3 py-2.5 transition-colors hover:border-accent/25">
      {children}
    </div>
  );
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return <p className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">{children}</p>;
}

function TarjetaIndice({
  nombreIndice,
  monedaNativa,
  indice,
  historicoIndice,
  etiquetaProxy,
  proxy,
  moneda,
  ccl,
}: {
  nombreIndice: string;
  /** En qué moneda viene nativamente `indice.ultimoPrecio` — el Merval cotiza en pesos, el S&P 500 en dólares, así que la conversión ARS↔USD CCL va en sentido contrario para cada uno. */
  monedaNativa: "ARS" | "USD";
  indice: FilaCotizacion | null;
  historicoIndice: PuntoHistoricoBcra[];
  etiquetaProxy: string;
  proxy: ProxyPanelLider;
  moneda: Moneda;
  ccl: number | null;
}) {
  const puntos = historicoIndice.map((punto) => punto.valor);
  const variacion = indice?.variacionPorcentual ?? null;
  const formatear = monedaNativa === "ARS" ? formatMontoSegunMoneda : formatMontoSegunMonedaDesdeUsd;

  return (
    <Tarjeta>
      <div className="flex items-start justify-between gap-2">
        <Etiqueta>{nombreIndice}</Etiqueta>
        <VariacionBadge variacion={variacion} />
      </div>
      {indice ? (
        <p className="font-mono text-lg font-bold tabular-nums text-foreground">{formatear(indice.ultimoPrecio, moneda, ccl)}</p>
      ) : (
        <p className="text-sm text-muted-foreground">Sin dato</p>
      )}
      {puntos.length >= 2 && <MiniSparkline puntos={puntos} positivo={(variacion ?? 0) >= 0} />}
      {proxy.variacionPonderada != null && (
        <p className="mt-auto text-[0.65rem] text-muted-foreground/70" title="Promedio de variaciones del panel, ponderado por cantidad de operaciones del día — no es el índice en sí, es una lectura de sentimiento del panel.">
          {etiquetaProxy}: {formatPercent(proxy.variacionPonderada)}
        </p>
      )}
    </Tarjeta>
  );
}

function TarjetaBreadth({ universo, nombreUniverso }: { universo: AccionCompleta[]; nombreUniverso: string }) {
  const breadth = calcularBreadth(universo);
  const { subas, bajas, sinCambios, total, ratioAlcistaBajista } = breadth;
  const porcentaje = (cantidad: number) => (total > 0 ? (cantidad / total) * 100 : 0);

  return (
    <Tarjeta>
      <Etiqueta>Amplitud — {nombreUniverso}</Etiqueta>
      {total === 0 ? (
        <p className="text-sm text-muted-foreground">Sin datos</p>
      ) : (
        <>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/5" role="img" aria-label={`${subas} subas, ${sinCambios} sin cambios, ${bajas} bajas de ${total}`}>
            {subas > 0 && <div style={{ width: `${porcentaje(subas)}%` }} className="bg-emerald-400" />}
            {sinCambios > 0 && <div style={{ width: `${porcentaje(sinCambios)}%` }} className="bg-white/20" />}
            {bajas > 0 && <div style={{ width: `${porcentaje(bajas)}%` }} className="bg-red-400" />}
          </div>
          <div className="flex justify-between font-mono text-[0.68rem] tabular-nums">
            <span className="text-emerald-400">{subas} subas</span>
            <span className="text-muted-foreground">{sinCambios} iguales</span>
            <span className="text-red-400">{bajas} bajas</span>
          </div>
          <p className="mt-auto text-[0.65rem] text-muted-foreground/70">
            {ratioAlcistaBajista != null ? `Ratio alcistas/bajistas: ${ratioAlcistaBajista.toFixed(2)}` : "Sin bajas para armar el ratio"} · {total} títulos
          </p>
        </>
      )}
    </Tarjeta>
  );
}

function ListaMovers({
  titulo,
  items,
  color,
  onSeleccionarSimbolo,
}: {
  titulo: string;
  items: AccionCompleta[];
  color: string;
  onSeleccionarSimbolo: (simbolo: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <p className={`text-[0.65rem] font-semibold uppercase tracking-wide ${color}`}>{titulo}</p>
      {items.length === 0 ? (
        <p className="text-[0.7rem] text-muted-foreground/60">-</p>
      ) : (
        items.map((accion) => (
          <button
            key={accion.simbolo}
            type="button"
            onClick={() => onSeleccionarSimbolo(accion.simbolo)}
            className="flex items-center justify-between gap-2 rounded-md px-1 py-0.5 font-mono text-[0.72rem] tabular-nums transition-colors hover:bg-accent/10 hover:text-accent"
            title={accion.descripcion}
          >
            <span className="truncate font-sans">{accion.simbolo}</span>
            <span className={color}>{formatPercent(accion.variacionPorcentual ?? 0)}</span>
          </button>
        ))
      )}
    </div>
  );
}

function TarjetaTopMovers({ universo, onSeleccionarSimbolo }: { universo: AccionCompleta[]; onSeleccionarSimbolo: (simbolo: string) => void }) {
  const { subas, bajas } = calcularTopMovers(universo, 3);

  return (
    <Tarjeta>
      <Etiqueta>Top movers de la rueda</Etiqueta>
      <div className="flex gap-3">
        <ListaMovers titulo="Subas" items={subas} color="text-emerald-400" onSeleccionarSimbolo={onSeleccionarSimbolo} />
        <ListaMovers titulo="Bajas" items={bajas} color="text-red-400" onSeleccionarSimbolo={onSeleccionarSimbolo} />
      </div>
    </Tarjeta>
  );
}

function TarjetaLiquidez({ universo }: { universo: AccionCompleta[] }) {
  const liquidez = calcularLiquidezTotal(universo);
  const concentracion = calcularConcentracionActividad(universo, 3);

  return (
    <Tarjeta>
      <Etiqueta>Liquidez y actividad</Etiqueta>
      <p className="font-mono text-base font-bold tabular-nums text-foreground">
        {liquidez.operacionesTotales.toLocaleString("es-AR")} <span className="text-xs font-normal text-muted-foreground">operaciones</span>
      </p>
      {liquidez.volumenPoblado && <p className="text-[0.65rem] text-muted-foreground">{formatVolumen(liquidez.volumenTotal)} operado</p>}
      <div className="mt-auto flex flex-col gap-0.5">
        {concentracion.map((item) => (
          <div key={item.simbolo} className="flex items-center justify-between gap-2 font-mono text-[0.68rem] tabular-nums" title={item.descripcion}>
            <span className="truncate font-sans text-foreground/80">{item.simbolo}</span>
            <span className="text-muted-foreground">{item.porcentajeOperaciones.toFixed(0)}% de las ops</span>
          </div>
        ))}
      </div>
    </Tarjeta>
  );
}

/**
 * Nivel 2 — reemplaza al mapa de calor: 4 tarjetas de "pulso de mercado" en
 * vez de un widget de terceros. El breadth/top-movers/liquidez se calculan
 * sobre `universo` (el panel que esté activo en el screener de abajo), así
 * la franja siempre lee el mismo universo que está mirando el usuario; el
 * índice y su proxy en cambio son fijos (no dependen de la pestaña activa).
 */
export function MarketPulseFranja({
  universo,
  nombreUniverso,
  nombreIndice,
  monedaNativaIndice,
  indice,
  historicoIndice,
  etiquetaProxy,
  proxy,
  moneda,
  ccl,
  onSeleccionarSimbolo,
}: {
  universo: AccionCompleta[];
  nombreUniverso: string;
  nombreIndice: string;
  monedaNativaIndice: "ARS" | "USD";
  indice: FilaCotizacion | null;
  historicoIndice: PuntoHistoricoBcra[];
  etiquetaProxy: string;
  proxy: ProxyPanelLider;
  moneda: Moneda;
  ccl: number | null;
  onSeleccionarSimbolo: (simbolo: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <TarjetaIndice
        nombreIndice={nombreIndice}
        monedaNativa={monedaNativaIndice}
        indice={indice}
        historicoIndice={historicoIndice}
        etiquetaProxy={etiquetaProxy}
        proxy={proxy}
        moneda={moneda}
        ccl={ccl}
      />
      <TarjetaBreadth universo={universo} nombreUniverso={nombreUniverso} />
      <TarjetaTopMovers universo={universo} onSeleccionarSimbolo={onSeleccionarSimbolo} />
      <TarjetaLiquidez universo={universo} />
    </div>
  );
}
