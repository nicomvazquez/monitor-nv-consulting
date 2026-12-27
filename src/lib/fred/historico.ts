import { env } from "@/config/env";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { FRED_BASE_URL, REVALIDATE_SECONDS_FRED } from "./config";
import type { FredObservationsResponse } from "./types";

/**
 * Histórico genérico de una serie de FRED — a diferencia de `getFilaFred`
 * (`fred/macro.ts`, `limit=1`), acá se pide varias observaciones de una,
 * del más reciente al más viejo, y se da vuelta (mismo criterio que
 * `getHistoricoBcra`/`getHistoricoEmaeInteranual`: ascendente, lo que espera
 * `GraficoIndicador`). FRED usa "." como valor cuando un período todavía no
 * tiene dato publicado — se descarta en vez de romper el gráfico.
 */
export async function getHistoricoFred(serieId: string, cantidad: number, unidades?: "pc1"): Promise<PuntoHistoricoBcra[]> {
  const params = new URLSearchParams({
    series_id: serieId,
    api_key: env.fredApiKey,
    file_type: "json",
    sort_order: "desc",
    limit: String(cantidad),
  });
  if (unidades) params.set("units", unidades);

  const response = await fetch(`${FRED_BASE_URL}?${params.toString()}`, {
    next: { revalidate: REVALIDATE_SECONDS_FRED },
  });

  if (!response.ok) {
    throw new Error(`Pedido a FRED (histórico ${serieId}) falló (${response.status} ${response.statusText})`);
  }

  const { observations } = (await response.json()) as FredObservationsResponse;
  return observations
    .filter((obs) => obs.value !== ".")
    .map((obs) => ({ fecha: obs.date, valor: Number(obs.value) }))
    .reverse();
}
