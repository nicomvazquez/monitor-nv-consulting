import type { EstadoDato } from "@/lib/cripto/estado";
import type { ResumenStablecoins } from "@/lib/defillama/stablecoins";
import { formatVolumen } from "@/lib/format";

function interpretarCorrelacion(r: number): string {
  if (r >= 0.5) return "fuerte positiva";
  if (r >= 0.2) return "positiva moderada";
  if (r > -0.2) return "débil / sin relación clara";
  if (r > -0.5) return "negativa moderada";
  return "fuerte negativa";
}

function FilaCorrelacion({ etiqueta, valor }: { etiqueta: string; valor: number | null }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{etiqueta}</span>
      {valor !== null ? (
        <span className="font-mono tabular-nums text-foreground">
          {valor >= 0 ? "+" : ""}
          {valor.toFixed(2)} <span className="text-muted-foreground/70">({interpretarCorrelacion(valor)})</span>
        </span>
      ) : (
        <span className="text-muted-foreground/50" title="Historial en común insuficiente para una correlación confiable.">
          N/D
        </span>
      )}
    </div>
  );
}

interface StablecoinsCorrelacionSectionProps {
  stablecoins: EstadoDato<ResumenStablecoins>;
  correlacionBtcNasdaq: number | null;
  correlacionBtcOro: number | null;
  guiaDidactica: boolean;
}

export function StablecoinsCorrelacionSection({ stablecoins, correlacionBtcNasdaq, correlacionBtcOro, guiaDidactica }: StablecoinsCorrelacionSectionProps) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="mb-1.5 text-sm font-semibold text-foreground">Flujo neto de stablecoins (7D)</h3>
        {stablecoins.estado === "ok" ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-lg font-bold tabular-nums text-foreground">US$ {formatVolumen(stablecoins.valor.totalUsd)}</span>
              <span className={"font-mono text-xs font-semibold tabular-nums " + (stablecoins.valor.variacion7dUsd >= 0 ? "text-emerald-400" : "text-red-400")}>
                {stablecoins.valor.variacion7dUsd >= 0 ? "+" : "-"}US$ {formatVolumen(Math.abs(stablecoins.valor.variacion7dUsd))} (7D)
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {stablecoins.valor.lideres.map((l) => (
                <div key={l.simbolo} className="flex items-center justify-between text-[0.7rem]">
                  <span className="text-muted-foreground">{l.simbolo}</span>
                  <span className="font-mono tabular-nums text-foreground/90">US$ {formatVolumen(l.circulanteUsd)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{stablecoins.detalle}</p>
        )}
        {guiaDidactica && (
          <p className="mt-1.5 rounded-md bg-border/20 px-2 py-1 text-[0.7rem] leading-snug text-muted-foreground/90">
            Más supply de stablecoins entrando (variación positiva) suele leerse como &quot;pólvora seca&quot; esperando para comprar cripto. Cayendo: plata saliendo del
            ecosistema hacia fiat.
          </p>
        )}
      </div>

      <div>
        <h3 className="mb-1.5 text-sm font-semibold text-foreground">Correlación BTC vs. macro (90D, retornos diarios)</h3>
        <div className="flex flex-col gap-1">
          <FilaCorrelacion etiqueta="BTC vs. Nasdaq" valor={correlacionBtcNasdaq} />
          <FilaCorrelacion etiqueta="BTC vs. Oro" valor={correlacionBtcOro} />
        </div>
        {guiaDidactica && (
          <p className="mt-1.5 rounded-md bg-border/20 px-2 py-1 text-[0.7rem] leading-snug text-muted-foreground/90">
            Correlación de Pearson sobre retornos diarios de los últimos ~90 días, de -1 (se mueven siempre al revés) a +1 (se mueven siempre juntos). Cerca de 0: sin
            relación lineal clara.
          </p>
        )}
      </div>
    </div>
  );
}
