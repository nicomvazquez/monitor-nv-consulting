import { NextResponse } from "next/server";
import { construirSensibilidadCacheada } from "@/lib/bonos/sensibilidad";

export async function GET(request: Request, { params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params;
  const url = new URL(request.url);
  const precioTexto = url.searchParams.get("precio");
  const precio = precioTexto ? Number(precioTexto) : NaN;
  const monedaIndexada = url.searchParams.get("indexado") === "1";

  if (!Number.isFinite(precio) || precio <= 0) {
    return NextResponse.json({ error: "Falta un precio válido en \"precio\"." }, { status: 400 });
  }

  const dato = await construirSensibilidadCacheada(ticker, precio, { monedaIndexada });
  return NextResponse.json(dato);
}
