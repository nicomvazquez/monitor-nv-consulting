"use client";

import { useMemo, useState } from "react";
import { formatPrice } from "@/lib/format";

const claseCampo =
  "min-h-9 w-full rounded-lg border border-border/60 bg-card/40 px-2.5 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

function numero(valor: string): number {
  const n = Number(valor.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">{etiqueta}</span>
      {children}
    </label>
  );
}

/**
 * Calculadora rápida de posición y riesgo, dentro del drawer de detalle de
 * un papel. Todo el cálculo es local (sin red): el usuario carga un monto o
 * una cantidad de nominales, un stop-loss y un take-profit en %, y una
 * comisión estimada — y ve el riesgo/beneficio en pesos y la relación entre
 * ambos. No persiste nada ni manda nada a ningún lado.
 */
export function CalculadoraRiesgoPosicion({ precioEntradaInicial }: { precioEntradaInicial: number }) {
  const [modo, setModo] = useState<"monto" | "nominales">("monto");
  const [monto, setMonto] = useState("100000");
  const [nominales, setNominales] = useState("100");
  const [precioEntrada, setPrecioEntrada] = useState(() => String(Math.round(precioEntradaInicial * 100) / 100));
  const [stopLossPct, setStopLossPct] = useState("5");
  const [takeProfitPct, setTakeProfitPct] = useState("10");
  const [comisionPct, setComisionPct] = useState("0.5");

  const resultado = useMemo(() => {
    const entrada = numero(precioEntrada);
    if (entrada <= 0) return null;

    const cantidadNominales = modo === "nominales" ? numero(nominales) : numero(monto) / entrada;
    const montoInvertido = cantidadNominales * entrada;
    const comision = numero(comisionPct) / 100;

    const precioStop = entrada * (1 - numero(stopLossPct) / 100);
    const precioTp = entrada * (1 + numero(takeProfitPct) / 100);

    const comisionEntrada = montoInvertido * comision;
    const valorAlStop = cantidadNominales * precioStop;
    const valorAlTp = cantidadNominales * precioTp;

    const perdidaNeta = valorAlStop - montoInvertido - comisionEntrada - valorAlStop * comision;
    const gananciaNeta = valorAlTp - montoInvertido - comisionEntrada - valorAlTp * comision;
    const riesgoBeneficio = perdidaNeta < 0 ? Math.abs(gananciaNeta / perdidaNeta) : null;

    return { cantidadNominales, montoInvertido, precioStop, precioTp, perdidaNeta, gananciaNeta, riesgoBeneficio };
  }, [modo, monto, nominales, precioEntrada, stopLossPct, takeProfitPct, comisionPct]);

  return (
    <div className="flex flex-col gap-3">
      <div className="inline-flex w-fit gap-1 rounded-lg border border-border bg-card/40 p-1">
        <button
          type="button"
          onClick={() => setModo("monto")}
          className={`min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors ${modo === "monto" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
        >
          Por monto
        </button>
        <button
          type="button"
          onClick={() => setModo("nominales")}
          className={`min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors ${modo === "nominales" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
        >
          Por nominales
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {modo === "monto" ? (
          <Campo etiqueta="Monto a invertir (ARS)">
            <input type="number" min="0" value={monto} onChange={(e) => setMonto(e.target.value)} className={claseCampo} />
          </Campo>
        ) : (
          <Campo etiqueta="Cantidad de nominales">
            <input type="number" min="0" value={nominales} onChange={(e) => setNominales(e.target.value)} className={claseCampo} />
          </Campo>
        )}
        <Campo etiqueta="Precio de entrada">
          <input type="number" min="0" step="0.01" value={precioEntrada} onChange={(e) => setPrecioEntrada(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Stop-loss (%)">
          <input type="number" min="0" step="0.5" value={stopLossPct} onChange={(e) => setStopLossPct(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Take-profit (%)">
          <input type="number" min="0" step="0.5" value={takeProfitPct} onChange={(e) => setTakeProfitPct(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Comisión estimada (%, ida + vuelta)">
          <input type="number" min="0" step="0.1" value={comisionPct} onChange={(e) => setComisionPct(e.target.value)} className={claseCampo} />
        </Campo>
      </div>

      {resultado && (
        <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border/60 bg-card/40 p-3 sm:grid-cols-4">
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Invertido</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-foreground">{formatPrice(resultado.montoInvertido)}</p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Precio stop</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-red-400">{formatPrice(resultado.precioStop)}</p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Precio objetivo</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-emerald-400">{formatPrice(resultado.precioTp)}</p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Riesgo / beneficio</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
              {resultado.riesgoBeneficio != null ? `1 : ${resultado.riesgoBeneficio.toFixed(2)}` : "-"}
            </p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Pérdida si da el stop</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-red-400">{formatPrice(resultado.perdidaNeta)}</p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Ganancia si da el objetivo</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-emerald-400">{formatPrice(resultado.gananciaNeta)}</p>
          </div>
        </div>
      )}

      <p className="text-[0.65rem] text-muted-foreground/60">
        Estimación simplificada (no contempla impuestos ni deslizamiento de precio) — pensada para dimensionar la operación, no como
        asesoramiento de inversión.
      </p>
    </div>
  );
}
