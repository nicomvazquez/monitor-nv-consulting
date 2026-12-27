import { ChartLineUp } from "@phosphor-icons/react/dist/ssr";
import { ID_UVA_SINTETICO } from "@/lib/bcra/config";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import type { BcraVariable } from "@/lib/bcra/types";
import { Modulo } from "@/components/ui/Modulo";
import { formatearValorSerie, formatFechaDiaMes } from "@/lib/macro/formato";
import { recortarPorRango, type RangoTiempo } from "@/lib/macro/rango";
import { configDe } from "@/lib/macro/seriesConfig";
import { GraficoIndicador } from "./GraficoIndicador";
import { StatTile } from "./StatTile";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";

const IDS_INDICES_AJUSTE = [29, ID_UVA_SINTETICO, 30];
const IDS_AGREGADOS_MONETARIOS = [15, 16, 25, 26, 100, 108];
const IDS_TASAS = [160, 139, 138, 44, 8, 11, 12];

function grilla(porId: Map<number, BcraVariable>, ids: number[]) {
  return ids.map((id) => porId.get(id)).filter((v): v is BcraVariable => v !== undefined);
}

/**
 * 100 y 108 comparten casi la misma descripción en la API del BCRA
 * ("Depósitos del sector privado no financiero", solo distinguibles por
 * `moneda`/`unidadExpresion`) — sin esto, las dos tarjetas truncan al mismo
 * texto ("Depósitos del se...") y quedan indistinguibles sin pasar el mouse.
 */
const ETIQUETAS_PROPIAS: Record<number, string> = {
  100: "Depósitos privados (ARS)",
  108: "Depósitos privados (USD)",
};

function etiquetaDe(variable: BcraVariable): string {
  return ETIQUETAS_PROPIAS[variable.idVariable] ?? variable.descripcion.replace(/\.$/, "");
}

/**
 * Columna izquierda: micro-explicación de la relación tasa/inflación,
 * evolución de la tasa más seguida (BADLAR privada — a diferencia de la
 * política monetaria, se sigue actualizando día a día), índices de ajuste y
 * agregados monetarios.
 */
export function ColumnaPreciosTasas({
  porId,
  historicoBadlar,
  rango,
}: {
  porId: Map<number, BcraVariable>;
  historicoBadlar: PuntoHistoricoBcra[];
  rango: RangoTiempo;
}) {
  const puntosBadlar = recortarPorRango(historicoBadlar, rango);

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-border bg-card/40 p-3 text-xs leading-relaxed text-muted-foreground">
        Cuando la tasa de interés en pesos queda por debajo de la inflación esperada, ahorrar en pesos pierde contra el dólar o
        la inflación misma — eso empuja la demanda de dólares y presiona el tipo de cambio. Comparar la BADLAR privada (abajo)
        contra el IPC interanual de la franja superior da una lectura rápida de si la tasa es positiva o negativa en términos reales.
      </div>

      <WidgetErrorBoundary nombre="Evolución de tasas">
        {puntosBadlar.length > 1 && (
          <Modulo titulo="Evolución de tasas (TNA)" descripcion="BADLAR bancos privados" Icono={ChartLineUp} contentClassName="p-2.5">
            <GraficoIndicador
              titulo="BADLAR bancos privados"
              puntos={puntosBadlar}
              formatearValor={(v) => `${v.toFixed(1)}%`}
              tipoVariacion="puntos"
            />
          </Modulo>
        )}
      </WidgetErrorBoundary>

      <WidgetErrorBoundary nombre="Índices y ajustes">
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Índices y ajustes</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {grilla(porId, IDS_INDICES_AJUSTE).map((variable) => (
              <StatTile
                key={variable.idVariable}
                label={variable.descripcion.replace(/\.$/, "")}
                tituloCompleto={configDe(variable.idVariable)?.descripcionCorta}
                value={formatearValorSerie(variable)}
                fecha={formatFechaDiaMes(variable.ultFechaInformada)}
              />
            ))}
          </div>
        </section>
      </WidgetErrorBoundary>

      <WidgetErrorBoundary nombre="Tasas de interés">
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tasas de interés</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {grilla(porId, IDS_TASAS).map((variable) => (
              <StatTile
                key={variable.idVariable}
                label={variable.descripcion.replace(/\.$/, "")}
                tituloCompleto={configDe(variable.idVariable)?.descripcionCorta}
                value={formatearValorSerie(variable)}
                fecha={formatFechaDiaMes(variable.ultFechaInformada)}
              />
            ))}
          </div>
        </section>
      </WidgetErrorBoundary>

      <WidgetErrorBoundary nombre="Agregados monetarios">
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Agregados monetarios</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {grilla(porId, IDS_AGREGADOS_MONETARIOS).map((variable) => (
              <StatTile
                key={variable.idVariable}
                label={etiquetaDe(variable)}
                tituloCompleto={configDe(variable.idVariable)?.descripcionCorta}
                value={formatearValorSerie(variable)}
                fecha={formatFechaDiaMes(variable.ultFechaInformada)}
              />
            ))}
          </div>
        </section>
      </WidgetErrorBoundary>
    </div>
  );
}
