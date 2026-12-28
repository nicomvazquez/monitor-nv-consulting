import { NextResponse } from "next/server";
import { FUENTES, type EstadoFuente } from "@/lib/estadoFuentes";

interface ResultadoFuente {
  nombre: string;
  estado: EstadoFuente;
}

const TTL_MS = 5 * 60 * 1000;
let cache: { datos: ResultadoFuente[]; expira: number } | null = null;

/** Cualquier respuesta HTTP (incluso 401/404, esperables en un ping anónimo a una API con auth) cuenta como "ok": lo que importa es si el host está vivo, no si esta request puntual tiene permiso. Un 5xx, o que la request ni siquiera vuelva, es un error real. */
async function pingear(url: string): Promise<EstadoFuente> {
  try {
    const respuesta = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    return respuesta.status < 500 ? "ok" : "error";
  } catch {
    return "error";
  }
}

/**
 * Estado real de las fuentes externas (no simulado): pingea el endpoint que esta app efectivamente
 * consume de cada una. Cacheado en memoria por 5 min para no multiplicar los pings por cada
 * visita al footer (se renderiza en todas las páginas) — el costo es uno por instancia de server
 * cada 5 min, no uno por visitante.
 */
export async function GET() {
  if (cache && cache.expira > Date.now()) return NextResponse.json(cache.datos);

  const datos = await Promise.all(
    FUENTES.map(async (fuente): Promise<ResultadoFuente> => ({ nombre: fuente.nombre, estado: await pingear(fuente.pingUrl) })),
  );
  cache = { datos, expira: Date.now() + TTL_MS };
  return NextResponse.json(datos);
}
