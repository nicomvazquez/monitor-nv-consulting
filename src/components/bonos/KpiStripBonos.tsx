import type { RiesgoPais } from "@/lib/argentinadatos/types";
import type { KpiDolarImplicito, KpiHardDollar, KpiTasaCortaPesos, ProximoVencimiento } from "@/lib/bonos/kpis";
import type { EstadoDato } from "@/lib/bonos/estado";
import { formatPrice } from "@/lib/format";
import { CeldaEstadoDato } from "./CeldaEstadoDato";

function Tarjeta({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-[110px] flex-col gap-1.5 rounded-xl border border-border bg-card/40 px-3 py-2.5 transition-colors hover:border-accent/25">{children}</div>;
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return <p className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">{children}</p>;
}

function Valor({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-lg font-bold tabular-nums text-foreground">{children}</p>;
}

function Detalle({ children }: { children: React.ReactNode }) {
  return <p className="text-[0.7rem] text-muted-foreground/80">{children}</p>;
}

interface KpiStripBonosProps {
  riesgoPais: EstadoDato<RiesgoPais>;
  hardDollar: EstadoDato<KpiHardDollar>;
  tasaCortaPesos: EstadoDato<KpiTasaCortaPesos>;
  dolarImplicito: EstadoDato<KpiDolarImplicito>;
  proximosVencimientos: EstadoDato<ProximoVencimiento[]>;
}

/** Franja de KPIs del panel de bonos: cada tarjeta respeta el estado de su dato (nunca muestra un número sin insumo real detrás) — ver `lib/bonos/kpis.ts`. */
export function KpiStripBonos({ riesgoPais, hardDollar, tasaCortaPesos, dolarImplicito, proximosVencimientos }: KpiStripBonosProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      <Tarjeta>
        <Etiqueta>Riesgo país</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={riesgoPais} formatear={(v) => `${v.valor.toLocaleString("es-AR")} pb`} />
        </Valor>
        {riesgoPais.estado === "ok" && <Detalle>{riesgoPais.valor.fecha}</Detalle>}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Hard dollar (AL30/GD30)</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={hardDollar} formatear={(v) => `${v.spreadPp >= 0 ? "+" : ""}${formatPrice(v.spreadPp)} pp`} />
        </Valor>
        {hardDollar.estado === "ok" && (
          <Detalle>
            Ley local {formatPrice(hardDollar.valor.tirLocal)}% vs. NY {formatPrice(hardDollar.valor.tirNy)}%
          </Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Tasa corta pesos</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={tasaCortaPesos} formatear={(v) => `${formatPrice(v.lecapTem)}%`} />
        </Valor>
        {tasaCortaPesos.estado === "ok" && (
          <Detalle>
            {tasaCortaPesos.valor.lecapTicker} (TEM) vs. caución {tasaCortaPesos.valor.caucionPlazo}d {formatPrice(tasaCortaPesos.valor.caucionTasaNominal)}%
          </Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Dólar implícito en bonos</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={dolarImplicito} formatear={(v) => `MEP ${formatPrice(v.mep)}`} />
        </Valor>
        {dolarImplicito.estado === "ok" && (
          <Detalle>
            CCL {formatPrice(dolarImplicito.valor.ccl)} · canje {dolarImplicito.valor.canjePct >= 0 ? "+" : ""}
            {formatPrice(dolarImplicito.valor.canjePct)}%
          </Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Próximos vencimientos</Etiqueta>
        {proximosVencimientos.estado === "ok" ? (
          <div className="flex flex-col gap-0.5">
            {proximosVencimientos.valor.map((v) => (
              <p key={v.ticker} className="font-mono text-xs tabular-nums text-foreground">
                {v.ticker} <span className="text-muted-foreground">· {v.dias}d</span>
              </p>
            ))}
          </div>
        ) : (
          <Valor>N/D</Valor>
        )}
      </Tarjeta>
    </div>
  );
}
