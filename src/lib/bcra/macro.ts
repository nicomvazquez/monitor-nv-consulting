import { getUva } from "@/lib/argentinadatos/uva";
import { BCRA_BASE_URL, ID_UVA_SINTETICO, MACRO_GRUPOS_LOCAL, MACRO_IDS, REVALIDATE_SECONDS_MACRO } from "./config";
import type { BcraMonetariasResponse, BcraVariable } from "./types";

async function getVariablesBcra(ids: readonly number[]): Promise<BcraVariable[]> {
  const response = await fetch(`${BCRA_BASE_URL}/monetarias`, {
    next: { revalidate: REVALIDATE_SECONDS_MACRO },
  });

  if (!response.ok) {
    throw new Error(`Pedido al BCRA falló (${response.status} ${response.statusText})`);
  }

  const { results } = (await response.json()) as BcraMonetariasResponse;
  const orden = new Map(ids.map((id, indice) => [id, indice]));

  return results
    .filter((variable) => orden.has(variable.idVariable))
    .sort((a, b) => orden.get(a.idVariable)! - orden.get(b.idVariable)!);
}

/**
 * UVA no es del BCRA sino de ArgentinaDatos (`lib/argentinadatos/uva.ts`),
 * pero se arma como si fuera una `BcraVariable` más para que los componentes
 * de macro la rendericen gratis, sin tratarla como caso especial. Best-effort
 * aparte del resto: si falla, no tira abajo el panel entero, solo no se
 * agrega esta fila.
 */
async function getUvaComoVariable(): Promise<BcraVariable | null> {
  try {
    const uva = await getUva();
    return {
      idVariable: ID_UVA_SINTETICO,
      descripcion: "UVA (actualización por inflación)",
      categoria: "Índices",
      tipoSerie: "",
      periodicidad: "Diaria",
      unidadExpresion: "índice",
      moneda: "",
      primerFechaInformada: "",
      ultFechaInformada: uva.fecha,
      ultValorInformado: uva.valor,
    };
  } catch (cause) {
    console.error("[macro-bcra:uva]", cause);
    return null;
  }
}

/** Set compacto (sidebar/panel privado) — ver `IndicadoresMacro`. */
export async function getIndicadoresMacro(): Promise<BcraVariable[]> {
  const [variables, uva] = await Promise.all([getVariablesBcra(MACRO_IDS), getUvaComoVariable()]);
  return uva ? [...variables, uva] : variables;
}

const MACRO_IDS_LOCAL_COMPLETO = MACRO_GRUPOS_LOCAL.flatMap((grupo) => grupo.ids).filter((id) => id !== ID_UVA_SINTETICO);

/** Set ampliado (pestaña "Local" de `/macro`) — ver `MacroLocalPanel`. */
export async function getIndicadoresMacroLocalCompleto(): Promise<BcraVariable[]> {
  const [variables, uva] = await Promise.all([getVariablesBcra(MACRO_IDS_LOCAL_COMPLETO), getUvaComoVariable()]);
  return uva ? [...variables, uva] : variables;
}
