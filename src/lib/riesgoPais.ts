import { getRiesgoPaisAmbito } from "@/lib/ambito/riesgoPais";
import { getRiesgoPais as getRiesgoPaisArgentinaDatos, getRiesgoPaisHistorico } from "@/lib/argentinadatos/riesgoPais";
import type { RiesgoPais } from "@/lib/argentinadatos/types";

export type { RiesgoPais };
export { getRiesgoPaisHistorico };

/**
 * Punto de entrada único para el valor vigente de riesgo país, sin importar qué
 * proveedor lo terminó sirviendo: Ámbito primero (se actualiza más seguido, ver
 * `lib/ambito/riesgoPais.ts`), y si falla —no es una API oficial/documentada, más
 * propensa a romperse sin aviso— cae a ArgentinaDatos. Mismo contrato de siempre
 * (`RiesgoPais { valor, fecha }`), así que nada del lado de los consumidores cambia.
 */
export async function getRiesgoPais(): Promise<RiesgoPais> {
  try {
    return await getRiesgoPaisAmbito();
  } catch (cause) {
    console.error("[riesgo-pais] Ámbito falló, cae a ArgentinaDatos", cause);
    return await getRiesgoPaisArgentinaDatos();
  }
}
