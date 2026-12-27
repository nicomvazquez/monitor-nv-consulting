"use client";

import { useState } from "react";

export interface PuntoIndicador {
  fecha: string;
  valor: number;
}

const ANCHO = 640;
const ALTO = 220;
const PADDING_IZQ = 56;
const PADDING_DER = 12;
const PADDING_ARRIBA = 16;
const PADDING_ABAJO = 28;
const CANTIDAD_GRIDLINES = 4;

function escalar(valor: number, min: number, max: number, destinoMin: number, destinoMax: number): number {
  if (max === min) return (destinoMin + destinoMax) / 2;
  return destinoMin + ((valor - min) / (max - min)) * (destinoMax - destinoMin);
}

const formateadorFechaCorta = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short" });

/**
 * Mismo diseño que `GraficoCotizacion` (línea + área al 10%, crosshair),
 * generalizado para series macro: no asume que el valor sea un precio en
 * pesos (`formatearValor` lo decide) ni que la variación del período se lea
 * como % relativo — una serie que ya es un porcentaje (inflación, tasas)
 * lee mejor como diferencia en puntos porcentuales (`tipoVariacion="puntos"`)
 * que como "% de cambio de un %".
 */
export function GraficoIndicador({
  titulo,
  subtitulo = "Últimos 6 meses",
  puntos,
  formatearValor,
  // "T00:00:00" (sin "Z"): `new Date("2026-12-22")` a secas se interpreta como
  // medianoche UTC, que en Argentina (UTC-3) ya es el día anterior — agregar
  // una hora local evita ese corrimiento de un día.
  formatearFecha = (iso) => formateadorFechaCorta.format(new Date(`${iso}T00:00:00`)),
  tipoVariacion = "porcentual",
}: {
  titulo: string;
  subtitulo?: string;
  puntos: PuntoIndicador[];
  formatearValor: (valor: number) => string;
  formatearFecha?: (fechaIso: string) => string;
  tipoVariacion?: "porcentual" | "puntos";
}) {
  const [indiceActivo, setIndiceActivo] = useState<number | null>(null);

  if (puntos.length < 2) {
    return <p className="text-sm text-muted-foreground">No hay suficiente historial para graficar {titulo.toLowerCase()}.</p>;
  }

  const valores = puntos.map((p) => p.valor);
  const minValor = Math.min(...valores);
  const maxValor = Math.max(...valores);
  const margen = (maxValor - minValor) * 0.08 || Math.abs(maxValor) * 0.05 || 1;
  const desde = minValor - margen;
  const hasta = maxValor + margen;

  const escalarX = (i: number) => escalar(i, 0, puntos.length - 1, PADDING_IZQ, ANCHO - PADDING_DER);
  const escalarY = (valor: number) => escalar(valor, desde, hasta, ALTO - PADDING_ABAJO, PADDING_ARRIBA);

  const coords = puntos.map((p, i) => ({ x: escalarX(i), y: escalarY(p.valor) }));

  const linea = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x},${c.y}`).join(" ");
  const area = `${linea} L${coords[coords.length - 1].x},${ALTO - PADDING_ABAJO} L${coords[0].x},${ALTO - PADDING_ABAJO} Z`;

  const gridY = Array.from({ length: CANTIDAD_GRIDLINES + 1 }, (_, i) => {
    const valor = desde + ((hasta - desde) * i) / CANTIDAD_GRIDLINES;
    return { valor, y: escalarY(valor) };
  });

  const primero = puntos[0];
  const ultimo = puntos[puntos.length - 1];
  const variacion = tipoVariacion === "puntos" ? ultimo.valor - primero.valor : ((ultimo.valor - primero.valor) / primero.valor) * 100;
  const sufijoVariacion = tipoVariacion === "puntos" ? " p.p. en el período" : "% en el período";
  const activo = indiceActivo !== null ? puntos[indiceActivo] : null;
  const coordActivo = indiceActivo !== null ? coords[indiceActivo] : null;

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
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <p className="text-xs text-muted-foreground">
          {titulo} — {subtitulo}
        </p>
        <p className={"font-mono text-xs font-medium tabular-nums " + (variacion >= 0 ? "text-emerald-400" : "text-red-400")}>
          {variacion >= 0 ? "+" : ""}
          {variacion.toFixed(2)}
          {sufijoVariacion}
        </p>
      </div>

      <svg
        viewBox={`0 0 ${ANCHO} ${ALTO}`}
        className="h-auto w-full touch-none"
        role="img"
        aria-label={`${titulo}, ${subtitulo}, de ${formatearValor(primero.valor)} a ${formatearValor(ultimo.valor)}`}
        onPointerMove={manejarPuntero}
        onPointerLeave={() => setIndiceActivo(null)}
      >
        {gridY.map(({ valor, y }) => (
          <g key={valor}>
            <line x1={PADDING_IZQ} y1={y} x2={ANCHO - PADDING_DER} y2={y} className="stroke-border" strokeWidth={1} />
            <text x={PADDING_IZQ - 8} y={y} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground text-[0.6rem]">
              {formatearValor(valor)}
            </text>
          </g>
        ))}

        <path d={area} className="fill-accent/10" stroke="none" />
        <path d={linea} fill="none" className="stroke-accent" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        <text x={PADDING_IZQ} y={ALTO - 6} textAnchor="start" className="fill-muted-foreground text-[0.6rem]">
          {formatearFecha(primero.fecha)}
        </text>
        <text x={ANCHO - PADDING_DER} y={ALTO - 6} textAnchor="end" className="fill-muted-foreground text-[0.6rem]">
          {formatearFecha(ultimo.fecha)}
        </text>

        {coordActivo && activo && (
          <g>
            <line
              x1={coordActivo.x}
              y1={PADDING_ARRIBA}
              x2={coordActivo.x}
              y2={ALTO - PADDING_ABAJO}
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
            {formatearFecha(activo.fecha)} — <span className="font-semibold">{formatearValor(activo.valor)}</span>
          </p>
        ) : (
          <p className="text-muted-foreground/60">Pasá el mouse para ver el detalle</p>
        )}
      </div>
    </div>
  );
}
