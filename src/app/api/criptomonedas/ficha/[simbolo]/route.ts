import { NextResponse } from "next/server";
import { simboloFuturosDe } from "@/lib/binanceFutures/config";
import { getLongShortRatio } from "@/lib/binanceFutures/derivados";
import { getHistorialCripto, getPerfilCripto } from "@/lib/coingecko/perfil";
import { getDolarCriptoArs } from "@/lib/criptoya/ars";

/**
 * Lo que necesita `DrawerCripto` al abrirse y que la fila del screener NO
 * trae (esa ya tiene precio/OI/funding/técnicos — ver `FilaScreenerCripto`):
 * perfil completo (imagen, ATH, descripción), histórico para el gráfico,
 * long/short y la cotización de dólar cripto. Igual que el histórico de
 * acciones, se pide bajo demanda (un solo símbolo), no para las 30 filas.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ simbolo: string }> }) {
  const { simbolo } = await params;
  const simboloNormalizado = simbolo.toUpperCase();

  if (!/^[A-Z0-9]{1,10}$/.test(simboloNormalizado)) {
    return NextResponse.json({ error: "Símbolo inválido" }, { status: 400 });
  }

  const [perfil, historial, longShort, dolarCriptoArs] = await Promise.all([
    getPerfilCripto(simboloNormalizado),
    getHistorialCripto(simboloNormalizado),
    getLongShortRatio(simboloFuturosDe(simboloNormalizado)),
    getDolarCriptoArs(),
  ]);

  if (!perfil) {
    return NextResponse.json({ error: "No se pudo obtener el perfil de esta moneda" }, { status: 502 });
  }

  return NextResponse.json({ perfil, historial, longShort, tasaArs: dolarCriptoArs?.mejorReferencia?.venta ?? null });
}
