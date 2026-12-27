import { env } from "@/config/env";
import { INDEC_BASE_URL, REVALIDATE_SECONDS_INDEC } from "./config";

/**
 * Cada endpoint de la API de INDEC es una tabla estilo PostgREST: se filtra,
 * ordena y agrega con query params (`order=periodo.desc`, `campo=eq.valor`,
 * incluso agregados como `select=total:valor_FOB.sum()`, verificado a mano
 * que funciona server-side). Requiere un JWT Bearer (cuenta gratuita en
 * api.indec.gob.ar) — `INDEC_API_TOKEN` en `.env.local`.
 */
export async function getIndec<T>(path: string, params: Record<string, string>): Promise<T> {
  const query = new URLSearchParams(params).toString();
  const response = await fetch(`${INDEC_BASE_URL}/${path}?${query}`, {
    headers: { Authorization: `Bearer ${env.indecApiToken}` },
    next: { revalidate: REVALIDATE_SECONDS_INDEC },
  });

  if (!response.ok) {
    throw new Error(`Pedido a INDEC falló para ${path} (${response.status} ${response.statusText})`);
  }

  return (await response.json()) as T;
}
