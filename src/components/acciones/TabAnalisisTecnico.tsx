import type { IndicadoresTecnicos } from "@/lib/iol/equityAnalytics";
import { formatPrice } from "@/lib/format";
import { BloqueTecnicoAccion } from "./BloqueTecnicoAccion";

function FilaMedia({ etiqueta, valor, distanciaPct }: { etiqueta: string; valor: number | null; distanciaPct: number | null }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border/30 py-1.5 last:border-b-0">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
        <span className="text-foreground">{valor != null ? formatPrice(valor) : "-"}</span>
        {distanciaPct != null && (
          <span className={distanciaPct >= 0 ? "text-emerald-400" : "text-red-400"}>
            ({distanciaPct >= 0 ? "+" : ""}
            {distanciaPct.toFixed(1)}%)
          </span>
        )}
      </div>
    </div>
  );
}

/** Pestaña "Análisis técnico": tabla de medias móviles (SMA/EMA) + volatilidad/beta + el mismo bloque de indicadores que el "Termómetro técnico" y el drawer, en un formato más detallado. */
export function TabAnalisisTecnico({
  tecnicos,
  sma50,
  sma200,
  beta,
  ultimoPrecio,
}: {
  tecnicos: IndicadoresTecnicos | null;
  sma50: number | null;
  sma200: number | null;
  beta: number | null;
  ultimoPrecio: number | null;
}) {
  const distancia = (valor: number | null) => (valor != null && ultimoPrecio ? ((ultimoPrecio - valor) / valor) * 100 : null);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Medias móviles</h3>
        <div className="rounded-xl border border-border/60 bg-card/40 px-3">
          <FilaMedia etiqueta="EMA 20" valor={tecnicos?.ema20 ?? null} distanciaPct={tecnicos?.distanciaEma20 ?? null} />
          <FilaMedia etiqueta="EMA 50" valor={tecnicos?.ema50 ?? null} distanciaPct={tecnicos?.distanciaEma50 ?? null} />
          <FilaMedia etiqueta="EMA 200" valor={tecnicos?.ema200 ?? null} distanciaPct={tecnicos?.distanciaEma200 ?? null} />
          <FilaMedia etiqueta="SMA 50" valor={sma50} distanciaPct={distancia(sma50)} />
          <FilaMedia etiqueta="SMA 200" valor={sma200} distanciaPct={distancia(sma200)} />
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl border border-border/60 bg-card/40 px-3 py-2">
          <span className="text-xs text-muted-foreground">Beta (vs. mercado)</span>
          <span className="font-mono text-xs font-semibold tabular-nums text-foreground">{beta != null ? beta.toFixed(2) : "-"}</span>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Momentum, volatilidad y confluencia</h3>
        <BloqueTecnicoAccion tecnicos={tecnicos} />
      </div>
    </div>
  );
}
