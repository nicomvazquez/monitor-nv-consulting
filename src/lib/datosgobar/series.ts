import { DATOS_GOB_AR_BASE_URL, REVALIDATE_SECONDS_DATOS_GOB_AR } from "./config";

export interface PuntoSerieDatosGobAr {
  fecha: string;
  valor: number;
}

interface DatosGobArResponse {
  data: [string, number | null][];
}

/**
 * Un pedido por id, igual que FRED (`lib/fred/macro.ts`) y por la misma
 * razón de fondo: pedir varios ids juntos alinea las fechas al dato MÁS
 * reciente de todo el combo (confirmado a mano — una serie que todavía no
 * tiene el mes publicado vuelve `null` en vez de su último valor real), así
 * que mezclar series de distinta frecuencia/rezago en un solo pedido rompe
 * silenciosamente las que van más atrasadas. `id` puede llevar el sufijo
 * `:percent_change` (variación % contra el período anterior, calculada por
 * la propia API — equivalente al `units=pc1` de FRED) o `:percent_change_a_year_ago`.
 */
export async function getUltimoValorSerie(id: string): Promise<PuntoSerieDatosGobAr> {
  const response = await fetch(`${DATOS_GOB_AR_BASE_URL}?ids=${id}&last=1&metadata=none`, {
    next: { revalidate: REVALIDATE_SECONDS_DATOS_GOB_AR },
  });

  if (!response.ok) {
    throw new Error(`Pedido a datos.gob.ar falló para ${id} (${response.status} ${response.statusText})`);
  }

  const { data } = (await response.json()) as DatosGobArResponse;
  const fila = data[0];
  if (!fila || fila[1] === null || fila[1] === undefined) {
    throw new Error(`datos.gob.ar no devolvió un dato válido para ${id}`);
  }

  return { fecha: fila[0], valor: fila[1] };
}
