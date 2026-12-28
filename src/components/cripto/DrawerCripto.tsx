"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowSquareOut, Star, X } from "@phosphor-icons/react/dist/ssr";
import type { PerfilCripto } from "@/lib/coingecko/perfil";
import type { PuntoPrecio } from "@/lib/types";
import type { LongShortRatio, OiFundingSimbolo } from "@/lib/binanceFutures/derivados";
import { formatPercent, formatPrice, formatVolumen } from "@/lib/format";
import { VariacionBadge } from "@/components/cotizaciones/VariacionBadge";
import { GraficoCotizacion } from "@/components/cotizaciones/GraficoCotizacion";
import { BloqueDerivadosCripto } from "./BloqueDerivadosCripto";
import { BloqueOnChainCripto } from "./BloqueOnChainCripto";
import { BloqueTecnicoCripto } from "./BloqueTecnicoCripto";
import { CalculadoraRiesgoPosicionCripto } from "./CalculadoraRiesgoPosicionCripto";
import type { FilaScreenerCripto } from "@/lib/cripto/screenerAnalytics";

interface RespuestaFicha {
  perfil: PerfilCripto;
  historial: PuntoPrecio[];
  longShort: LongShortRatio | null;
  tasaArs: number | null;
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: React.ReactNode }) {
  return (
    <div>
      <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">{etiqueta}</p>
      <p className="font-mono text-xs font-semibold tabular-nums text-foreground">{valor}</p>
    </div>
  );
}

/**
 * Drawer lateral de detalle del screener de cripto — misma mecánica que
 * `DrawerAccion` (no navega a otra página, conserva scroll/filtros). La fila
 * del screener (`fila`) ya trae precio, market cap, FDV, TVL, fees, técnicos
 * y OI/funding — eso se muestra instantáneo. Lo que la fila NO trae (imagen,
 * ATH, descripción, histórico para el gráfico, long/short, dólar cripto) se
 * pide bajo demanda a `/api/criptomonedas/ficha/[simbolo]` al abrirse.
 */
export function DrawerCripto({
  fila,
  onClose,
  favorito,
  onAlternarFavorito,
}: {
  fila: FilaScreenerCripto | null;
  onClose: () => void;
  favorito: boolean;
  onAlternarFavorito: (simbolo: string) => void;
}) {
  const simbolo = fila?.simbolo ?? null;
  const [resultado, setResultado] = useState<{ simbolo: string; datos: RespuestaFicha } | { simbolo: string; error: true } | null>(null);

  useEffect(() => {
    if (!simbolo) return;
    let cancelado = false;

    fetch(`/api/criptomonedas/ficha/${simbolo}`)
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        return respuesta.json() as Promise<RespuestaFicha>;
      })
      .then((datos) => {
        if (!cancelado) setResultado({ simbolo, datos });
      })
      .catch(() => {
        if (!cancelado) setResultado({ simbolo, error: true });
      });

    return () => {
      cancelado = true;
    };
  }, [simbolo]);

  const resultadoVigente = resultado && resultado.simbolo === simbolo ? resultado : null;
  const cargando = simbolo != null && resultadoVigente == null;
  const error = resultadoVigente != null && "error" in resultadoVigente;
  const datos = resultadoVigente != null && "datos" in resultadoVigente ? resultadoVigente.datos : null;

  const abierto = fila != null;

  const oiFunding: OiFundingSimbolo | null = fila && fila.derivados.oiUsd != null && fila.derivados.fundingRatePct != null
    ? {
        simbolo: fila.simbolo,
        oiUsd: fila.derivados.oiUsd,
        oiVariacion24hPct: fila.derivados.oiVariacion24hPct ?? 0,
        fundingRatePct: fila.derivados.fundingRatePct,
      }
    : null;

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity ${abierto ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={fila ? `Detalle de ${fila.simbolo}` : "Detalle de moneda"}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col overflow-y-auto border-l border-border bg-background shadow-2xl shadow-black/60 transition-transform duration-200 ${
          abierto ? "translate-x-0" : "pointer-events-none translate-x-full"
        }`}
      >
        {fila && (
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {datos?.perfil.imagen ? (
                  <Image src={datos.perfil.imagen} alt="" width={28} height={28} className="rounded-full" unoptimized />
                ) : (
                  <div className="size-7 flex-none rounded-full bg-card/60" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-foreground">{fila.simbolo}</h2>
                    <button
                      type="button"
                      onClick={() => onAlternarFavorito(fila.simbolo)}
                      aria-label={favorito ? "Quitar de favoritas" : "Agregar a favoritas"}
                      aria-pressed={favorito}
                      className="flex size-7 items-center justify-center rounded-md hover:bg-accent/10"
                    >
                      <Star size={16} weight={favorito ? "fill" : "regular"} className={favorito ? "text-amber-400" : "text-muted-foreground/50"} />
                    </button>
                  </div>
                  <p className="text-sm text-muted-foreground">{fila.nombre}</p>
                </div>
              </div>
              <button type="button" onClick={onClose} aria-label="Cerrar detalle" className="flex size-8 flex-none items-center justify-center rounded-lg hover:bg-accent/10">
                <X size={18} weight="bold" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="font-mono text-2xl font-bold tabular-nums text-foreground">
                {fila.precioUsd != null ? `US$ ${formatPrice(fila.precioUsd)}` : "—"}
                {datos?.tasaArs && fila.precioUsd != null && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">AR$ {formatPrice(fila.precioUsd * datos.tasaArs)}</span>
                )}
              </p>
              <VariacionBadge variacion={fila.variacion24hPct} />
            </div>

            <section className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-border/60 bg-card/40 p-3 sm:grid-cols-3">
              <Dato etiqueta="Var. 7D" valor={fila.variacion7dPct != null ? formatPercent(fila.variacion7dPct) : "—"} />
              <Dato etiqueta="Var. 30D" valor={datos ? formatPercent(datos.perfil.variacion30d) : cargando ? "…" : "—"} />
              <Dato etiqueta="Rango 24h" valor={datos ? `${formatPrice(datos.perfil.minimo24h)} – ${formatPrice(datos.perfil.maximo24h)}` : cargando ? "…" : "—"} />
              <Dato etiqueta="Market Cap" valor={fila.onChain.marketCapUsd != null ? `US$ ${formatVolumen(fila.onChain.marketCapUsd)}` : "—"} />
              <Dato etiqueta="FDV" valor={fila.onChain.fdvUsd != null ? `US$ ${formatVolumen(fila.onChain.fdvUsd)}` : "—"} />
              <Dato etiqueta="Volumen 24h" valor={fila.volumen24hUsd != null ? `US$ ${formatVolumen(fila.volumen24hUsd)}` : "—"} />
              <Dato
                etiqueta="ATH"
                valor={datos ? `US$ ${formatPrice(datos.perfil.maximoHistorico)} (${datos.perfil.variacionDesdeMaximo.toFixed(1)}%)` : cargando ? "…" : "—"}
              />
              <Dato etiqueta="% circulante" valor={fila.tokenomics.circulantePct != null ? formatPercent(fila.tokenomics.circulantePct) : "—"} />
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-foreground">Histórico</h3>
              {error ? (
                <p className="text-sm text-muted-foreground">No se pudo obtener el histórico de esta moneda.</p>
              ) : datos && datos.historial.length >= 2 ? (
                <GraficoCotizacion historial={datos.historial} />
              ) : (
                <p className="text-sm text-muted-foreground">{cargando ? "Cargando histórico…" : "No hay histórico suficiente para graficar."}</p>
              )}
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-foreground">Análisis técnico</h3>
              <BloqueTecnicoCripto
                tecnicos={{
                  rsi14: fila.tecnico.rsi14,
                  rvol20: fila.tecnico.rvol,
                  distanciaEma20: fila.tecnico.distEma20Pct,
                  distanciaEma50: fila.tecnico.distEma50Pct,
                  distanciaEma200: fila.tecnico.distEma200Pct,
                  atr14Porcentual: fila.tecnico.atrPorcentual,
                  drawdown52Semanas: fila.tecnico.drawdownPct,
                  confluencia: fila.tecnico.confluencia,
                }}
              />
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-foreground">Derivados</h3>
              <BloqueDerivadosCripto oiFunding={oiFunding} longShort={datos?.longShort ?? null} />
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-foreground">On-Chain</h3>
              {fila.onChain.fdvUsd != null && fila.onChain.marketCapUsd != null ? (
                <BloqueOnChainCripto
                  fdvUsd={fila.onChain.fdvUsd}
                  marketCapUsd={fila.onChain.marketCapUsd}
                  tvlUsd={fila.onChain.tvlUsd}
                  fees24hUsd={fila.onChain.fees24hUsd}
                  circulantePct={fila.tokenomics.circulantePct}
                />
              ) : (
                <p className="text-sm text-muted-foreground">Sin FDV/Market Cap disponible para esta moneda.</p>
              )}
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-foreground">Calculadora de posición y riesgo</h3>
              {fila.precioUsd != null && <CalculadoraRiesgoPosicionCripto precioEntradaInicial={fila.precioUsd} tasaArs={datos?.tasaArs ?? null} />}
            </section>

            <Link
              href={`/tokenomics/${fila.simbolo}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border/60 px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
            >
              Ver fundamentals completos
              <ArrowSquareOut size={14} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
