"use client";

import { useMemo, useState } from "react";
import { calcularSerieEma, type PuntoOhlcv } from "@/lib/iol/equityAnalytics";
import { calcularSerieBase100 } from "@/lib/cripto/cryptoDetailAnalytics";
import { formatPrice } from "@/lib/format";

const ANCHO = 720;
const ALTO_PRECIO = 230;
const ALTO_VOLUMEN = 40;
const ALTO = ALTO_PRECIO + ALTO_VOLUMEN;
const ALTO_BASE100 = 230;
const PADDING_IZQ = 58;
const PADDING_DER = 12;
const PADDING_ARRIBA = 14;
const PADDING_ABAJO_PRECIO = 20;
const CANTIDAD_GRIDLINES = 4;

type Modo = "precio" | "base100";
type Rango = "1D" | "1S" | "1M" | "3M" | "1A" | "Max";
const RANGOS_INTRADIA: Rango[] = ["1D", "1S"];
const OPCIONES_RANGO_PRECIO: { valor: Rango; etiqueta: string }[] = [
  { valor: "1D", etiqueta: "1D" },
  { valor: "1S", etiqueta: "1S" },
  { valor: "1M", etiqueta: "1M" },
  { valor: "3M", etiqueta: "3M" },
  { valor: "1A", etiqueta: "1A" },
  { valor: "Max", etiqueta: "Máx" },
];
const OPCIONES_RANGO_BASE100 = OPCIONES_RANGO_PRECIO.filter((o) => !RANGOS_INTRADIA.includes(o.valor));

type Overlay = "ema20" | "ema50" | "ema200";
const OVERLAYS: { valor: Overlay; etiqueta: string; periodo: number; stroke: string; texto: string }[] = [
  { valor: "ema20", etiqueta: "EMA 20", periodo: 20, stroke: "stroke-amber-400", texto: "text-amber-400" },
  { valor: "ema50", etiqueta: "EMA 50", periodo: 50, stroke: "stroke-sky-400", texto: "text-sky-400" },
  { valor: "ema200", etiqueta: "EMA 200", periodo: 200, stroke: "stroke-fuchsia-400", texto: "text-fuchsia-400" },
];

const formateadorFechaDia = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short" });
const formateadorFechaHora = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

function escalar(valor: number, min: number, max: number, destinoMin: number, destinoMax: number): number {
  if (max === min) return (destinoMin + destinoMax) / 2;
  return destinoMin + ((valor - min) / (max - min)) * (destinoMax - destinoMin);
}

function ventanaPorRango(ohlcvDiario: PuntoOhlcv[], ohlcvHorario: PuntoOhlcv[] | null, rango: Rango): { puntos: PuntoOhlcv[]; esIntradia: boolean } {
  if (rango === "1D") return { puntos: (ohlcvHorario ?? []).slice(-24), esIntradia: true };
  if (rango === "1S") return { puntos: (ohlcvHorario ?? []).slice(-24 * 7), esIntradia: true };
  if (rango === "Max") return { puntos: ohlcvDiario, esIntradia: false };
  const ruedas = rango === "1M" ? 30 : rango === "3M" ? 90 : 365;
  return { puntos: ohlcvDiario.slice(-ruedas), esIntradia: false };
}

/**
 * Gráfico principal de la ficha de cripto: dos modos — "Precio" (cotización +
 * volumen + overlays de EMA + toggle USD/ARS, con rangos intradía reales vía
 * velas horarias de Binance — a diferencia de acciones, acá sí hay intradía
 * confiable) y "Base 100 vs. BTC/ETH" (comparativa indexada, un solo eje,
 * nunca dos ejes superpuestos). Cada modo tiene su propio selector de rango
 * porque la ventana intradía no existe para la comparativa Base 100 (las
 * referencias se piden solo en velas diarias).
 */
export function GraficoCriptoAvanzado({
  simbolo,
  ohlcvDiario,
  ohlcvHorario,
  moneda,
  onMonedaChange,
  tasaArs,
  referencias,
}: {
  simbolo: string;
  ohlcvDiario: PuntoOhlcv[];
  ohlcvHorario: PuntoOhlcv[] | null;
  moneda: "USD" | "ARS";
  onMonedaChange: (moneda: "USD" | "ARS") => void;
  tasaArs: number | null;
  referencias: { simbolo: string; serieDiaria: PuntoOhlcv[] }[];
}) {
  const [modo, setModo] = useState<Modo>("precio");
  const [rango, setRango] = useState<Rango>("3M");
  const [overlaysActivos, setOverlaysActivos] = useState<Set<Overlay>>(new Set());
  const [indiceActivo, setIndiceActivo] = useState<number | null>(null);

  const cierresDiarios = useMemo(() => ohlcvDiario.map((p) => p.cierre), [ohlcvDiario]);
  const seriesEma = useMemo(() => {
    const mapa = new Map<Overlay, (number | null)[]>();
    for (const overlay of OVERLAYS) mapa.set(overlay.valor, calcularSerieEma(cierresDiarios, overlay.periodo));
    return mapa;
  }, [cierresDiarios]);

  const opcionesRango = modo === "precio" ? OPCIONES_RANGO_PRECIO : OPCIONES_RANGO_BASE100;
  const rangoEfectivo = opcionesRango.some((o) => o.valor === rango) ? rango : "3M";

  if (ohlcvDiario.length < 2) {
    return <p className="text-sm text-muted-foreground">No hay suficiente historial para graficar esta cotización.</p>;
  }

  function manejarCambioModo(nuevoModo: Modo) {
    setModo(nuevoModo);
    const opciones = nuevoModo === "precio" ? OPCIONES_RANGO_PRECIO : OPCIONES_RANGO_BASE100;
    if (!opciones.some((o) => o.valor === rango)) setRango("3M");
  }

  function alternarOverlay(valor: Overlay) {
    setOverlaysActivos((actual) => {
      const copia = new Set(actual);
      if (copia.has(valor)) copia.delete(valor);
      else copia.add(valor);
      return copia;
    });
  }

  const selectorModo = (
    <div className="inline-flex gap-1 rounded-lg border border-border bg-card/40 p-1">
      <button
        type="button"
        onClick={() => manejarCambioModo("precio")}
        className={`min-h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${modo === "precio" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
      >
        Precio
      </button>
      <button
        type="button"
        onClick={() => manejarCambioModo("base100")}
        disabled={referencias.length === 0}
        className={`min-h-7 rounded-md px-2.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${modo === "base100" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
      >
        Base 100 vs. {referencias.map((r) => r.simbolo).join("/")}
      </button>
    </div>
  );

  const selectorRango = (
    <div className="inline-flex gap-1 rounded-lg border border-border bg-card/40 p-1">
      {opcionesRango.map((opcion) => (
        <button
          key={opcion.valor}
          type="button"
          onClick={() => setRango(opcion.valor)}
          className={`min-h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${rangoEfectivo === opcion.valor ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
        >
          {opcion.etiqueta}
        </button>
      ))}
    </div>
  );

  if (modo === "base100") {
    const puntosPorFecha = new Map(ohlcvDiario.map((p, i) => [p.fecha, i]));
    const { puntos: puntosVentana } = ventanaPorRango(ohlcvDiario, null, rangoEfectivo);
    const fechaDesde = puntosVentana[0]?.fecha;
    const indiceDesde = fechaDesde ? (puntosPorFecha.get(fechaDesde) ?? 0) : 0;

    const seriesBase100 = referencias.map((referencia) => ({
      simbolo: referencia.simbolo,
      serie: calcularSerieBase100(ohlcvDiario.slice(indiceDesde), referencia.serieDiaria),
    }));
    const serieBase = seriesBase100[0]?.serie ?? [];

    if (serieBase.length < 2) {
      return <p className="text-sm text-muted-foreground">No hay suficiente historial en común con la referencia para esta comparativa.</p>;
    }

    const todosLosValores = [
      ...serieBase.map((p) => p.activo).filter((v): v is number => v != null),
      ...seriesBase100.flatMap((s) => s.serie.map((p) => p.referencia).filter((v): v is number => v != null)),
    ];
    const minValor = Math.min(...todosLosValores, 100);
    const maxValor = Math.max(...todosLosValores, 100);
    const margen = (maxValor - minValor) * 0.08 || 1;
    const desdeY = minValor - margen;
    const hastaY = maxValor + margen;

    const escalarX = (i: number) => escalar(i, 0, serieBase.length - 1, PADDING_IZQ, ANCHO - PADDING_DER);
    const escalarY = (valor: number) => escalar(valor, desdeY, hastaY, ALTO_BASE100 - PADDING_ABAJO_PRECIO, PADDING_ARRIBA);

    const lineaDe = (valores: (number | null)[]) => {
      const coords = valores.map((v, i) => (v != null ? { x: escalarX(i), y: escalarY(v) } : null)).filter((c): c is { x: number; y: number } => c != null);
      return coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x},${c.y}`).join(" ");
    };

    const gridY = Array.from({ length: CANTIDAD_GRIDLINES + 1 }, (_, i) => {
      const valor = desdeY + ((hastaY - desdeY) * i) / CANTIDAD_GRIDLINES;
      return { valor, y: escalarY(valor) };
    });

    const colorPorSimbolo: Record<string, { stroke: string; texto: string }> = {
      BTC: { stroke: "stroke-amber-400", texto: "text-amber-400" },
      ETH: { stroke: "stroke-sky-400", texto: "text-sky-400" },
    };

    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {selectorModo}
          {selectorRango}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[0.7rem]">
          <span className="inline-flex items-center gap-1.5 font-medium text-accent">
            <span className="h-0.5 w-3 rounded-full bg-accent" />
            {simbolo}
          </span>
          {seriesBase100.map((s) => (
            <span key={s.simbolo} className={`inline-flex items-center gap-1.5 font-medium ${colorPorSimbolo[s.simbolo]?.texto ?? "text-muted-foreground"}`}>
              <span className={`h-0.5 w-3 rounded-full ${colorPorSimbolo[s.simbolo]?.stroke.replace("stroke-", "bg-") ?? "bg-muted-foreground"}`} />
              {s.simbolo}
            </span>
          ))}
        </div>

        <svg viewBox={`0 0 ${ANCHO} ${ALTO_BASE100}`} className="h-auto w-full" role="img" aria-label={`Comparativa Base 100 de ${simbolo} contra ${seriesBase100.map((s) => s.simbolo).join(" y ")}`}>
          {gridY.map(({ valor, y }) => (
            <g key={valor}>
              <line x1={PADDING_IZQ} y1={y} x2={ANCHO - PADDING_DER} y2={y} className="stroke-border" strokeWidth={1} />
              <text x={PADDING_IZQ - 8} y={y} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground text-[0.6rem]">
                {valor.toFixed(0)}
              </text>
            </g>
          ))}

          <path d={lineaDe(serieBase.map((p) => p.activo))} fill="none" className="stroke-accent" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {seriesBase100.map((s) => (
            <path
              key={s.simbolo}
              d={lineaDe(s.serie.map((p) => p.referencia))}
              fill="none"
              className={colorPorSimbolo[s.simbolo]?.stroke ?? "stroke-muted-foreground"}
              strokeWidth={1.5}
              strokeDasharray="3,2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}

          <text x={PADDING_IZQ} y={ALTO_BASE100 - 4} textAnchor="start" className="fill-muted-foreground text-[0.6rem]">
            {formateadorFechaDia.format(new Date(serieBase[0].fecha))}
          </text>
          <text x={ANCHO - PADDING_DER} y={ALTO_BASE100 - 4} textAnchor="end" className="fill-muted-foreground text-[0.6rem]">
            {formateadorFechaDia.format(new Date(serieBase[serieBase.length - 1].fecha))}
          </text>
        </svg>
        <p className="text-[0.65rem] text-muted-foreground/60">Todas las series arrancan en 100 en la primera fecha en común — así se compara el rendimiento relativo, no el precio absoluto.</p>
      </div>
    );
  }

  const { puntos, esIntradia } = ventanaPorRango(ohlcvDiario, ohlcvHorario, rangoEfectivo);
  if (puntos.length < 2) {
    return <p className="text-sm text-muted-foreground">No hay suficiente historial intradía para este rango todavía.</p>;
  }

  const aUnidad = (valorUsd: number) => (moneda === "ARS" && tasaArs ? valorUsd * tasaArs : valorUsd);
  const prefijo = moneda === "ARS" && tasaArs ? "AR$ " : "US$ ";

  const desdeIndiceDiario = esIntradia ? -1 : ohlcvDiario.length - puntos.length;
  const overlaysVentana = esIntradia
    ? []
    : OVERLAYS.map((overlay) => ({ ...overlay, serie: seriesEma.get(overlay.valor)!.slice(desdeIndiceDiario) })).filter((overlay) => overlaysActivos.has(overlay.valor));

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

  const formateadorFecha = esIntradia ? formateadorFechaHora : formateadorFechaDia;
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

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {selectorModo}
        {selectorRango}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {!esIntradia &&
            OVERLAYS.map((overlay) => (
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
        </div>

        {tasaArs != null && (
          <div className="inline-flex gap-1 rounded-lg border border-border bg-card/40 p-1">
            <button
              type="button"
              onClick={() => onMonedaChange("USD")}
              className={`min-h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${moneda === "USD" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
            >
              USD
            </button>
            <button
              type="button"
              onClick={() => onMonedaChange("ARS")}
              className={`min-h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${moneda === "ARS" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
            >
              ARS
            </button>
          </div>
        )}
      </div>

      <div className="flex items-baseline justify-between">
        <p className="text-xs text-muted-foreground">
          Cotización — {opcionesRango.find((o) => o.valor === rangoEfectivo)?.etiqueta}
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
            <line x1={coordActivo.x} y1={PADDING_ARRIBA} x2={coordActivo.x} y2={ALTO} className="stroke-muted-foreground" strokeWidth={1} strokeDasharray="2,2" />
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
