import { BCRA_BASE_URL, REVALIDATE_SECONDS_MACRO } from "./config";

export interface PuntoHistoricoBcra {
  fecha: string;
  valor: number;
}

interface BcraVariableHistoricaResponse {
  results: { idVariable: number; detalle: { fecha: string; valor: number }[] }[];
}

/**
 * A diferencia de `/monetarias` (una fila por variable, solo el último
 * valor), `/monetarias/{id}` trae el historial de una sola variable, del más
 * reciente al más viejo — se da vuelta acá para que quede ascendente, que es
 * lo que espera `GraficoIndicador` (mismo orden que `PuntoPrecio`).
 */
export async function getHistoricoBcra(idVariable: number, cantidad: number): Promise<PuntoHistoricoBcra[]> {
  const response = await fetch(`${BCRA_BASE_URL}/monetarias/${idVariable}?limit=${cantidad}&offset=0`, {
    next: { revalidate: REVALIDATE_SECONDS_MACRO },
  });

  if (!response.ok) {
    throw new Error(`Pedido al BCRA (histórico id ${idVariable}) falló (${response.status} ${response.statusText})`);
  }

  const { results } = (await response.json()) as BcraVariableHistoricaResponse;
  const detalle = results[0]?.detalle ?? [];
  return [...detalle].reverse();
}
