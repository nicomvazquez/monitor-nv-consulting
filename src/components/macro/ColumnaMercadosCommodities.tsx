import { Globe } from "@phosphor-icons/react/dist/ssr";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { Modulo } from "@/components/ui/Modulo";
import { formatPrice } from "@/lib/format";
import { configInternacionalDe } from "@/lib/macro/seriesConfigInternacional";
import type { FilaCotizacion } from "@/lib/types";
import { GlosarioTecnico, type FilaGlosario } from "./GlosarioTecnico";
import { StatTile } from "./StatTile";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";

function tile(fila: FilaCotizacion, sufijo = "") {
  return (
    <StatTile
      key={fila.simbolo}
      label={fila.simbolo}
      value={fila.ultimoPrecio !== null ? `${sufijo}${formatPrice(fila.ultimoPrecio)}` : "—"}
      fecha={fila.variacionPorcentual !== null ? `${fila.variacionPorcentual >= 0 ? "+" : ""}${formatPrice(fila.variacionPorcentual)}%` : undefined}
    />
  );
}

/**
 * Para series que no salen de `getIndicesAmericanos()`/`getCommodities()`
 * (no están en `FilaCotizacion[]`) sino de un histórico propio (EEM, Shanghai,
 * yuan, Brent, cobre, gas natural) — se arma la misma tarjeta a mano a partir
 * de los dos últimos puntos.
 */
function tileHistorico(label: string, idGlosario: string, historico: PuntoHistoricoBcra[], prefijo = "") {
  const actual = historico.at(-1)?.valor ?? null;
  const previo = historico.at(-2)?.valor ?? null;
  if (actual === null) return null;
  const variacion = previo !== null ? ((actual - previo) / previo) * 100 : null;
  return (
    <StatTile
      key={label}
      label={label}
      tituloCompleto={configInternacionalDe(idGlosario)?.descripcionCorta}
      value={`${prefijo}${formatPrice(actual)}`}
      fecha={variacion !== null ? `${variacion >= 0 ? "+" : ""}${formatPrice(variacion)}%` : undefined}
    />
  );
}

/**
 * Columna derecha: índices bursátiles y commodities (snapshot, no requieren
 * su propio gráfico — ya tienen uno en la columna central) + glosario. Se
 * excluye el Merval de `getIndicesAmericanos` (índice *local* argentino, no
 * "macro externa") pero se deja el Bovespa como referencia continental.
 */
export function ColumnaMercadosCommodities({
  indices,
  commodities,
  historicoEem,
  historicoShanghai,
  historicoYuan,
  historicoBrent,
  historicoCobre,
  historicoGasNatural,
}: {
  indices: FilaCotizacion[];
  commodities: FilaCotizacion[];
  historicoEem: PuntoHistoricoBcra[];
  historicoShanghai: PuntoHistoricoBcra[];
  historicoYuan: PuntoHistoricoBcra[];
  historicoBrent: PuntoHistoricoBcra[];
  historicoCobre: PuntoHistoricoBcra[];
  historicoGasNatural: PuntoHistoricoBcra[];
}) {
  const indicesExternos = indices.filter((fila) => fila.simbolo !== "Merval (USD)");

  const tilesManuales: { label: string; idGlosario: string; historico: PuntoHistoricoBcra[]; prefijo?: string }[] = [
    { label: "Mercados Emergentes (EEM)", idGlosario: "EEM", historico: historicoEem },
    { label: "Shanghai Composite", idGlosario: "SHANGHAI", historico: historicoShanghai },
    { label: "Yuan (USD/CNY)", idGlosario: "YUAN", historico: historicoYuan },
  ];
  const commoditiesManuales: { label: string; idGlosario: string; historico: PuntoHistoricoBcra[]; prefijo?: string }[] = [
    { label: "Petróleo Brent", idGlosario: "BRENT", historico: historicoBrent, prefijo: "US$ " },
    { label: "Cobre", idGlosario: "COBRE", historico: historicoCobre, prefijo: "US$ " },
    { label: "Gas Natural", idGlosario: "GAS_NATURAL", historico: historicoGasNatural, prefijo: "US$ " },
  ];

  const filasGlosario: FilaGlosario[] = [...indicesExternos, ...commodities]
    .map((fila): FilaGlosario | null => {
      const id = ID_POR_SIMBOLO[fila.simbolo];
      const config = id ? configInternacionalDe(id) : undefined;
      if (!config) return null;
      return { label: fila.simbolo, fuente: config.fuente, descripcionCorta: config.descripcionCorta, reglaInterpretacion: config.reglaInterpretacion };
    })
    .filter((fila): fila is FilaGlosario => fila !== null);

  for (const { label, idGlosario, historico } of [...tilesManuales, ...commoditiesManuales]) {
    const config = configInternacionalDe(idGlosario);
    if (historico.at(-1)?.valor != null && config) {
      filasGlosario.push({ label, fuente: config.fuente, descripcionCorta: config.descripcionCorta, reglaInterpretacion: config.reglaInterpretacion });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <WidgetErrorBoundary nombre="Mercados globales">
        <Modulo titulo="Mercados globales" descripcion="Yahoo Finance" Icono={Globe}>
          {indicesExternos.length > 0 || tilesManuales.some((t) => t.historico.length > 0) ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {indicesExternos.map((fila) => tile(fila))}
              {tilesManuales.map((t) => tileHistorico(t.label, t.idGlosario, t.historico, t.prefijo))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No hay datos para mostrar.</p>
          )}
        </Modulo>
      </WidgetErrorBoundary>

      <WidgetErrorBoundary nombre="Commodities">
        <Modulo titulo="Commodities" descripcion="Yahoo Finance" Icono={Globe}>
          {commodities.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {commodities.map((fila) => tile(fila, "US$ "))}
                {commoditiesManuales.map((t) => tileHistorico(t.label, t.idGlosario, t.historico, t.prefijo))}
              </div>
              <p className="mt-2 text-[0.7rem] text-muted-foreground">
                Soja, maíz y trigo son los principales cultivos de exportación argentinos — su precio impacta directo en la
                balanza comercial del panel Local.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No hay datos para mostrar.</p>
          )}
        </Modulo>
      </WidgetErrorBoundary>

      <GlosarioTecnico filas={filasGlosario} />
    </div>
  );
}

const ID_POR_SIMBOLO: Record<string, string> = {
  "S&P 500": "SP500",
  "Dow Jones": "DOW",
  "Nasdaq Composite": "NASDAQ",
  "Russell 2000": "RUSSELL",
  "Bovespa (USD)": "BOVESPA",
  Oro: "ORO",
  "Petróleo WTI": "PETROLEO",
  Soja: "SOJA",
  Maíz: "MAIZ",
  Trigo: "TRIGO",
};
