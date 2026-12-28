"use client";

import { useState } from "react";
import type { SimboloOiChart } from "@/lib/cripto/pulso";
import type { PuntoOiFunding } from "@/lib/binanceFutures/derivados";
import { formatVolumen } from "@/lib/format";

const ANCHO = 640;
const PADDING_IZQ = 56;
const PADDING_DER = 12;

const OI_PADDING_ARRIBA = 18;
const OI_ALTO_PLOT = 120;
const OI_PANEL_ALTO = OI_PADDING_ARRIBA + OI_ALTO_PLOT;

const FUNDING_PADDING_ARRIBA = 18;
const FUNDING_ALTO_PLOT = 56;
const FUNDING_PANEL_ALTO = FUNDING_PADDING_ARRIBA + FUNDING_ALTO_PLOT;

const GAP_ENTRE_PANELES = 8;
const ALTO_FECHAS = 20;
const ALTO_TOTAL = OI_PANEL_ALTO + GAP_ENTRE_PANELES + FUNDING_PANEL_ALTO + ALTO_FECHAS;
const Y_PANEL_FUNDING = OI_PANEL_ALTO + GAP_ENTRE_PANELES;

const SIMBOLOS: SimboloOiChart[] = ["BTC", "ETH", "SOL"];

function escalar(valor: number, min: number, max: number, destinoMin: number, destinoMax: number): number {
  if (max === min) return (destinoMin + destinoMax) / 2;
  return destinoMin + ((valor - min) / (max - min)) * (destinoMax - destinoMin);
}

const formateadorFecha = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short" });

interface OiFundingChartProps {
  historiales: Record<SimboloOiChart, PuntoOiFunding[] | null>;
  unidad: "usd" | "ars";
  tasaArs: number | null;
  guiaDidactica: boolean;
}

/**
 * Dos paneles apilados (mismo eje X, cada uno con su propia escala Y) en vez
 * de un combo con doble eje Y — superponer dos escalas tan distintas (USD vs.
 * %) en un solo eje sería engañoso. Selector BTC/ETH/SOL: no hay forma
 * barata de traer 30 días de historial agregado de más símbolos, así que se
 * prefetchean esos tres server-side y se togglea entre arrays ya resueltos
 * (sin pedidos nuevos al cambiar de pestaña).
 */
export function OiFundingChart({ historiales, unidad, tasaArs, guiaDidactica }: OiFundingChartProps) {
  const [activo, setActivo] = useState<SimboloOiChart>("BTC");
  const [indiceActivo, setIndiceActivo] = useState<number | null>(null);
  const puntos = historiales[activo];

  const prefijo = unidad === "ars" && tasaArs !== null ? "AR$" : "US$";
  const convertir = (v: number) => (unidad === "ars" && tasaArs !== null ? v * tasaArs : v);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex rounded-full border border-border/60 p-0.5 text-xs w-fit">
        {SIMBOLOS.map((simbolo) => (
          <button
            key={simbolo}
            type="button"
            onClick={() => {
              setActivo(simbolo);
              setIndiceActivo(null);
            }}
            aria-pressed={activo === simbolo}
            className={`rounded-full px-3 py-1 font-medium transition-colors ${activo === simbolo ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
          >
            {simbolo}
          </button>
        ))}
      </div>

      {!puntos || puntos.length < 2 ? (
        <p className="text-sm text-muted-foreground">No hay suficiente historial para graficar OI/funding de {activo}.</p>
      ) : (
        <GraficoInterno puntos={puntos} prefijo={prefijo} convertir={convertir} indiceActivo={indiceActivo} setIndiceActivo={setIndiceActivo} />
      )}

      {guiaDidactica && (
        <p className="rounded-md bg-border/20 px-2 py-1 text-[0.7rem] leading-snug text-muted-foreground/90">
          Open interest: plata total apostada en futuros de {activo}. Funding: lo que pagan los largos a los cortos (o viceversa) cada 8hs — positivo y sostenido indica
          mercado recalentado del lado comprador.
        </p>
      )}
    </div>
  );
}

function GraficoInterno({
  puntos,
  prefijo,
  convertir,
  indiceActivo,
  setIndiceActivo,
}: {
  puntos: PuntoOiFunding[];
  prefijo: string;
  convertir: (v: number) => number;
  indiceActivo: number | null;
  setIndiceActivo: (i: number | null) => void;
}) {
  const oiValores = puntos.map((p) => convertir(p.oiUsd));
  const margenOi = (Math.max(...oiValores) - Math.min(...oiValores)) * 0.1 || Math.max(...oiValores) * 0.05;
  const minOi = Math.min(...oiValores) - margenOi;
  const maxOi = Math.max(...oiValores) + margenOi;

  const fundingValores = puntos.map((p) => p.fundingRatePromedioPct);
  const maxAbsFunding = Math.max(...fundingValores.map(Math.abs), 0.0005);

  const escalarX = (i: number) => escalar(i, 0, puntos.length - 1, PADDING_IZQ, ANCHO - PADDING_DER);
  const escalarOi = (v: number) => escalar(v, minOi, maxOi, OI_PADDING_ARRIBA + OI_ALTO_PLOT, OI_PADDING_ARRIBA);
  const escalarFunding = (v: number) =>
    Y_PANEL_FUNDING + escalar(v, -maxAbsFunding, maxAbsFunding, FUNDING_PADDING_ARRIBA + FUNDING_ALTO_PLOT, FUNDING_PADDING_ARRIBA);

  const coordsOi = puntos.map((p, i) => ({ x: escalarX(i), y: escalarOi(convertir(p.oiUsd)) }));
  const lineaOi = coordsOi.map((c, i) => `${i === 0 ? "M" : "L"}${c.x},${c.y}`).join(" ");
  const pisoOi = OI_PADDING_ARRIBA + OI_ALTO_PLOT;
  const areaOi = `${lineaOi} L${coordsOi[coordsOi.length - 1].x},${pisoOi} L${coordsOi[0].x},${pisoOi} Z`;

  const anchoBarra = Math.max(((ANCHO - PADDING_IZQ - PADDING_DER) / puntos.length) * 0.6, 2);
  const yCeroFunding = escalarFunding(0);

  function manejarPuntero(evento: React.PointerEvent<SVGSVGElement>) {
    const rect = evento.currentTarget.getBoundingClientRect();
    const xRelativo = ((evento.clientX - rect.left) / rect.width) * ANCHO;
    let masCercano = 0;
    let distanciaMinima = Infinity;
    coordsOi.forEach((c, i) => {
      const distancia = Math.abs(c.x - xRelativo);
      if (distancia < distanciaMinima) {
        distanciaMinima = distancia;
        masCercano = i;
      }
    });
    setIndiceActivo(masCercano);
  }

  const activo = indiceActivo !== null ? puntos[indiceActivo] : null;

  return (
    <>
      <svg
        viewBox={`0 0 ${ANCHO} ${ALTO_TOTAL}`}
        className="h-auto w-full touch-none"
        role="img"
        aria-label="Open interest y funding rate, últimos 30 días"
        onPointerMove={manejarPuntero}
        onPointerLeave={() => setIndiceActivo(null)}
      >
        <text x={PADDING_IZQ} y={10} className="fill-muted-foreground text-[0.6rem]">
          Open interest ({prefijo})
        </text>
        <path d={areaOi} className="fill-accent/10" stroke="none" />
        <path d={lineaOi} fill="none" className="stroke-accent" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <text x={PADDING_IZQ - 8} y={OI_PADDING_ARRIBA + 6} textAnchor="end" className="fill-muted-foreground text-[0.6rem]">
          {formatVolumen(maxOi)}
        </text>
        <text x={PADDING_IZQ - 8} y={pisoOi} textAnchor="end" className="fill-muted-foreground text-[0.6rem]">
          {formatVolumen(minOi)}
        </text>

        <text x={PADDING_IZQ} y={Y_PANEL_FUNDING + 10} className="fill-muted-foreground text-[0.6rem]">
          Funding rate promedio diario (%)
        </text>
        <line x1={PADDING_IZQ} y1={yCeroFunding} x2={ANCHO - PADDING_DER} y2={yCeroFunding} className="stroke-border" strokeWidth={1} />
        {puntos.map((p, i) => {
          const y = escalarFunding(p.fundingRatePromedioPct);
          const alto = Math.abs(y - yCeroFunding);
          return (
            <rect
              key={p.fecha}
              x={escalarX(i) - anchoBarra / 2}
              y={Math.min(y, yCeroFunding)}
              width={anchoBarra}
              height={Math.max(alto, 1)}
              className={p.fundingRatePromedioPct >= 0 ? "fill-emerald-400/70" : "fill-red-400/70"}
            />
          );
        })}

        <text x={PADDING_IZQ} y={ALTO_TOTAL - 4} textAnchor="start" className="fill-muted-foreground text-[0.6rem]">
          {formateadorFecha.format(new Date(puntos[0].fecha))}
        </text>
        <text x={ANCHO - PADDING_DER} y={ALTO_TOTAL - 4} textAnchor="end" className="fill-muted-foreground text-[0.6rem]">
          {formateadorFecha.format(new Date(puntos[puntos.length - 1].fecha))}
        </text>

        {indiceActivo !== null && (
          <line
            x1={escalarX(indiceActivo)}
            y1={0}
            x2={escalarX(indiceActivo)}
            y2={Y_PANEL_FUNDING + FUNDING_PANEL_ALTO}
            className="stroke-muted-foreground"
            strokeWidth={1}
            strokeDasharray="2,2"
          />
        )}
      </svg>

      <div className="flex min-h-5 items-center justify-center text-xs">
        {activo ? (
          <p className="font-mono tabular-nums text-foreground">
            {formateadorFecha.format(new Date(activo.fecha))} — OI <span className="font-semibold">{prefijo} {formatVolumen(convertir(activo.oiUsd))}</span> · funding{" "}
            <span className={"font-semibold " + (activo.fundingRatePromedioPct >= 0 ? "text-emerald-400" : "text-red-400")}>
              {activo.fundingRatePromedioPct >= 0 ? "+" : ""}
              {activo.fundingRatePromedioPct.toFixed(4)}%
            </span>
          </p>
        ) : (
          <p className="text-muted-foreground/60">Pasá el mouse para ver el detalle de cada día</p>
        )}
      </div>
    </>
  );
}
