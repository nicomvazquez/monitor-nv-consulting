import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { getHistorialPrecio } from "./fundamentals";

/**
 * Histórico de un ticker de Yahoo Finance como `{fecha, valor}` (la misma
 * forma que `GraficoIndicador`/`FranjaKpis` esperan para cualquier serie,
 * sea del BCRA, INDEC o acá) — `getHistorialPrecio` ya existe para las
 * fichas de `/acciones-internacionales` y da `{fecha: ISO completo, cierre}`;
 * acá solo se recorta la fecha a solo-día (si no, `GraficoIndicador` arma
 * `"<ISO completo>T00:00:00"`, una fecha inválida) y se renombra `cierre` a
 * `valor`. `sufijo=""`: estos tickers (`^VIX`, `^GSPC`, `GC=F`, `DX-Y.NYB`)
 * no son acciones argentinas y no llevan el ".BA" que `getHistorialPrecio`
 * agrega por default.
 */
export async function getHistoricoYahoo(ticker: string, meses: number): Promise<PuntoHistoricoBcra[]> {
  const puntos = await getHistorialPrecio(ticker, meses, "");
  return puntos.map((punto) => ({ fecha: punto.fecha.slice(0, 10), valor: punto.cierre }));
}
