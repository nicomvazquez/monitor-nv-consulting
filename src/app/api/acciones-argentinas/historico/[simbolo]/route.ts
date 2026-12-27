import { NextResponse } from "next/server";
import { getHistoricoOhlcv } from "@/lib/yahoofinance/fundamentals";

/**
 * Histórico OHLCV de un papel puntual, bajo demanda — lo pide `DrawerAccion`
 * (componente de cliente) al abrirse, en vez de pedirlo para las ~150 filas
 * de la tabla de una. Símbolo validado contra un patrón simple (letras y
 * números, como "GGAL" o "TGSU2") antes de interpolarlo en el ticker de
 * Yahoo: evita pasarle basura al `fetch` interno de `yahoo-finance2` si
 * alguien pega cualquier cosa en la URL.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ simbolo: string }> }) {
  const { simbolo } = await params;
  const simboloNormalizado = simbolo.toUpperCase();

  if (!/^[A-Z0-9]{1,10}$/.test(simboloNormalizado)) {
    return NextResponse.json({ error: "Símbolo inválido" }, { status: 400 });
  }

  const puntos = await getHistoricoOhlcv(simboloNormalizado);
  return NextResponse.json({ puntos });
}
