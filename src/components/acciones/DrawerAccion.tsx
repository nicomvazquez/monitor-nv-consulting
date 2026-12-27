"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowSquareOut, Star, X } from "@phosphor-icons/react/dist/ssr";
import {
  calcularGapApertura,
  calcularIndicadoresTecnicos,
  calcularPosicionEnRango,
  calcularSpread,
  type PuntoOhlcv,
} from "@/lib/iol/equityAnalytics";
import { sectorDe } from "@/lib/iol/sectoresByma";
import { formatMontoSegunMoneda, type Moneda } from "@/lib/iol/moneda";
import { formatPrice } from "@/lib/format";
import { VariacionBadge } from "@/components/cotizaciones/VariacionBadge";
import { GraficoCotizacion } from "@/components/cotizaciones/GraficoCotizacion";
import { CalculadoraRiesgoPosicion } from "./CalculadoraRiesgoPosicion";
import type { AccionCompleta } from "@/lib/iol/types";

interface RespuestaHistorico {
  puntos: PuntoOhlcv[];
}

function EstadoHistorico({ cargando, error }: { cargando: boolean; error: boolean }) {
  if (cargando) return <p className="text-sm text-muted-foreground">Cargando histórico…</p>;
  if (error) return <p className="text-sm text-muted-foreground">No se pudo obtener el histórico de este papel.</p>;
  return null;
}

function BadgeConfluencia({ score }: { score: number }) {
  const clase = score > 0 ? "border-emerald-400/25 bg-emerald-400/15 text-emerald-400" : score < 0 ? "border-red-400/25 bg-red-400/15 text-red-400" : "border-border bg-white/5 text-muted-foreground";
  const texto = score > 0 ? "Confluencia alcista" : score < 0 ? "Confluencia bajista" : "Confluencia neutral";
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${clase}`}>{texto}</span>;
}

function FilaIndicador({ etiqueta, valor, titulo }: { etiqueta: string; valor: string; titulo?: string }) {
  return (
    <div className="flex items-center justify-between gap-2 py-1" title={titulo}>
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <span className="font-mono text-xs font-semibold tabular-nums text-foreground">{valor}</span>
    </div>
  );
}

/**
 * Drawer lateral de detalle (Nivel de interacción del screener): se abre
 * encima de la tabla sin navegar a otra página, así no se pierde el scroll
 * ni los filtros activos. El histórico OHLCV se pide client-side al abrirse
 * (`/api/acciones-argentinas/historico/[simbolo]`) — a diferencia de la
 * tabla, acá sí tiene sentido: es un solo papel, no ~150 filas a la vez.
 */
export function DrawerAccion({
  accion,
  onClose,
  favorito,
  onAlternarFavorito,
  moneda,
  ccl,
  mercadoAbierto,
}: {
  accion: AccionCompleta | null;
  onClose: () => void;
  favorito: boolean;
  onAlternarFavorito: (simbolo: string) => void;
  moneda: Moneda;
  ccl: number | null;
  mercadoAbierto: boolean;
}) {
  const simbolo = accion?.simbolo ?? null;
  // Un solo estado, con el símbolo al que corresponde cada resultado (en vez
  // de `cargando`/`error`/`historico` separados): así los únicos `setState`
  // del efecto quedan adentro de los callbacks del `fetch` (que corren en un
  // microtask, no sincrónicamente en el cuerpo del efecto) y `cargando`/
  // `error`/`historico` se derivan en el render comparando ese símbolo
  // contra el actual — nunca hace falta "limpiar" el estado a mano al
  // cambiar de papel.
  const [resultado, setResultado] = useState<{ simbolo: string; puntos: PuntoOhlcv[] } | { simbolo: string; error: true } | null>(null);

  useEffect(() => {
    if (!simbolo) return;
    let cancelado = false;

    fetch(`/api/acciones-argentinas/historico/${simbolo}`)
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        return respuesta.json() as Promise<RespuestaHistorico>;
      })
      .then((datos) => {
        if (!cancelado) setResultado({ simbolo, puntos: datos.puntos });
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
  const historico = resultadoVigente != null && "puntos" in resultadoVigente ? resultadoVigente.puntos : null;

  const abierto = accion != null;
  const gap = accion ? calcularGapApertura(accion.apertura, accion.ultimoCierre) : null;
  const posicionRango = accion ? calcularPosicionEnRango(accion.ultimoPrecio, accion.minimo, accion.maximo) : null;
  const spread = accion ? calcularSpread(accion.puntas) : null;
  const tecnicos = historico && historico.length > 0 ? calcularIndicadoresTecnicos(historico, accion?.volumen ?? null) : null;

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
        aria-label={accion ? `Detalle de ${accion.simbolo}` : "Detalle de acción"}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col overflow-y-auto border-l border-border bg-background shadow-2xl shadow-black/60 transition-transform duration-200 ${
          abierto ? "translate-x-0" : "pointer-events-none translate-x-full"
        }`}
      >
        {accion && (
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-foreground">{accion.simbolo}</h2>
                  <button
                    type="button"
                    onClick={() => onAlternarFavorito(accion.simbolo)}
                    aria-label={favorito ? "Quitar de favoritas" : "Agregar a favoritas"}
                    aria-pressed={favorito}
                    className="flex size-7 items-center justify-center rounded-md hover:bg-accent/10"
                  >
                    <Star size={16} weight={favorito ? "fill" : "regular"} className={favorito ? "text-amber-400" : "text-muted-foreground/50"} />
                  </button>
                </div>
                <p className="text-sm text-muted-foreground">{accion.descripcion}</p>
                <p className="mt-1 text-[0.7rem] text-muted-foreground/70">
                  {sectorDe(accion.simbolo)} · {mercadoAbierto ? "Rueda abierta" : "Mercado cerrado · último cierre"}
                </p>
              </div>
              <button type="button" onClick={onClose} aria-label="Cerrar detalle" className="flex size-8 flex-none items-center justify-center rounded-lg hover:bg-accent/10">
                <X size={18} weight="bold" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <p className="font-mono text-2xl font-bold tabular-nums text-foreground">{formatMontoSegunMoneda(accion.ultimoPrecio, moneda, ccl)}</p>
              <VariacionBadge variacion={accion.variacionPorcentual} />
            </div>

            <section className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl border border-border/60 bg-card/40 p-3">
              <FilaIndicador etiqueta="Apertura" valor={formatPrice(accion.apertura)} />
              <FilaIndicador etiqueta="Cierre anterior" valor={formatPrice(accion.ultimoCierre)} />
              <FilaIndicador etiqueta="Mínimo" valor={formatPrice(accion.minimo)} />
              <FilaIndicador etiqueta="Máximo" valor={formatPrice(accion.maximo)} />
              <FilaIndicador etiqueta="Gap de apertura" valor={gap != null ? `${gap >= 0 ? "+" : ""}${gap.toFixed(2)}%` : "-"} titulo="(Apertura - cierre anterior) / cierre anterior" />
              <FilaIndicador etiqueta="Posición en rango" valor={posicionRango != null ? `${(posicionRango * 100).toFixed(0)}%` : "-"} titulo="(Último - mínimo) / (máximo - mínimo)" />
              <FilaIndicador
                etiqueta="Puntas"
                valor={accion.puntas?.precioCompra != null && accion.puntas.precioVenta != null ? `${formatPrice(accion.puntas.precioCompra)} / ${formatPrice(accion.puntas.precioVenta)}` : "Sin puntas"}
              />
              <FilaIndicador etiqueta="Spread" valor={spread ? `${spread.porcentaje.toFixed(2)}%` : "-"} />
              <FilaIndicador etiqueta="Operaciones" valor={accion.cantidadOperaciones ? accion.cantidadOperaciones.toLocaleString("es-AR") : "-"} />
              <FilaIndicador etiqueta="Volumen" valor={accion.volumen ? accion.volumen.toLocaleString("es-AR") : "-"} />
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-foreground">Histórico</h3>
              {cargando || error ? (
                <EstadoHistorico cargando={cargando} error={error} />
              ) : historico && historico.length >= 2 ? (
                <GraficoCotizacion historial={historico.map((punto) => ({ fecha: punto.fecha, cierre: punto.cierre }))} />
              ) : (
                <p className="text-sm text-muted-foreground">No hay histórico suficiente para graficar este papel.</p>
              )}
            </section>

            <section>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Indicadores técnicos</h3>
                {tecnicos && <BadgeConfluencia score={tecnicos.confluencia.score} />}
              </div>
              {!historico || historico.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {cargando ? "Calculando…" : "Sin histórico suficiente para calcular indicadores técnicos de este papel."}
                </p>
              ) : (
                tecnicos && (
                  <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl border border-border/60 bg-card/40 p-3">
                      <FilaIndicador etiqueta="RSI (14)" valor={tecnicos.rsi14 != null ? tecnicos.rsi14.toFixed(0) : "-"} />
                      <FilaIndicador etiqueta="RVOL (20)" valor={tecnicos.rvol20 != null ? `${tecnicos.rvol20.toFixed(2)}×` : "-"} />
                      <FilaIndicador etiqueta="Dist. EMA 20" valor={tecnicos.distanciaEma20 != null ? `${tecnicos.distanciaEma20 >= 0 ? "+" : ""}${tecnicos.distanciaEma20.toFixed(1)}%` : "-"} />
                      <FilaIndicador etiqueta="Dist. EMA 50" valor={tecnicos.distanciaEma50 != null ? `${tecnicos.distanciaEma50 >= 0 ? "+" : ""}${tecnicos.distanciaEma50.toFixed(1)}%` : "-"} />
                      <FilaIndicador etiqueta="Dist. EMA 200" valor={tecnicos.distanciaEma200 != null ? `${tecnicos.distanciaEma200 >= 0 ? "+" : ""}${tecnicos.distanciaEma200.toFixed(1)}%` : "-"} />
                      <FilaIndicador etiqueta="ATR (14)" valor={tecnicos.atr14Porcentual != null ? `${tecnicos.atr14Porcentual.toFixed(1)}%` : "-"} />
                      <FilaIndicador etiqueta="Drawdown 52 sem." valor={tecnicos.drawdown52Semanas != null ? `${tecnicos.drawdown52Semanas.toFixed(1)}%` : "-"} />
                    </div>
                    {tecnicos.confluencia.detalle.length > 0 && (
                      <ul className="flex flex-col gap-1 text-[0.72rem] text-muted-foreground">
                        {tecnicos.confluencia.detalle.map((linea) => (
                          <li key={linea}>• {linea}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              )}
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-foreground">Calculadora de posición y riesgo</h3>
              <CalculadoraRiesgoPosicion precioEntradaInicial={accion.ultimoPrecio} />
            </section>

            <section className="rounded-xl border border-border/60 bg-card/40 p-3 text-[0.72rem] leading-relaxed text-muted-foreground">
              <p>
                <strong className="text-foreground">Spread:</strong> diferencia entre la punta de compra y la de venta — cuanto más chico, más líquido el papel.
              </p>
              <p className="mt-1">
                <strong className="text-foreground">Gap:</strong> qué tan lejos abrió hoy respecto al cierre de ayer.
              </p>
              <p className="mt-1">
                <strong className="text-foreground">RVOL:</strong> volumen de hoy comparado contra el promedio de las últimas 20 ruedas — por encima de 1,5× indica actividad fuera de lo normal.
              </p>
              <p className="mt-1">
                <strong className="text-foreground">Posición en rango:</strong> dónde quedó el último precio dentro del rango mínimo-máximo del día (0% = en el mínimo, 100% = en el máximo).
              </p>
            </section>

            <Link
              href={`/acciones-argentinas/${accion.simbolo}`}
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
