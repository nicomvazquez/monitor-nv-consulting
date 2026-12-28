import type { FilaExchangeArs } from "@/lib/criptoya/ars";
import type { EstadoDato } from "@/lib/cripto/estado";
import type { KpiDolarCriptoArs } from "@/lib/cripto/kpis";
import { formatPrice } from "@/lib/format";

function BarraComparativa({ etiqueta, valor, maxValor }: { etiqueta: string; valor: number; maxValor: number }) {
  return (
    <div className="grid grid-cols-[3.5rem_1fr_5rem] items-center gap-2 text-xs">
      <span className="font-medium text-foreground">{etiqueta}</span>
      <div className="h-3 rounded bg-border/30">
        <div className="h-3 rounded bg-accent/70" style={{ width: `${(valor / maxValor) * 100}%` }} />
      </div>
      <span className="text-right font-mono tabular-nums text-foreground/90">{formatPrice(valor)}</span>
    </div>
  );
}

function calloutBrecha(brechaAbsPct: number): { texto: string; tono: string } {
  if (brechaAbsPct < 0.5) return { texto: "Brecha chica (< 0,5%): calma cambiaria, el dólar cripto arbitra bien contra el MEP.", tono: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200" };
  if (brechaAbsPct > 2) return { texto: "Brecha grande (> 2%): demanda de cobertura vía cripto por encima del circuito MEP/CCL habitual.", tono: "border-amber-500/30 bg-amber-500/10 text-amber-200" };
  return { texto: "Brecha intermedia: arbitraje parcial entre el dólar cripto y el MEP.", tono: "border-border bg-card/40 text-foreground/80" };
}

interface ContextoArgentinaSectionProps {
  dolarCriptoArs: EstadoDato<KpiDolarCriptoArs>;
  exchangesArs: EstadoDato<FilaExchangeArs[]>;
  mep: number | null;
  ccl: number | null;
  guiaDidactica: boolean;
}

export function ContextoArgentinaSection({ dolarCriptoArs, exchangesArs, mep, ccl, guiaDidactica }: ContextoArgentinaSectionProps) {
  const venta = dolarCriptoArs.estado === "ok" ? dolarCriptoArs.valor.mejorReferencia.venta : null;
  const valoresComparables = [venta, mep, ccl].filter((v): v is number => v !== null);
  const maxValor = valoresComparables.length > 0 ? Math.max(...valoresComparables) : 1;

  const filas = exchangesArs.estado === "ok" ? exchangesArs.valor : [];
  const mejorCompraEtiqueta = filas.length > 0 ? filas.reduce((a, b) => (b.venta < a.venta ? b : a)).etiqueta : null;
  const mejorVentaEtiqueta = filas.length > 0 ? filas.reduce((a, b) => (b.compra > a.compra ? b : a)).etiqueta : null;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="mb-1.5 text-sm font-semibold text-foreground">Dólar cripto vs. MEP vs. CCL</h3>
        {venta !== null || mep !== null || ccl !== null ? (
          <div className="flex flex-col gap-1.5">
            {venta !== null && <BarraComparativa etiqueta="Cripto" valor={venta} maxValor={maxValor} />}
            {mep !== null && <BarraComparativa etiqueta="MEP" valor={mep} maxValor={maxValor} />}
            {ccl !== null && <BarraComparativa etiqueta="CCL" valor={ccl} maxValor={maxValor} />}
            <p className="mt-0.5 text-[0.65rem] text-muted-foreground/70">
              Sin serie histórica gratuita para USDT/ARS — comparación de valores actuales, no evolución en el tiempo.
            </p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Faltan datos para comparar.</p>
        )}
      </div>

      {dolarCriptoArs.estado === "ok" && (
        <div role="note" className={"rounded-lg border px-3 py-2 text-xs " + calloutBrecha(Math.abs(dolarCriptoArs.valor.brechaVsMepPct)).tono}>
          {calloutBrecha(Math.abs(dolarCriptoArs.valor.brechaVsMepPct)).texto}
        </div>
      )}

      <div>
        <h3 className="mb-1.5 text-sm font-semibold text-foreground">Spread y liquidez por exchange / P2P (USDT/ARS)</h3>
        {exchangesArs.estado === "ok" ? (
          <div className="overflow-x-auto rounded-lg border border-border/50">
            <table className="min-w-full divide-y divide-border/50 text-left text-xs">
              <thead className="bg-card">
                <tr>
                  <th scope="col" className="px-2.5 py-1.5 text-[0.65rem] font-semibold uppercase tracking-wide text-accent">
                    Exchange
                  </th>
                  <th scope="col" className="px-2.5 py-1.5 text-right text-[0.65rem] font-semibold uppercase tracking-wide text-accent">
                    Compra
                  </th>
                  <th scope="col" className="px-2.5 py-1.5 text-right text-[0.65rem] font-semibold uppercase tracking-wide text-accent">
                    Venta
                  </th>
                  <th scope="col" className="px-2.5 py-1.5 text-right text-[0.65rem] font-semibold uppercase tracking-wide text-accent">
                    Spread
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {exchangesArs.valor.map((fila) => (
                  <tr key={fila.etiqueta}>
                    <td className="px-2.5 py-1.5 font-medium text-foreground">
                      <span className="flex items-center gap-1.5">
                        {fila.etiqueta}
                        {fila.etiqueta === mejorCompraEtiqueta && (
                          <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[0.6rem] font-semibold text-emerald-300" title="Precio más bajo para comprar USDT (venta del exchange)">
                            Mejor compra
                          </span>
                        )}
                        {fila.etiqueta === mejorVentaEtiqueta && (
                          <span className="rounded-full bg-sky-500/15 px-1.5 py-0.5 text-[0.6rem] font-semibold text-sky-300" title="Precio más alto para vender USDT (compra del exchange)">
                            Mejor venta
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-foreground/90">{formatPrice(fila.compra)}</td>
                    <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-foreground/90">{formatPrice(fila.venta)}</td>
                    <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-muted-foreground">{fila.spreadPct.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{exchangesArs.detalle}</p>
        )}
        {guiaDidactica && (
          <p className="mt-1.5 rounded-md bg-border/20 px-2 py-1 text-[0.7rem] leading-snug text-muted-foreground/90">
            &quot;Compra&quot; y &quot;Venta&quot; son del exchange, no tuyos: si vos querés comprar USDT pagás su &quot;Venta&quot;; si querés vender, cobrás su &quot;Compra&quot;.
            Por eso &quot;Mejor compra&quot; (para vos) marca la fila con menor &quot;Venta&quot;, y &quot;Mejor venta&quot; marca la de mayor &quot;Compra&quot;.
          </p>
        )}
      </div>
    </div>
  );
}
