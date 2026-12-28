"use client";

import { useState } from "react";
import type { FilaExchangeArs } from "@/lib/criptoya/ars";
import type { EstadoDato } from "@/lib/cripto/estado";
import { calcularRutaArbitraje } from "@/lib/cripto/pulsoAnalytics";
import { formatPrice } from "@/lib/format";

function numero(valor: string): number {
  const n = Number(valor.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

interface CalculadoraArbitrajeCriptoProps {
  exchangesArs: EstadoDato<FilaExchangeArs[]>;
  mep: number | null;
  guiaDidactica: boolean;
}

/** Puro sobre datos ya resueltos (`exchangesArs.valor`, ya fetcheado por el servidor) — no pide nada nuevo al tipear. */
export function CalculadoraArbitrajeCripto({ exchangesArs, mep, guiaDidactica }: CalculadoraArbitrajeCriptoProps) {
  const [direccion, setDireccion] = useState<"compra" | "venta">("compra");
  const [monto, setMonto] = useState("100000");

  if (exchangesArs.estado !== "ok") {
    return (
      <div>
        <h3 className="mb-1.5 text-sm font-semibold text-foreground">Calculadora de arbitraje &amp; ruta óptima (ARS ↔ USDT)</h3>
        <p className="text-xs text-muted-foreground">{exchangesArs.detalle}</p>
      </div>
    );
  }

  const rutas = calcularRutaArbitraje(direccion, numero(monto), exchangesArs.valor, mep);
  const mejor = rutas[0];
  const peor = rutas[rutas.length - 1];
  const ahorroPct = mejor && peor && peor.resultado > 0 ? (mejor.resultado / peor.resultado - 1) * 100 : null;

  return (
    <div>
      <h3 className="mb-1.5 text-sm font-semibold text-foreground">Calculadora de arbitraje &amp; ruta óptima (ARS ↔ USDT)</h3>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full border border-border/60 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setDireccion("compra")}
            aria-pressed={direccion === "compra"}
            className={`rounded-full px-3 py-1 font-medium transition-colors ${direccion === "compra" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
          >
            Comprar USDT
          </button>
          <button
            type="button"
            onClick={() => setDireccion("venta")}
            aria-pressed={direccion === "venta"}
            className={`rounded-full px-3 py-1 font-medium transition-colors ${direccion === "venta" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
          >
            Vender USDT
          </button>
        </div>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          Monto ({direccion === "compra" ? "ARS" : "USDT"})
          <input
            type="text"
            inputMode="decimal"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            className="w-28 rounded-md border border-border bg-card/60 px-2 py-1 font-mono tabular-nums text-foreground"
          />
        </label>
      </div>

      {rutas.length > 0 ? (
        <div className="mt-2 flex flex-col gap-1.5">
          {ahorroPct !== null && ahorroPct > 0.05 && (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-200">
              {mejor.etiqueta} te da {ahorroPct.toFixed(2)}% más que la peor opción ({peor.etiqueta}).
            </p>
          )}
          <div className="overflow-x-auto rounded-lg border border-border/50">
            <table className="min-w-full divide-y divide-border/50 text-left text-xs">
              <thead className="bg-card">
                <tr>
                  <th className="px-2.5 py-1.5 text-[0.65rem] font-semibold uppercase tracking-wide text-accent">Exchange</th>
                  <th className="px-2.5 py-1.5 text-right text-[0.65rem] font-semibold uppercase tracking-wide text-accent">Precio</th>
                  <th className="px-2.5 py-1.5 text-right text-[0.65rem] font-semibold uppercase tracking-wide text-accent">
                    {direccion === "compra" ? "USDT obtenidos" : "ARS recibidos"}
                  </th>
                  <th className="px-2.5 py-1.5 text-right text-[0.65rem] font-semibold uppercase tracking-wide text-accent">vs. MEP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {rutas.map((ruta, i) => (
                  <tr key={ruta.etiqueta} className={i === 0 ? "bg-emerald-500/5" : undefined}>
                    <td className="px-2.5 py-1.5 font-medium text-foreground">{ruta.etiqueta}</td>
                    <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-foreground/90">{formatPrice(ruta.precio)}</td>
                    <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-foreground/90">
                      {direccion === "compra" ? ruta.resultado.toFixed(2) : formatPrice(ruta.resultado)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-muted-foreground">
                      {ruta.diferenciaVsMepPct !== null ? `${ruta.diferenciaVsMepPct >= 0 ? "+" : ""}${ruta.diferenciaVsMepPct.toFixed(2)}%` : "N/D"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">Ingresá un monto mayor a 0.</p>
      )}

      {guiaDidactica && (
        <p className="mt-1.5 rounded-md bg-border/20 px-2 py-1 text-[0.7rem] leading-snug text-muted-foreground/90">
          Ordena los mismos exchanges de CriptoYa por el precio que te conviene según la dirección elegida — no incluye comisiones ni límites por operación de cada
          plataforma, que varían y pueden achicar la diferencia real.
        </p>
      )}
    </div>
  );
}
