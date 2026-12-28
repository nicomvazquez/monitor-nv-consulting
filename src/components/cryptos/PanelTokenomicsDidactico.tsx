import { calcularFdvMcapRatio, UMBRAL_ALERTA_FDV_MCAP, type FilaScreenerCripto } from "@/lib/cripto/screenerAnalytics";

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-card/40 p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-accent">{titulo}</h3>
      {children}
    </div>
  );
}

/**
 * Panel lateral del screener: próximos unlocks (sin fuente gratuita real —
 * se documenta, no se inventa), alerta de dilución FDV/MCap sobre lo que el
 * usuario está viendo ahora mismo (dato real, derivado de las filas), y
 * guías didácticas cortas.
 */
export function PanelTokenomicsDidactico({ filas }: { filas: FilaScreenerCripto[] }) {
  const diluidas = filas
    .map((f) => ({ fila: f, ratio: calcularFdvMcapRatio(f.onChain.fdvUsd, f.onChain.marketCapUsd) }))
    .filter((x): x is { fila: FilaScreenerCripto; ratio: number } => x.ratio != null && x.ratio > UMBRAL_ALERTA_FDV_MCAP)
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-3">
      <Bloque titulo="Próximos unlocks (30-90 días)">
        <p className="text-xs text-muted-foreground">
          N/D — no encontramos una API gratuita y sin key con el calendario de unlocks (fecha/monto/% circulante). Ese dato suele requerir un
          proveedor pago (Tokenomist, Messari). Se deja listo para conectar ahí cuando haya acceso.
        </p>
      </Bloque>

      <Bloque titulo="FDV vs. Market Cap: dilución">
        <p className="text-xs text-muted-foreground">
          El Market Cap valúa solo el supply circulante; el FDV (Fully Diluted Valuation) valúa el supply máximo, como si ya estuviera todo emitido.
          Un ratio FDV/MCap alto implica que falta emitir mucho token — presión de venta futura cuando eso se desbloquee y entre en circulación.
        </p>
        {diluidas.length > 0 ? (
          <ul className="flex flex-col gap-1 pt-1">
            {diluidas.map(({ fila, ratio }) => (
              <li key={fila.simbolo} className="flex items-center justify-between text-xs">
                <span className="font-sans font-medium text-foreground">{fila.simbolo}</span>
                <span className="rounded border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 font-mono tabular-nums text-amber-400">{ratio.toFixed(2)}x</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[0.7rem] text-muted-foreground/70">Ninguna de las filas visibles supera {UMBRAL_ALERTA_FDV_MCAP}x ahora mismo.</p>
        )}
      </Bloque>

      <Bloque titulo="MVRV Z-Score: guía de lectura">
        <p className="text-xs text-muted-foreground">
          Compara el valor de mercado contra el &ldquo;valor realizado&rdquo; (costo base agregado de los holders). Por debajo de 1.0: zona de acumulación
          histórica. Entre 1.0 y 3.0: zona neutral. Por encima de 3.5: sobrecalentado, zonas donde históricamente hubo techos de ciclo.
        </p>
        <p className="text-[0.7rem] text-muted-foreground/70">N/D en este panel: el valor realizado no está disponible gratis (Glassnode/CryptoQuant cobran por este dato).</p>
      </Bloque>
    </div>
  );
}
