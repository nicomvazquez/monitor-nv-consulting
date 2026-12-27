import { ChartLineUp } from "@phosphor-icons/react/dist/ssr";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { Modulo } from "@/components/ui/Modulo";
import { formatPrice } from "@/lib/format";
import { recortarPorRango, type RangoTiempo } from "@/lib/macro/rango";
import { configInternacionalDe } from "@/lib/macro/seriesConfigInternacional";
import { GraficoIndicador } from "./GraficoIndicador";
import { StatTile } from "./StatTile";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";

/**
 * Columna izquierda: política monetaria de la Fed y la curva de
 * rendimientos del Tesoro — el equivalente internacional de "Precios,
 * moneda y tasas" del panel Local, con la Fed en el rol de la tasa de
 * política monetaria y la curva 10Y-2Y en el rol de "lectura rápida" que
 * cumple comparar BADLAR contra inflación allá.
 */
export function ColumnaTasasGlobal({
  historicoFedFunds,
  ust2y,
  fechaUst2y,
  ust10y,
  fechaUst10y,
  spread2s10s,
  fechaSpread,
  m2,
  fechaM2,
  walcl,
  fechaWalcl,
  hySpread,
  fechaHySpread,
  igSpread,
  fechaIgSpread,
  ust3m,
  fechaUst3m,
  rango,
}: {
  historicoFedFunds: PuntoHistoricoBcra[];
  ust2y: number | null;
  fechaUst2y?: string;
  ust10y: number | null;
  fechaUst10y?: string;
  spread2s10s: number | null;
  fechaSpread?: string;
  ust3m: number | null;
  fechaUst3m?: string;
  m2: number | null;
  fechaM2?: string;
  walcl: number | null;
  fechaWalcl?: string;
  hySpread: number | null;
  fechaHySpread?: string;
  igSpread: number | null;
  fechaIgSpread?: string;
  rango: RangoTiempo;
}) {
  const puntosFedFunds = recortarPorRango(historicoFedFunds, rango);

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-border bg-card/40 p-3 text-xs leading-relaxed text-muted-foreground">
        La curva de rendimientos del Tesoro (10 años vs. 2 años) es uno de los indicadores de recesión más seguidos en EE.UU.:
        cuando el rendimiento corto supera al largo (la curva se invierte), el mercado está apostando a que la Fed va a tener
        que bajar tasas más adelante para frenar una desaceleración.
      </div>

      <WidgetErrorBoundary nombre="Evolución de la tasa de la Fed">
        {puntosFedFunds.length > 1 && (
          <Modulo titulo="Tasa de la Fed (TNA)" descripcion="Reserva Federal de EE.UU." Icono={ChartLineUp} contentClassName="p-2.5">
            <GraficoIndicador
              titulo="Tasa de la Fed"
              puntos={puntosFedFunds}
              formatearValor={(v) => `${v.toFixed(2)}%`}
              tipoVariacion="puntos"
            />
          </Modulo>
        )}
      </WidgetErrorBoundary>

      <WidgetErrorBoundary nombre="Curva de rendimientos">
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Curva de rendimientos</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ust3m !== null && (
              <StatTile
                label="UST 3M"
                tituloCompleto={configInternacionalDe("UST3M")?.descripcionCorta}
                value={`${formatPrice(ust3m)}%`}
                fecha={fechaUst3m}
              />
            )}
            {ust2y !== null && (
              <StatTile
                label="UST 2Y"
                tituloCompleto={configInternacionalDe("UST2Y")?.descripcionCorta}
                value={`${formatPrice(ust2y)}%`}
                fecha={fechaUst2y}
              />
            )}
            {ust10y !== null && (
              <StatTile
                label="UST 10Y"
                tituloCompleto={configInternacionalDe("UST10Y")?.descripcionCorta}
                value={`${formatPrice(ust10y)}%`}
                fecha={fechaUst10y}
              />
            )}
            {spread2s10s !== null && (
              <StatTile
                label="Spread 10Y-2Y"
                tituloCompleto={configInternacionalDe("SPREAD_2S10S")?.descripcionCorta}
                value={`${spread2s10s >= 0 ? "+" : ""}${formatPrice(spread2s10s)} p.p.`}
                fecha={fechaSpread}
              />
            )}
          </div>
        </section>
      </WidgetErrorBoundary>

      <WidgetErrorBoundary nombre="Spreads de crédito">
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Spreads de crédito</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {hySpread !== null && (
              <StatTile
                label="Spread high yield"
                tituloCompleto={configInternacionalDe("HY_SPREAD")?.descripcionCorta}
                value={`${formatPrice(hySpread)} p.p.`}
                fecha={fechaHySpread}
              />
            )}
            {igSpread !== null && (
              <StatTile
                label="Spread investment grade"
                tituloCompleto={configInternacionalDe("IG_SPREAD")?.descripcionCorta}
                value={`${formatPrice(igSpread)} p.p.`}
                fecha={fechaIgSpread}
              />
            )}
          </div>
        </section>
      </WidgetErrorBoundary>

      <WidgetErrorBoundary nombre="Oferta monetaria">
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Oferta monetaria y balance de la Fed</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {m2 !== null && (
              <StatTile
                label="Oferta monetaria (M2)"
                tituloCompleto={configInternacionalDe("M2")?.descripcionCorta}
                value={`US$ ${formatPrice(m2)} MM`}
                fecha={fechaM2}
              />
            )}
            {walcl !== null && (
              <StatTile
                label="Balance de la Fed"
                tituloCompleto={configInternacionalDe("WALCL")?.descripcionCorta}
                value={`US$ ${formatPrice(walcl / 1_000_000)} billones`}
                fecha={fechaWalcl}
              />
            )}
          </div>
        </section>
      </WidgetErrorBoundary>
    </div>
  );
}
