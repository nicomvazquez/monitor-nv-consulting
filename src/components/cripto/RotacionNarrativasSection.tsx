"use client";

import { useState } from "react";
import type { RotacionNarrativa } from "@/lib/coingecko/categorias";
import type { EstadoDato } from "@/lib/cripto/estado";

function BarraNarrativa({ fila, maxAbs }: { fila: RotacionNarrativa; maxAbs: number }) {
  const anchoPct = (Math.abs(fila.variacion24hPct) / maxAbs) * 100;
  const positivo = fila.variacion24hPct >= 0;

  return (
    <div className="grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-2 text-xs">
      <span className="truncate font-medium text-foreground">{fila.etiqueta}</span>
      <div className="relative h-4 rounded bg-border/30">
        <div
          className={"absolute inset-y-0 rounded " + (positivo ? "left-1/2 bg-emerald-400/70" : "right-1/2 bg-red-400/70")}
          style={{ width: `${anchoPct / 2}%` }}
        />
        <div className="absolute inset-y-0 left-1/2 w-px bg-border" />
      </div>
      <span className={"text-right font-mono tabular-nums font-semibold " + (positivo ? "text-emerald-400" : "text-red-400")}>
        {positivo ? "+" : ""}
        {fila.variacion24hPct.toFixed(1)}%
      </span>
    </div>
  );
}

interface RotacionNarrativasSectionProps {
  narrativas: EstadoDato<RotacionNarrativa[]>;
  guiaDidactica: boolean;
}

/** CoinGecko `/coins/categories` no trae 7D/30D gratis — el toggle existe para elegir el período, pero "7D" siempre degrada a N/D explícito, nunca a un número de otro período con esa etiqueta. */
export function RotacionNarrativasSection({ narrativas, guiaDidactica }: RotacionNarrativasSectionProps) {
  const [periodo, setPeriodo] = useState<"24h" | "7d">("24h");

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Rotación sectorial y narrativas</h3>
        <div className="flex rounded-full border border-border/60 p-0.5 text-[0.65rem]">
          {(["24h", "7d"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriodo(p)}
              aria-pressed={periodo === p}
              className={`rounded-full px-2 py-0.5 font-medium transition-colors ${periodo === p ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
            >
              {p === "24h" ? "24h" : "7D"}
            </button>
          ))}
        </div>
      </div>

      {periodo === "7d" ? (
        <p className="text-xs text-muted-foreground">N/D — CoinGecko no expone variación a 7 días por categoría sin plan pago.</p>
      ) : narrativas.estado === "ok" ? (
        <div className="flex flex-col gap-2">
          {narrativas.valor.map((fila) => (
            <BarraNarrativa key={fila.etiqueta} fila={fila} maxAbs={Math.max(...narrativas.valor.map((f) => Math.abs(f.variacion24hPct)), 1)} />
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">{narrativas.detalle}</p>
      )}
      {guiaDidactica && (
        <p className="mt-1.5 rounded-md bg-border/20 px-2 py-1 text-[0.7rem] leading-snug text-muted-foreground/90">
          Compara cuánto subió o bajó el market cap de cada categoría en 24h — ayuda a ver qué narrativa está liderando el flujo de plata hoy.
        </p>
      )}
    </div>
  );
}
