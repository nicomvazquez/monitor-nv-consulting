"use client";

import { useMemo } from "react";
import { CaretDown, CaretUp, Star } from "@phosphor-icons/react/dist/ssr";
import {
  calcularGapApertura,
  calcularLiquidezTotal,
  calcularPosicionEnRango,
  calcularSpread,
  type ColumnaOrdenAccion,
  type ConfigOrdenAccion,
} from "@/lib/iol/equityAnalytics";
import type { AccionCompleta } from "@/lib/iol/types";
import { formatMontoSegunMoneda, type Moneda } from "@/lib/iol/moneda";
import { formatPrice, formatVolumen } from "@/lib/format";
import { VariacionBadge } from "@/components/cotizaciones/VariacionBadge";
import type { VistaTabla } from "./ScreenerToolbar";

const claseTh = "whitespace-nowrap px-2.5 py-1.5 max-sm:px-2 max-sm:py-1 text-[0.7rem] font-semibold tracking-wide text-accent uppercase";
const claseTd = "whitespace-nowrap px-2.5 py-1.5 max-sm:px-2 max-sm:py-1 font-mono tabular-nums";

function ThOrdenable({
  columna,
  configOrden,
  onCambiarOrden,
  derecha = true,
  sticky = false,
  children,
}: {
  columna: ColumnaOrdenAccion;
  configOrden: ConfigOrdenAccion;
  onCambiarOrden: (columna: ColumnaOrdenAccion) => void;
  derecha?: boolean;
  sticky?: boolean;
  children: React.ReactNode;
}) {
  const activo = configOrden.columna === columna;
  return (
    <th scope="col" className={`${claseTh} ${derecha ? "text-right" : "text-left"} ${sticky ? "sticky left-0 z-10 bg-card" : ""}`}>
      <button
        type="button"
        onClick={() => onCambiarOrden(columna)}
        className={`inline-flex items-center gap-1 transition-colors hover:text-foreground ${derecha ? "flex-row-reverse" : ""}`}
      >
        {children}
        {activo && (configOrden.direccion === "asc" ? <CaretUp size={10} weight="bold" /> : <CaretDown size={10} weight="bold" />)}
      </button>
    </th>
  );
}

/** Barra visual de "dónde está el último precio dentro del rango del día" — reemplaza a las columnas sueltas de Mínimo/Máximo. */
function BarraRangoDiario({ accion }: { accion: AccionCompleta }) {
  const posicion = calcularPosicionEnRango(accion.ultimoPrecio, accion.minimo, accion.maximo);
  const titulo = `Apertura: ${formatPrice(accion.apertura)} · Mínimo: ${formatPrice(accion.minimo)} · Máximo: ${formatPrice(accion.maximo)}`;

  if (posicion == null) {
    return (
      <span className="text-xs text-muted-foreground/50" title={titulo}>
        -
      </span>
    );
  }

  return (
    <div className="flex w-24 flex-col gap-1" title={titulo}>
      <div className="relative h-1.5 w-full rounded-full bg-white/10">
        <div className="absolute inset-y-0 left-0 rounded-full bg-accent/30" style={{ width: `${posicion * 100}%` }} />
        <div
          className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-background bg-accent"
          style={{ left: `${posicion * 100}%` }}
        />
      </div>
      <div className="flex justify-between font-mono text-[0.6rem] tabular-nums text-muted-foreground/70">
        <span>{formatPrice(accion.minimo)}</span>
        <span>{formatPrice(accion.maximo)}</span>
      </div>
    </div>
  );
}

/** Celda unificada compra/venta + spread %, en vez de dos columnas que suelen quedar en "-" fuera de rueda. */
function CeldaPuntas({ accion, moneda, ccl }: { accion: AccionCompleta; moneda: Moneda; ccl: number | null }) {
  const sinPuntas = !accion.puntas || (accion.puntas.precioCompra == null && accion.puntas.precioVenta == null);
  if (sinPuntas) {
    return <span className="text-[0.7rem] italic text-muted-foreground/50">Sin puntas · Cierre</span>;
  }

  const spread = calcularSpread(accion.puntas);
  return (
    <div className="flex flex-col items-end gap-0.5">
      <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
        <span className="text-emerald-400/80">{accion.puntas?.precioCompra != null ? formatMontoSegunMoneda(accion.puntas.precioCompra, moneda, ccl) : "-"}</span>
        <span className="text-muted-foreground/40">/</span>
        <span className="text-red-400/80">{accion.puntas?.precioVenta != null ? formatMontoSegunMoneda(accion.puntas.precioVenta, moneda, ccl) : "-"}</span>
      </div>
      {spread && <span className="text-[0.62rem] text-muted-foreground">spread {spread.porcentaje.toFixed(2)}%</span>}
    </div>
  );
}

function CeldaActividad({ accion, volumenPoblado }: { accion: AccionCompleta; volumenPoblado: boolean }) {
  return (
    <div className="flex flex-col items-end gap-0.5 font-mono text-xs tabular-nums">
      {volumenPoblado && accion.volumen ? <span className="text-foreground/90">{formatVolumen(accion.volumen)}</span> : null}
      <span className="text-muted-foreground">{accion.cantidadOperaciones ? `${accion.cantidadOperaciones.toLocaleString("es-AR")} ops` : "-"}</span>
    </div>
  );
}

/**
 * Nivel 4 — tabla del screener. Totalmente controlada: recibe `filas` ya
 * filtradas y ordenadas por `ScreenerAcciones` (el padre también necesita
 * ese mismo resultado para la exportación a CSV, así que el orden de verdad
 * vive ahí, no acá adentro) y solo se encarga de dibujarlas. `vista`
 * selecciona qué columnas mostrar: "operativa" (intradía/puntas/liquidez) o
 * "técnica" — esta última muestra los indicadores de Capa A más ricos (gap,
 * posición en rango, spread, concentración de operaciones), no RSI/EMA/ATR:
 * esos (Capa B) necesitan histórico OHLCV, que acá no se pide por fila para
 * no convertir cada carga de la tabla en ~150 pedidos a Yahoo Finance — ver
 * `DrawerAccion`, que sí los pide bajo demanda para un papel puntual.
 */
export function TablaScreenerAcciones({
  filas,
  configOrden,
  onCambiarOrden,
  vista,
  moneda,
  ccl,
  favoritos,
  onAlternarFavorito,
  onAbrirDetalle,
}: {
  filas: AccionCompleta[];
  configOrden: ConfigOrdenAccion;
  onCambiarOrden: (columna: ColumnaOrdenAccion) => void;
  vista: VistaTabla;
  moneda: Moneda;
  ccl: number | null;
  favoritos: Set<string>;
  onAlternarFavorito: (simbolo: string) => void;
  onAbrirDetalle: (accion: AccionCompleta) => void;
}) {
  const { volumenPoblado, operacionesTotales } = useMemo(() => calcularLiquidezTotal(filas), [filas]);

  if (filas.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-border/50 px-3 py-8 max-sm:px-2.5 max-sm:py-6">
        <p className="text-sm text-muted-foreground">Ningún papel coincide con los filtros elegidos.</p>
      </div>
    );
  }

  return (
    <div className="scrollbar-accent overflow-x-auto rounded-lg border border-border/50">
      <table className="min-w-full divide-y divide-border/50 text-left text-xs sm:text-sm">
        <thead className="sticky top-0 z-20 bg-card">
          <tr>
            <th scope="col" className={claseTh} aria-label="Favorita" />
            <ThOrdenable columna="simbolo" configOrden={configOrden} onCambiarOrden={onCambiarOrden} derecha={false} sticky>
              Símbolo
            </ThOrdenable>
            <th scope="col" className={`${claseTh} text-left`}>
              Descripción
            </th>
            <ThOrdenable columna="ultimo" configOrden={configOrden} onCambiarOrden={onCambiarOrden}>
              Último
            </ThOrdenable>
            <ThOrdenable columna="variacion" configOrden={configOrden} onCambiarOrden={onCambiarOrden}>
              Variación
            </ThOrdenable>
            {vista === "operativa" ? (
              <>
                <th scope="col" className={`${claseTh} text-right`}>
                  Rango diario
                </th>
                <th scope="col" className={`${claseTh} text-right`}>
                  Compra / Venta
                </th>
                <ThOrdenable columna="operaciones" configOrden={configOrden} onCambiarOrden={onCambiarOrden}>
                  Actividad
                </ThOrdenable>
              </>
            ) : (
              <>
                <ThOrdenable columna="gap" configOrden={configOrden} onCambiarOrden={onCambiarOrden}>
                  Gap %
                </ThOrdenable>
                <ThOrdenable columna="posicionRango" configOrden={configOrden} onCambiarOrden={onCambiarOrden}>
                  Posición en rango
                </ThOrdenable>
                <ThOrdenable columna="spreadPorcentaje" configOrden={configOrden} onCambiarOrden={onCambiarOrden}>
                  Spread %
                </ThOrdenable>
                <th scope="col" className={`${claseTh} text-right`}>
                  % de las ops
                </th>
              </>
            )}
            <th scope="col" className={`${claseTh} text-left`}>
              Moneda
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40">
          {filas.map((accion) => {
            const favorito = favoritos.has(accion.simbolo);
            const gap = calcularGapApertura(accion.apertura, accion.ultimoCierre);
            const posicionRango = calcularPosicionEnRango(accion.ultimoPrecio, accion.minimo, accion.maximo);
            const spread = calcularSpread(accion.puntas);
            const porcentajeOps = operacionesTotales > 0 ? ((accion.cantidadOperaciones || 0) / operacionesTotales) * 100 : null;

            return (
              <tr key={accion.simbolo} className="cursor-pointer transition-colors hover:bg-accent/5" onClick={() => onAbrirDetalle(accion)}>
                <td className="px-1.5 py-1.5">
                  <button
                    type="button"
                    onClick={(evento) => {
                      evento.stopPropagation();
                      onAlternarFavorito(accion.simbolo);
                    }}
                    aria-label={favorito ? `Quitar ${accion.simbolo} de favoritas` : `Agregar ${accion.simbolo} a favoritas`}
                    aria-pressed={favorito}
                    className="flex size-7 items-center justify-center rounded-md transition-colors hover:bg-accent/10"
                  >
                    <Star size={15} weight={favorito ? "fill" : "regular"} className={favorito ? "text-amber-400" : "text-muted-foreground/50"} />
                  </button>
                </td>
                <td className={`${claseTd} sticky left-0 z-10 bg-card`}>
                  <span className="font-sans font-semibold text-foreground">{accion.simbolo}</span>
                </td>
                <td className={`${claseTd} max-w-[16rem] truncate text-muted-foreground`}>
                  <span className="font-sans">{accion.descripcion}</span>
                </td>
                <td className={`${claseTd} text-right text-foreground/90`}>{formatMontoSegunMoneda(accion.ultimoPrecio, moneda, ccl)}</td>
                <td className={`${claseTd} text-right`}>
                  <VariacionBadge variacion={accion.variacionPorcentual} />
                </td>
                {vista === "operativa" ? (
                  <>
                    <td className={`${claseTd} text-right`}>
                      <div className="flex justify-end">
                        <BarraRangoDiario accion={accion} />
                      </div>
                    </td>
                    <td className={`${claseTd} text-right`}>
                      <CeldaPuntas accion={accion} moneda={moneda} ccl={ccl} />
                    </td>
                    <td className={`${claseTd} text-right`}>
                      <CeldaActividad accion={accion} volumenPoblado={volumenPoblado} />
                    </td>
                  </>
                ) : (
                  <>
                    <td className={`${claseTd} text-right ${gap != null && gap > 0 ? "text-emerald-400" : gap != null && gap < 0 ? "text-red-400" : "text-muted-foreground"}`}>
                      {gap != null ? `${gap >= 0 ? "+" : ""}${gap.toFixed(2)}%` : "-"}
                    </td>
                    <td className={`${claseTd} text-right text-muted-foreground`}>{posicionRango != null ? `${(posicionRango * 100).toFixed(0)}%` : "-"}</td>
                    <td className={`${claseTd} text-right text-muted-foreground`}>{spread ? `${spread.porcentaje.toFixed(2)}%` : "-"}</td>
                    <td className={`${claseTd} text-right text-muted-foreground`}>{porcentajeOps != null ? `${porcentajeOps.toFixed(1)}%` : "-"}</td>
                  </>
                )}
                <td className={`${claseTd} text-muted-foreground`}>
                  <span className="font-sans">{accion.moneda}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
