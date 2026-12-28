"use client";

import { X } from "@phosphor-icons/react/dist/ssr";
import { useEffect, useState } from "react";
import type { SensibilidadBono } from "@/lib/bonos/sensibilidad";
import { tieneValor, type EstadoDato } from "@/lib/bonos/estado";
import { formatPrice } from "@/lib/format";
import { SimularEnCalcLink } from "./SimularEnCalcLink";

interface Seleccion {
  ticker: string;
  precioSucio: number;
  /** Dólar linked/CER: Docta solo trae el cronograma nominal — ver `construirSensibilidadCacheada`. */
  monedaIndexada?: boolean;
}

function FilaMetrica({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-border/50 px-3 py-2">
      <span className="text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">{etiqueta}</span>
      <span className="font-mono text-sm font-semibold tabular-nums text-foreground">{valor}</span>
    </div>
  );
}

/**
 * Drawer de sensibilidad: abre desde una fila de la tabla de bonos (hard
 * dollar o BOPREAL) y lee el cronograma SOLO del cache propio (nunca le pide
 * nada a Docta — ver `construirSensibilidadCacheada`). Mismo patrón de
 * fetch-en-cliente que `DrawerAccion` para el histórico de una acción.
 */
export function DrawerSensibilidadBono({ seleccion, onClose }: { seleccion: Seleccion | null; onClose: () => void }) {
  const [resultado, setResultado] = useState<{ ticker: string; dato: EstadoDato<SensibilidadBono> } | { ticker: string; error: true } | null>(null);

  useEffect(() => {
    if (!seleccion) return;
    let cancelado = false;
    const { ticker, precioSucio, monedaIndexada } = seleccion;

    fetch(`/api/bonos/sensibilidad/${encodeURIComponent(ticker)}?precio=${precioSucio}${monedaIndexada ? "&indexado=1" : ""}`)
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        return respuesta.json() as Promise<EstadoDato<SensibilidadBono>>;
      })
      .then((dato) => {
        if (!cancelado) setResultado({ ticker, dato });
      })
      .catch(() => {
        if (!cancelado) setResultado({ ticker, error: true });
      });

    return () => {
      cancelado = true;
    };
  }, [seleccion]);

  const resultadoVigente = resultado && seleccion && resultado.ticker === seleccion.ticker ? resultado : null;
  const cargando = seleccion != null && resultadoVigente == null;
  const fetchFallido = resultadoVigente != null && "error" in resultadoVigente;
  const dato = resultadoVigente != null && "dato" in resultadoVigente ? resultadoVigente.dato : null;

  const abierto = seleccion != null;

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
        aria-label={seleccion ? `Sensibilidad de ${seleccion.ticker}` : "Sensibilidad de bono"}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col overflow-y-auto border-l border-border bg-background shadow-2xl shadow-black/60 transition-transform duration-200 ${
          abierto ? "translate-x-0" : "pointer-events-none translate-x-full"
        }`}
      >
        {seleccion && (
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">{seleccion.ticker} — Sensibilidad</h2>
              <button type="button" onClick={onClose} aria-label="Cerrar" className="flex size-8 flex-none items-center justify-center rounded-lg hover:bg-accent/10">
                <X size={18} weight="bold" />
              </button>
            </div>

            {cargando && <p className="text-sm text-muted-foreground">Cargando…</p>}
            {fetchFallido && <p className="text-sm text-red-300">No se pudo calcular la sensibilidad. Probá de nuevo.</p>}

            {dato && !tieneValor(dato) && (
              <div className="flex flex-col gap-3">
                <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                  {dato.detalle}
                </p>
                <SimularEnCalcLink ticker={seleccion.ticker} />
              </div>
            )}

            {dato && tieneValor(dato) && (
              <div className="flex flex-col gap-4">
                {dato.estado === "partial" && (
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">{dato.detalle}</p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <FilaMetrica etiqueta="Paridad" valor={dato.valor.paridad !== null ? `${formatPrice(dato.valor.paridad)}%` : "N/D"} />
                  <FilaMetrica etiqueta="Current yield" valor={dato.valor.currentYield !== null ? `${formatPrice(dato.valor.currentYield)}%` : "N/D"} />
                  <FilaMetrica etiqueta="TIR" valor={`${formatPrice(dato.valor.resultado.tir * 100)}%`} />
                  <FilaMetrica etiqueta="Duration modificada" valor={formatPrice(dato.valor.resultado.durationModificada)} />
                </div>

                {dato.valor.matrizSensibilidad && (
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-sm font-semibold text-foreground">Matriz de sensibilidad (shock paralelo de TIR)</h3>
                    <div className="overflow-x-auto rounded-lg border border-border/50">
                      <table className="min-w-full divide-y divide-border/50 text-left text-xs">
                        <thead className="bg-card">
                          <tr>
                            <th scope="col" className="px-2.5 py-1.5 text-[0.65rem] font-semibold uppercase tracking-wide text-accent">
                              Shock
                            </th>
                            <th scope="col" className="px-2.5 py-1.5 text-right text-[0.65rem] font-semibold uppercase tracking-wide text-accent">
                              Precio
                            </th>
                            <th scope="col" className="px-2.5 py-1.5 text-right text-[0.65rem] font-semibold uppercase tracking-wide text-accent">
                              Var. %
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/40">
                          {dato.valor.matrizSensibilidad.map((punto) => (
                            <tr key={punto.shockPb} className={punto.shockPb === 0 ? "bg-accent/5" : undefined}>
                              <td className="px-2.5 py-1.5 font-medium text-foreground">
                                {punto.shockPb > 0 ? "+" : ""}
                                {punto.shockPb} pb
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-foreground/90">{formatPrice(punto.precio)}</td>
                              <td className={`px-2.5 py-1.5 text-right font-mono tabular-nums ${punto.variacionPrecioPct >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                                {punto.variacionPrecioPct >= 0 ? "+" : ""}
                                {formatPrice(punto.variacionPrecioPct)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <SimularEnCalcLink ticker={seleccion.ticker} />
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
