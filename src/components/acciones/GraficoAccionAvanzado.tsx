"use client";

import { useMemo, useState } from "react";
import { calcularSerieEma, type PuntoOhlcv } from "@/lib/iol/equityAnalytics";
import { formatPrice } from "@/lib/format";
import type { Moneda } from "@/lib/iol/moneda";

const ANCHO = 720;
const ALTO_PRECIO = 230;
const ALTO_VOLUMEN = 40;
const ALTO = ALTO_PRECIO + ALTO_VOLUMEN;
const PADDING_IZQ = 58;
const PADDING_DER = 12;
const PADDING_ARRIBA = 14;
const PADDING_ABAJO_PRECIO = 20;
const CANTIDAD_GRIDLINES = 4;

type Rango = "1M" | "6M" | "YTD" | "1A" | "5A";
const OPCIONES_RANGO: { valor: Rango; etiqueta: string }[] = [
  { valor: "1M", etiqueta: "1M" },
  { valor: "6M", etiqueta: "6M" },
  { valor: "YTD", etiqueta: "YTD" },
  { valor: "1A", etiqueta: "1A" },
  { valor: "5A", etiqueta: "5A" },
];

type Overlay = "ema20" | "ema50" | "ema200";
const OVERLAYS: { valor: Overlay; etiqueta: string; periodo: number; stroke: string; texto: string }[] = [
  { valor: "ema20", etiqueta: "EMA 20", periodo: 20, stroke: "stroke-amber-400", texto: "text-amber-400" },
  { valor: "ema50", etiqueta: "EMA 50", periodo: 50, stroke: "stroke-sky-400", texto: "text-sky-400" },
  { valor: "ema200", etiqueta: "EMA 200", periodo: 200, stroke: "stroke-fuchsia-400", texto: "text-fuchsia-400" },
];

const formateadorFecha = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short" });

function escalar(valor: number, min: number, max: number, destinoMin: number, destinoMax: number): number {
  if (max === min) return (destinoMin + destinoMax) / 2;
  return destinoMin + ((valor - min) / (max - min)) * (destinoMax - destinoMin);
}

/** Índice desde el que arranca la ventana visible, sin recortar `ohlcv` (las EMAs se calculan antes, sobre la serie completa, para que EMA200 en "1M" siga reflejando 200 ruedas reales de contexto). */
function indiceDesdeRango(puntos: PuntoOhlcv[], rango: Rango): number {
  if (rango === "5A") return 0;
  if (rango === "YTD") {
    const anioActual = new Date().getFullYear();
    const i = puntos.findIndex((p) => new Date(p.fecha).getFullYear() === anioActual);
    return i === -1 ? Math.max(0, puntos.length - 252) : i;
  }
  const ruedas = rango === "1M" ? 21 : rango === "6M" ? 126 : 252;
  return Math.max(0, puntos.length - ruedas);
}

/**
 * Gráfico principal de la ficha de acción: precio + volumen + overlays de
 * EMA, con selector de temporalidad y toggle ARS/USD CCL. Las temporalidades
 * son todas sobre el cierre diario (`ohlcv` ya viene con profundidad de
 * varios años) — no hay 1D/5D intradía: Yahoo Finance no da datos intradía
 * confiables para tickers de BYMA, así que ofrecerlo sería mostrar un selector
 * que no cambia nada.
 */
export function GraficoAccionAvanzado({
  ohlcv,
  moneda,
  onMonedaChange,
  cclVenta,
}: {
  ohlcv: PuntoOhlcv[];
  moneda: Moneda;
  onMonedaChange: (moneda: Moneda) => void;
  cclVenta: number | null;
}) {
  const [rango, setRango] = useState<Rango>("6M");
  const [overlaysActivos, setOverlaysActivos] = useState<Set<Overlay>>(new Set());
  const [indiceActivo, setIndiceActivo] = useState<number | null>(null);

  const cierresCompletos = useMemo(() => ohlcv.map((p) => p.cierre), [ohlcv]);
  const seriesEma = useMemo(() => {
    const mapa = new Map<Overlay, (number | null)[]>();
    for (const overlay of OVERLAYS) mapa.set(overlay.valor, calcularSerieEma(cierresCompletos, overlay.periodo));
    return mapa;
  }, [cierresCompletos]);

  if (ohlcv.length < 2) {
    return <p className="text-sm text-muted-foreground">No hay suficiente historial para graficar esta cotización.</p>;
  }

  const aUnidad = (valorArs: number) => (moneda === "USD_CCL" && cclVenta ? valorArs / cclVenta : valorArs);
  const prefijo = moneda === "USD_CCL" && cclVenta ? "US$ " : "";

  const desde = indiceDesdeRango(ohlcv, rango);
  const puntos = ohlcv.slice(desde);
  const overlaysVentana = OVERLAYS.map((overlay) => ({
    ...overlay,
    serie: seriesEma.get(overlay.valor)!.slice(desde),
  })).filter((overlay) => overlaysActivos.has(overlay.valor));

  const cierres = puntos.map((p) => aUnidad(p.cierre));
  const minCierre = Math.min(...cierres);
  const maxCierreBruto = Math.max(...cierres, ...overlaysVentana.flatMap((o) => o.serie.filter((v): v is number => v != null).map(aUnidad)));
  const margen = (maxCierreBruto - minCierre) * 0.08 || 1;
  const desdeY = minCierre - margen;
  const hastaY = maxCierreBruto + margen;

  const volumenes = puntos.map((p) => p.volumen ?? 0);
  const maxVolumen = Math.max(...volumenes, 1);

  const escalarX = (i: number) => escalar(i, 0, puntos.length - 1, PADDING_IZQ, ANCHO - PADDING_DER);
  const escalarYPrecio = (valor: number) => escalar(valor, desdeY, hastaY, ALTO_PRECIO - PADDING_ABAJO_PRECIO, PADDING_ARRIBA);
  const escalarAltoVolumen = (valor: number) => (valor / maxVolumen) * (ALTO_VOLUMEN - 6);

  const coords = cierres.map((c, i) => ({ x: escalarX(i), y: escalarYPrecio(c) }));
  const linea = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x},${c.y}`).join(" ");
  const area = `${linea} L${coords[coords.length - 1].x},${ALTO_PRECIO - PADDING_ABAJO_PRECIO} L${coords[0].x},${ALTO_PRECIO - PADDING_ABAJO_PRECIO} Z`;

  const gridY = Array.from({ length: CANTIDAD_GRIDLINES + 1 }, (_, i) => {
    const valor = desdeY + ((hastaY - desdeY) * i) / CANTIDAD_GRIDLINES;
    return { valor, y: escalarYPrecio(valor) };
  });

  const primero = puntos[0];
  const ultimo = puntos[puntos.length - 1];
  const variacionPeriodo = ((ultimo.cierre - primero.cierre) / primero.cierre) * 100;
  const activo = indiceActivo != null ? puntos[indiceActivo] : null;
  const coordActivo = indiceActivo != null ? coords[indiceActivo] : null;

  function manejarPuntero(evento: React.PointerEvent<SVGSVGElement>) {
    const rect = evento.currentTarget.getBoundingClientRect();
    const xRelativo = ((evento.clientX - rect.left) / rect.width) * ANCHO;
    let masCercano = 0;
    let distanciaMinima = Infinity;
    coords.forEach((c, i) => {
      const distancia = Math.abs(c.x - xRelativo);
      if (distancia < distanciaMinima) {
        distanciaMinima = distancia;
        masCercano = i;
      }
    });
    setIndiceActivo(masCercano);
  }

  function alternarOverlay(valor: Overlay) {
    setOverlaysActivos((actual) => {
      const copia = new Set(actual);
      if (copia.has(valor)) copia.delete(valor);
      else copia.add(valor);
      return copia;
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex gap-1 rounded-lg border border-border bg-card/40 p-1">
          {OPCIONES_RANGO.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              onClick={() => setRango(opcion.valor)}
              className={`min-h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${rango === opcion.valor ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
            >
              {opcion.etiqueta}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {OVERLAYS.map((overlay) => (
            <button
              key={overlay.valor}
              type="button"
              onClick={() => alternarOverlay(overlay.valor)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[0.7rem] font-medium transition-colors ${
                overlaysActivos.has(overlay.valor) ? `border-border bg-card/60 ${overlay.texto}` : "border-border/40 text-muted-foreground/60 hover:text-muted-foreground"
              }`}
            >
              <span className={`h-0.5 w-3 rounded-full ${overlay.stroke.replace("stroke-", "bg-")}`} />
              {overlay.etiqueta}
            </button>
          ))}

          {cclVenta != null && (
            <div className="inline-flex gap-1 rounded-lg border border-border bg-card/40 p-1">
              <button
                type="button"
                onClick={() => onMonedaChange("ARS")}
                className={`min-h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${moneda === "ARS" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
              >
                ARS
              </button>
              <button
                type="button"
                onClick={() => onMonedaChange("USD_CCL")}
                className={`min-h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${moneda === "USD_CCL" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
              >
                USD CCL
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-baseline justify-between">
        <p className="text-xs text-muted-foreground">
          Cotización — {OPCIONES_RANGO.find((o) => o.valor === rango)?.etiqueta}
        </p>
        <p className={"font-mono text-xs font-medium tabular-nums " + (variacionPeriodo >= 0 ? "text-emerald-400" : "text-red-400")}>
          {variacionPeriodo >= 0 ? "+" : ""}
          {variacionPeriodo.toFixed(2)}% en el período
        </p>
      </div>

      <svg
        viewBox={`0 0 ${ANCHO} ${ALTO}`}
        className="h-auto w-full touch-none"
        role="img"
        aria-label={`Cotización, de ${formatPrice(aUnidad(primero.cierre))} a ${formatPrice(aUnidad(ultimo.cierre))}`}
        onPointerMove={manejarPuntero}
        onPointerLeave={() => setIndiceActivo(null)}
      >
        {gridY.map(({ valor, y }) => (
          <g key={valor}>
            <line x1={PADDING_IZQ} y1={y} x2={ANCHO - PADDING_DER} y2={y} className="stroke-border" strokeWidth={1} />
            <text x={PADDING_IZQ - 8} y={y} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground text-[0.6rem]">
              {prefijo}
              {formatPrice(valor)}
            </text>
          </g>
        ))}

        <path d={area} className="fill-accent/10" stroke="none" />
        <path d={linea} fill="none" className="stroke-accent" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {overlaysVentana.map((overlay) => {
          const puntosValidos = overlay.serie
            .map((valor, i) => (valor != null ? { x: escalarX(i), y: escalarYPrecio(aUnidad(valor)) } : null))
            .filter((p): p is { x: number; y: number } => p != null);
          if (puntosValidos.length < 2) return null;
          const d = puntosValidos.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
          return <path key={overlay.valor} d={d} fill="none" className={overlay.stroke} strokeWidth={1.5} strokeDasharray="3,2" strokeLinejoin="round" strokeLinecap="round" />;
        })}

        <text x={PADDING_IZQ} y={ALTO_PRECIO - 4} textAnchor="start" className="fill-muted-foreground text-[0.6rem]">
          {formateadorFecha.format(new Date(primero.fecha))}
        </text>
        <text x={ANCHO - PADDING_DER} y={ALTO_PRECIO - 4} textAnchor="end" className="fill-muted-foreground text-[0.6rem]">
          {formateadorFecha.format(new Date(ultimo.fecha))}
        </text>

        {/* Volumen: franja fina debajo del precio, mismo eje X. */}
        {puntos.map((punto, i) => {
          const alto = escalarAltoVolumen(punto.volumen ?? 0);
          const x = escalarX(i);
          return (
            <rect
              key={punto.fecha}
              x={x - 1.5}
              y={ALTO - alto}
              width={3}
              height={alto}
              className={punto.cierre >= punto.apertura ? "fill-emerald-400/30" : "fill-red-400/30"}
            />
          );
        })}

        {coordActivo && activo && (
          <g>
            <line
              x1={coordActivo.x}
              y1={PADDING_ARRIBA}
              x2={coordActivo.x}
              y2={ALTO}
              className="stroke-muted-foreground"
              strokeWidth={1}
              strokeDasharray="2,2"
            />
            <circle cx={coordActivo.x} cy={coordActivo.y} r={4} className="fill-accent stroke-background" strokeWidth={1.5} />
          </g>
        )}
      </svg>

      <div className="flex min-h-5 items-center justify-center text-xs">
        {activo ? (
          <p className="font-mono tabular-nums text-foreground">
            {formateadorFecha.format(new Date(activo.fecha))} — <span className="font-semibold">{prefijo}{formatPrice(aUnidad(activo.cierre))}</span>
            {activo.volumen != null && <span className="ml-2 text-muted-foreground">Vol. {activo.volumen.toLocaleString("es-AR")}</span>}
          </p>
        ) : (
          <p className="text-muted-foreground/60">Pasá el mouse para ver el detalle de cada rueda</p>
        )}
      </div>
    </div>
  );
}
