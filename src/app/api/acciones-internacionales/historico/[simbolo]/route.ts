import { NextResponse } from "next/server";
import { getHistoricoOhlcv } from "@/lib/yahoofinance/fundamentals";

/**
 * Histórico OHLCV de un CEDEAR puntual, bajo demanda — lo pide `DrawerAccion`
 * al abrirse, en vez de pedirlo para las ~420 filas del panel general de una.
 * Sin sufijo ".BA": el símbolo del CEDEAR coincide con el ticker de la
 * empresa original en su mercado de origen (ver el mismo criterio en
 * `/acciones-internacionales/[simbolo]/page.tsx`). Símbolo validado contra un
 * patrón simple antes de interpolarlo en el ticker de Yahoo.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ simbolo: string }> }) {
  const { simbolo } = await params;
  const simboloNormalizado = simbolo.toUpperCase();

  if (!/^[A-Z0-9]{1,10}$/.test(simboloNormalizado)) {
    return NextResponse.json({ error: "Símbolo inválido" }, { status: 400 });
  }

  const puntos = await getHistoricoOhlcv(simboloNormalizado, 13, "");
  return NextResponse.json({ puntos });
}
