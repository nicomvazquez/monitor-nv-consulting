import { formatPercent, formatPrice } from "@/lib/format";
import type { EstadoDato } from "@/lib/cripto/estado";
import type { DolaresResumen } from "@/lib/resumenDia/datos";

function BarraDolar({ etiqueta, valor, maxValor }: { etiqueta: string; valor: number; maxValor: number }) {
  return (
    <div className="grid grid-cols-[4rem_1fr_5.5rem] items-center gap-2 text-xs">
      <span className="font-medium text-foreground">{etiqueta}</span>
      <div className="h-3 rounded bg-border/30">
        <div className="h-3 rounded bg-accent/70" style={{ width: `${(valor / maxValor) * 100}%` }} />
      </div>
      <span className="text-right font-mono tabular-nums text-foreground/90">{formatPrice(valor)}</span>
    </div>
  );
}

function calloutBrecha(brechaPct: number): { texto: string; tono: string } {
  if (brechaPct < 5) return { texto: "Brecha chica (< 5%): calma cambiaria relativa.", tono: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200" };
  if (brechaPct > 20) return { texto: "Brecha grande (> 20%): tensión cambiaria — el blue se despega del oficial.", tono: "border-amber-500/30 bg-amber-500/10 text-amber-200" };
  return { texto: "Brecha intermedia entre el oficial y el blue.", tono: "border-border bg-card/40 text-foreground/80" };
}

export function ContextoCambiarioResumenDia({ dolares }: { dolares: EstadoDato<DolaresResumen> }) {
  if (dolares.estado !== "ok") {
    return (
      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-semibold text-foreground">Contexto cambiario</h4>
        <p className="text-xs text-muted-foreground">{dolares.detalle}</p>
      </div>
    );
  }

  const { oficial, blue, mep, ccl, brechaBlueOficialPct } = dolares.valor;
  const maxValor = Math.max(oficial.venta, blue.venta, mep.venta, ccl.venta);
  const callout = calloutBrecha(brechaBlueOficialPct);

  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold text-foreground">Contexto cambiario</h4>
      <div className="flex flex-col gap-1.5">
        <BarraDolar etiqueta="Oficial" valor={oficial.venta} maxValor={maxValor} />
        <BarraDolar etiqueta="Blue" valor={blue.venta} maxValor={maxValor} />
        <BarraDolar etiqueta="MEP" valor={mep.venta} maxValor={maxValor} />
        <BarraDolar etiqueta="CCL" valor={ccl.venta} maxValor={maxValor} />
      </div>
      <div className={`rounded-lg border px-3 py-2 text-xs ${callout.tono}`}>
        Brecha blue vs. oficial: <span className="font-mono font-semibold tabular-nums">{formatPercent(brechaBlueOficialPct)}</span>. {callout.texto}
      </div>
    </div>
  );
}
