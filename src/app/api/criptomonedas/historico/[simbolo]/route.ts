import { NextResponse } from "next/server";
import { getHistoricoOhlcvCripto } from "@/lib/binance/historico";

/**
 * Histórico OHLCV diario de una cripto puntual, bajo demanda — lo pide la
 * ficha individual/el screener técnico al abrirse, no las ~30 filas de la
 * tabla de una. Mismo contrato que `/api/acciones-argentinas/historico/[simbolo]`.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ simbolo: string }> }) {
  const { simbolo } = await params;
  const simboloNormalizado = simbolo.toUpperCase();

  if (!/^[A-Z0-9]{1,10}$/.test(simboloNormalizado)) {
    return NextResponse.json({ error: "Símbolo inválido" }, { status: 400 });
  }

  const puntos = await getHistoricoOhlcvCripto(simboloNormalizado);
  if (!puntos) {
    return NextResponse.json({ error: "No se pudo obtener el histórico" }, { status: 502 });
  }
  return NextResponse.json({ puntos });
}
