import { getCashflowCacheadoPorTicker } from "@/lib/docta/cashflow";
import { proximaFechaLiquidacion } from "@/lib/iol/market-hours";
import {
  calcularCurrentYield,
  calcularMatrizSensibilidad,
  calcularParidad,
  calcularTirDesdeCashflow,
  type FlujoBono,
  type PuntoSensibilidad,
  type ResultadoCalculoTir,
} from "./calculoTir";
import { datoFaltante, datoOk, datoParcial, type EstadoDato } from "./estado";

export interface SensibilidadBono {
  ticker: string;
  resultado: ResultadoCalculoTir;
  paridad: number | null;
  currentYield: number | null;
  matrizSensibilidad: PuntoSensibilidad[] | null;
}

const ADVERTENCIA_INDEXADO =
  "Docta solo trae el cronograma nominal: esta TIR no reproyecta el ajuste por dólar/CER del bono, así que es una aproximación, no el rendimiento real esperado.";

/**
 * Solo lee el cache propio de cronogramas (`CashflowBono` en la base) —
 * nunca le pide nada a Docta. Para vistas con muchos bonos a la vez (tablas,
 * drawers abiertos desde una tabla) no se puede pagar el costo de la cuota
 * compartida de Docta (15 pedidos/día para toda la app) por cada fila; si el
 * cronograma de este ticker todavía no está cacheado, el llamado a "Simular
 * en Calc" de esa misma fila es lo que lo cachea (ese flujo sí le pide a
 * Docta, pero una sola vez, a pedido explícito del usuario).
 *
 * `monedaIndexada`: para dólar linked (el cronograma de Docta es nominal,
 * sin reproyectar el ajuste) — mismo criterio de aviso que ya usa
 * `CalculadoraTirSection` para esas clases, pero acá degrada el estado a
 * "partial" en vez de solo mostrar un texto aparte.
 */
export async function construirSensibilidadCacheada(
  ticker: string,
  precioSucio: number,
  { monedaIndexada = false }: { monedaIndexada?: boolean } = {},
): Promise<EstadoDato<SensibilidadBono>> {
  const cashflowRaw = await getCashflowCacheadoPorTicker(ticker);
  if (!cashflowRaw) {
    return datoFaltante(
      "Todavía no se cacheó el cronograma de este bono. Probá \"Simular en Calc\" — esa página lo trae de Docta la primera vez.",
    );
  }

  const cashflow: FlujoBono[] = cashflowRaw.map((entrada) => ({
    fecha: entrada.payment_date,
    capital: entrada.capital,
    interes: entrada.interest_amount,
    flujo: entrada.cash_flow,
    valorResidualDespues: entrada.residual_value,
  }));

  const fechaLiquidacion = await proximaFechaLiquidacion();
  const resultado = calcularTirDesdeCashflow(cashflow, fechaLiquidacion, precioSucio);
  if (!resultado) {
    return datoFaltante("Este bono ya no tiene pagos futuros a la fecha de liquidación.");
  }

  const valor: SensibilidadBono = {
    ticker,
    resultado,
    paridad: calcularParidad(resultado),
    currentYield: calcularCurrentYield(cashflow, fechaLiquidacion, precioSucio),
    matrizSensibilidad: calcularMatrizSensibilidad(cashflow, fechaLiquidacion, resultado.tir, precioSucio),
  };

  return monedaIndexada ? datoParcial(valor, ADVERTENCIA_INDEXADO) : datoOk(valor);
}
