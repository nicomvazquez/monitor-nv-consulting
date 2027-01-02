import type { RiesgoPais } from "@/lib/argentinadatos/types";
import { AMBITO_BASE_URL, REVALIDATE_SECONDS_RIESGO_PAIS_AMBITO } from "./config";

interface AmbitoRiesgoPaisVariacion {
  ultimo: string;
  /** dd-mm-aaaa, a diferencia del resto de la app (siempre ISO). */
  fecha: string;
  variacion: string;
  "class-variacion": string;
}

function fechaISO(fechaDDMMAAAA: string): string {
  const [dia, mes, anio] = fechaDDMMAAAA.split("-");
  return `${anio}-${mes}-${dia}`;
}

/**
 * Fuente alternativa a ArgentinaDatos (ver `lib/argentinadatos/riesgoPais.ts` y,
 * para cuál de las dos gana, `lib/riesgoPais.ts`): mismo dato — riesgo país en
 * puntos básicos —, pero este endpoint lo actualiza apenas Ámbito lo tiene, en
 * vez de depender de cuándo corra el scraper de ArgentinaDatos.
 */
export async function getRiesgoPaisAmbito(): Promise<RiesgoPais> {
  const response = await fetch(`${AMBITO_BASE_URL}/riesgopais/variacion`, {
    // Sin un User-Agent de navegador, Ámbito devuelve 403 (verificado a mano) —
    // el fetch de Node/Vercel no manda uno propio, a diferencia del browser.
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
    next: { revalidate: REVALIDATE_SECONDS_RIESGO_PAIS_AMBITO },
  });

  if (!response.ok) {
    throw new Error(`Pedido a Ámbito falló (${response.status} ${response.statusText})`);
  }

  const datos = (await response.json()) as AmbitoRiesgoPaisVariacion;
  const valor = Number(datos.ultimo);
  if (!Number.isFinite(valor)) throw new Error(`Ámbito devolvió un valor de riesgo país no numérico: "${datos.ultimo}"`);

  return { valor, fecha: fechaISO(datos.fecha) };
}
