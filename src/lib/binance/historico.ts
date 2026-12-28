import type { PuntoOhlcv } from "@/lib/iol/equityAnalytics";
import { BINANCE_REST_URL } from "./config";

type VelaBinance = [number, string, string, string, string, string, number, string, number, string, string, string];

/**
 * Klines de Binance → `PuntoOhlcv[]`, mismo contrato que usa
 * `calcularIndicadoresTecnicos` para acciones. `intervalo` por defecto
 * diario (como siempre); `"1h"` sirve para los rangos cortos (1D/1S) de la
 * ficha individual, donde sí tiene sentido mostrar velas intradía (a
 * diferencia de Yahoo con `.BA`, Binance da intradía confiable). La fecha
 * en velas horarias conserva la hora (no se trunca a día), al revés que en
 * las diarias. `null` si Binance no tiene el par o falla el pedido.
 */
export async function getHistoricoOhlcvCripto(simbolo: string, velas = 200, intervalo: "1d" | "1h" = "1d"): Promise<PuntoOhlcv[] | null> {
  const url = `${BINANCE_REST_URL}/klines?symbol=${simbolo}USDT&interval=${intervalo}&limit=${velas}`;
  try {
    const response = await fetch(url, { next: { revalidate: intervalo === "1h" ? 5 * 60 : 60 * 60 } });
    if (!response.ok) {
      console.error(`[binance:historico] ${simbolo} → ${response.status} ${response.statusText}`);
      return null;
    }
    const datos = (await response.json()) as VelaBinance[];
    return datos.map(
      ([aperturaMs, apertura, maximo, minimo, cierre, volumen]): PuntoOhlcv => ({
        fecha: intervalo === "1h" ? new Date(aperturaMs).toISOString() : new Date(aperturaMs).toISOString().slice(0, 10),
        apertura: Number(apertura),
        maximo: Number(maximo),
        minimo: Number(minimo),
        cierre: Number(cierre),
        volumen: Number(volumen),
      }),
    );
  } catch (cause) {
    console.error(`[binance:historico] ${simbolo}`, cause);
    return null;
  }
}
