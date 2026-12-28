"use client";

import { useMemo, useState } from "react";
import { formatPrice } from "@/lib/format";

const claseCampo =
  "min-h-9 w-full rounded-lg border border-border/60 bg-card/40 px-2.5 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

function numero(valor: string): number {
  const n = Number(valor.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/** 2 decimales fijos redondea a "0" cualquier memecoin de precio sub-centavo (ej. PEPE, SHIB) — acá se ajusta la cantidad de decimales a la magnitud del precio para no perder el valor de entrada por defecto. */
function precioInicialLegible(precio: number): string {
  if (precio <= 0) return "0";
  const decimales = precio < 1 ? Math.min(10, Math.max(2, 2 - Math.floor(Math.log10(precio)))) : 2;
  return String(Number(precio.toFixed(decimales)));
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">{etiqueta}</span>
      {children}
    </label>
  );
}

function Toggle<T extends string>({ opciones, valor, onCambiar }: { opciones: { id: T; etiqueta: string }[]; valor: T; onCambiar: (v: T) => void }) {
  return (
    <div className="inline-flex w-fit gap-1 rounded-lg border border-border bg-card/40 p-1">
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onCambiar(o.id)}
          className={`min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors ${valor === o.id ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
        >
          {o.etiqueta}
        </button>
      ))}
    </div>
  );
}

/**
 * Misma mecánica que `CalculadoraRiesgoPosicion` (acciones), extendida para
 * cripto: capital en USD o ARS cripto (vía `tasaArs`), apalancamiento
 * opcional y dirección Long/Short — necesaria porque el precio de
 * liquidación depende de hacia dónde se abre la posición. No es una
 * modificación de la calculadora de acciones: ahí no existe apalancamiento,
 * así que el modelo de riesgo es distinto, no una variante del mismo.
 */
export function CalculadoraRiesgoPosicionCripto({ precioEntradaInicial, tasaArs }: { precioEntradaInicial: number; tasaArs: number | null }) {
  const [unidad, setUnidad] = useState<"usd" | "ars">("usd");
  const [direccion, setDireccion] = useState<"long" | "short">("long");
  const [monto, setMonto] = useState("1000");
  const [precioEntrada, setPrecioEntrada] = useState(() => precioInicialLegible(precioEntradaInicial));
  const [apalancamiento, setApalancamiento] = useState("1");
  const [stopLossPct, setStopLossPct] = useState("5");
  const [takeProfitPct, setTakeProfitPct] = useState("10");
  const [comisionPct, setComisionPct] = useState("0.1");

  const resultado = useMemo(() => {
    const entrada = numero(precioEntrada);
    const leverage = Math.max(1, numero(apalancamiento));
    if (entrada <= 0) return null;

    const montoUsd = unidad === "ars" && tasaArs ? numero(monto) / tasaArs : numero(monto);
    const notional = montoUsd * leverage;
    const cantidadNominales = notional / entrada;
    const comision = numero(comisionPct) / 100;

    const signo = direccion === "long" ? 1 : -1;
    const precioStop = entrada * (1 - signo * (numero(stopLossPct) / 100));
    const precioTp = entrada * (1 + signo * (numero(takeProfitPct) / 100));
    // Liquidación simplificada (margen aislado, sin margen de mantenimiento): entrada ± entrada/leverage según la dirección.
    const precioLiquidacion = leverage > 1 ? entrada * (1 - signo / leverage) : null;

    const comisionApertura = notional * comision;
    const pnlEn = (precio: number) => signo * cantidadNominales * (precio - entrada);
    const perdidaNetaUsd = pnlEn(precioStop) - comisionApertura - Math.abs(cantidadNominales * precioStop) * comision;
    const gananciaNetaUsd = pnlEn(precioTp) - comisionApertura - Math.abs(cantidadNominales * precioTp) * comision;
    const riesgoBeneficio = perdidaNetaUsd < 0 ? Math.abs(gananciaNetaUsd / perdidaNetaUsd) : null;

    const aUnidad = (usd: number) => (unidad === "ars" && tasaArs ? usd * tasaArs : usd);
    return {
      montoInvertido: aUnidad(montoUsd),
      precioStop,
      precioTp,
      precioLiquidacion,
      perdidaNeta: aUnidad(perdidaNetaUsd),
      gananciaNeta: aUnidad(gananciaNetaUsd),
      riesgoBeneficio,
    };
  }, [unidad, tasaArs, direccion, monto, precioEntrada, apalancamiento, stopLossPct, takeProfitPct, comisionPct]);

  const prefijo = unidad === "ars" ? "AR$" : "US$";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Toggle
          opciones={[
            { id: "usd" as const, etiqueta: "Capital en USD" },
            { id: "ars" as const, etiqueta: "Capital en ARS cripto" },
          ]}
          valor={unidad}
          onCambiar={setUnidad}
        />
        <Toggle
          opciones={[
            { id: "long" as const, etiqueta: "Long" },
            { id: "short" as const, etiqueta: "Short" },
          ]}
          valor={direccion}
          onCambiar={setDireccion}
        />
      </div>
      {unidad === "ars" && !tasaArs && <p className="text-[0.65rem] text-amber-400">Sin cotización de dólar cripto disponible — se muestra en USD igual.</p>}

      <div className="grid grid-cols-2 gap-2.5">
        <Campo etiqueta={`Capital (${prefijo})`}>
          <input type="number" min="0" value={monto} onChange={(e) => setMonto(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Precio de entrada (USD)">
          <input type="number" min="0" step="0.01" value={precioEntrada} onChange={(e) => setPrecioEntrada(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Apalancamiento (x, opcional)">
          <input type="number" min="1" step="1" value={apalancamiento} onChange={(e) => setApalancamiento(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Comisión estimada (%, ida + vuelta)">
          <input type="number" min="0" step="0.01" value={comisionPct} onChange={(e) => setComisionPct(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Stop-loss (%)">
          <input type="number" min="0" step="0.5" value={stopLossPct} onChange={(e) => setStopLossPct(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Take-profit (%)">
          <input type="number" min="0" step="0.5" value={takeProfitPct} onChange={(e) => setTakeProfitPct(e.target.value)} className={claseCampo} />
        </Campo>
      </div>

      {resultado && (
        <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border/60 bg-card/40 p-3 sm:grid-cols-4">
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Invertido</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
              {prefijo} {formatPrice(resultado.montoInvertido)}
            </p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Precio stop</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-red-400">US$ {formatPrice(resultado.precioStop)}</p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Precio objetivo</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-emerald-400">US$ {formatPrice(resultado.precioTp)}</p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Liquidación estimada</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-foreground">{resultado.precioLiquidacion != null ? `US$ ${formatPrice(resultado.precioLiquidacion)}` : "—"}</p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Riesgo / beneficio</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-foreground">{resultado.riesgoBeneficio != null ? `1 : ${resultado.riesgoBeneficio.toFixed(2)}` : "-"}</p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Pérdida si da el stop</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-red-400">
              {prefijo} {formatPrice(resultado.perdidaNeta)}
            </p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Ganancia si da el objetivo</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-emerald-400">
              {prefijo} {formatPrice(resultado.gananciaNeta)}
            </p>
          </div>
        </div>
      )}

      <p className="text-[0.65rem] text-muted-foreground/60">
        Estimación simplificada (margen aislado, sin margen de mantenimiento ni funding acumulado) — pensada para dimensionar la operación, no
        como asesoramiento de inversión. La liquidación real de tu exchange puede diferir.
      </p>
    </div>
  );
}
