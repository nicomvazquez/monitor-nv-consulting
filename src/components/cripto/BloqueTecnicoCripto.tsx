import type { ConfluenciaTecnica } from "@/lib/iol/equityAnalytics";

/** Subconjunto de `IndicadoresTecnicos` (acciones) que este bloque realmente usa — así también lo puede alimentar `FilaScreenerCripto.tecnico` (el screener), sin cargar los valores crudos de EMA que acá no se muestran. */
export interface DatosTecnicosCripto {
  rsi14: number | null;
  rvol20: number | null;
  distanciaEma20: number | null;
  distanciaEma50: number | null;
  distanciaEma200: number | null;
  atr14Porcentual: number | null;
  drawdown52Semanas: number | null;
  confluencia: ConfluenciaTecnica | null;
}

function BadgeConfluencia({ score }: { score: number }) {
  const clase = score > 0 ? "border-emerald-400/25 bg-emerald-400/15 text-emerald-400" : score < 0 ? "border-red-400/25 bg-red-400/15 text-red-400" : "border-border bg-white/5 text-muted-foreground";
  const texto = score > 0 ? "Confluencia alcista" : score < 0 ? "Confluencia bajista" : "Confluencia neutral";
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${clase}`}>{texto}</span>;
}

function FilaIndicador({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex items-center justify-between gap-2 py-1">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <span className="font-mono text-xs font-semibold tabular-nums text-foreground">{valor}</span>
    </div>
  );
}

/** Mismo paquete que `DrawerAccion` (acciones), calculado acá desde klines diarios de Binance en vez de OHLCV de Yahoo — las funciones puras (`calcularIndicadoresTecnicos`) son las mismas. */
export function BloqueTecnicoCripto({ tecnicos }: { tecnicos: DatosTecnicosCripto | null }) {
  if (!tecnicos) {
    return <p className="text-sm text-muted-foreground">Sin histórico suficiente para calcular indicadores técnicos.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {tecnicos.confluencia && (
        <div className="flex items-center justify-between">
          <BadgeConfluencia score={tecnicos.confluencia.score} />
        </div>
      )}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl border border-border/60 bg-card/40 p-3">
        <FilaIndicador etiqueta="RSI (14)" valor={tecnicos.rsi14 != null ? tecnicos.rsi14.toFixed(0) : "-"} />
        <FilaIndicador etiqueta="RVOL (20)" valor={tecnicos.rvol20 != null ? `${tecnicos.rvol20.toFixed(2)}×` : "-"} />
        <FilaIndicador etiqueta="Dist. EMA 20" valor={tecnicos.distanciaEma20 != null ? `${tecnicos.distanciaEma20 >= 0 ? "+" : ""}${tecnicos.distanciaEma20.toFixed(1)}%` : "-"} />
        <FilaIndicador etiqueta="Dist. EMA 50" valor={tecnicos.distanciaEma50 != null ? `${tecnicos.distanciaEma50 >= 0 ? "+" : ""}${tecnicos.distanciaEma50.toFixed(1)}%` : "-"} />
        <FilaIndicador etiqueta="Dist. EMA 200" valor={tecnicos.distanciaEma200 != null ? `${tecnicos.distanciaEma200 >= 0 ? "+" : ""}${tecnicos.distanciaEma200.toFixed(1)}%` : "-"} />
        <FilaIndicador etiqueta="ATR (14)" valor={tecnicos.atr14Porcentual != null ? `${tecnicos.atr14Porcentual.toFixed(1)}%` : "-"} />
        <FilaIndicador etiqueta="Drawdown 52 sem." valor={tecnicos.drawdown52Semanas != null ? `${tecnicos.drawdown52Semanas.toFixed(1)}%` : "-"} />
      </div>
      {tecnicos.confluencia && tecnicos.confluencia.detalle.length > 0 && (
        <ul className="flex flex-col gap-1 text-[0.72rem] text-muted-foreground">
          {tecnicos.confluencia.detalle.map((linea: string) => (
            <li key={linea}>• {linea}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
