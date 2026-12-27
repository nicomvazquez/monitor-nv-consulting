import {
  ID_CBA_SINTETICO,
  ID_CBT_SINTETICO,
  ID_IPC_ESTACIONALES_SINTETICO,
  ID_IPC_NUCLEO_SINTETICO,
  ID_IPC_REGULADOS_SINTETICO,
  ID_LINEA_INDIGENCIA_SINTETICO,
  ID_LINEA_POBREZA_SINTETICO,
  ID_SALARIO_MINIMO_SINTETICO,
} from "@/lib/bcra/config";
import type { BcraVariable } from "@/lib/bcra/types";
import { getUltimoValorSerie } from "./series";

interface SerieLocal {
  /** Id de datos.gob.ar, verificado a mano contra la API real (`apis.datos.gob.ar/series/api/series`). */
  id: string;
  idSintetico: number;
  descripcion: string;
  /** true: la API devuelve una fracción (0.0168) que hay que pasar a puntos porcentuales (1.68) para `formatTasa`. */
  esPorcentaje: boolean;
}

/**
 * IPC por categoría, salario mínimo y líneas de pobreza/indigencia no están
 * en el catálogo de variables monetarias del BCRA — salen de datos.gob.ar
 * (API oficial de series de tiempo de Argentina, gratuita y sin necesidad de
 * cuenta). Cada id fue chequeado con un pedido real para confirmar que sigue
 * vigente antes de sumarlo acá (algunos candidatos descartados por estar
 * discontinuados o con años de atraso, ej. el Índice de Tipo de Cambio Real
 * Multilateral, parado desde 2024). EMAE salió de acá en favor de la fuente
 * oficial de INDEC (`lib/indec/indicadoresLocal.ts`, más fresca) — ver
 * `ID_EMAE_SINTETICO` en `bcra/config.ts`.
 */
const SERIES: SerieLocal[] = [
  {
    id: "148.3_INUCLEONAL_DICI_M_19:percent_change",
    idSintetico: ID_IPC_NUCLEO_SINTETICO,
    descripcion: "IPC Núcleo (var. mensual)",
    esPorcentaje: true,
  },
  {
    id: "148.3_IREGULANAL_DICI_M_22:percent_change",
    idSintetico: ID_IPC_REGULADOS_SINTETICO,
    descripcion: "IPC Regulados (var. mensual)",
    esPorcentaje: true,
  },
  {
    id: "148.3_IESTACINAL_DICI_M_25:percent_change",
    idSintetico: ID_IPC_ESTACIONALES_SINTETICO,
    descripcion: "IPC Estacionales (var. mensual)",
    esPorcentaje: true,
  },
  {
    id: "57.1_SMVMM_0_M_34",
    idSintetico: ID_SALARIO_MINIMO_SINTETICO,
    descripcion: "Salario mínimo, vital y móvil",
    esPorcentaje: false,
  },
  {
    id: "150.1_LA_POBREZA_0_D_13",
    idSintetico: ID_LINEA_POBREZA_SINTETICO,
    descripcion: "Línea de pobreza",
    esPorcentaje: false,
  },
  {
    id: "150.1_LA_INDICIA_0_D_16",
    idSintetico: ID_LINEA_INDIGENCIA_SINTETICO,
    descripcion: "Línea de indigencia",
    esPorcentaje: false,
  },
  {
    id: "150.1_CSTA_BARIA_0_D_26",
    idSintetico: ID_CBA_SINTETICO,
    descripcion: "Canasta básica alimentaria (CBA)",
    esPorcentaje: false,
  },
  {
    id: "150.1_CSTA_BATAL_0_D_20",
    idSintetico: ID_CBT_SINTETICO,
    descripcion: "Canasta básica total (CBT)",
    esPorcentaje: false,
  },
];

/**
 * Se arma como una `BcraVariable` más (mismo truco que UVA en
 * `bcra/macro.ts`) para reusar la misma grilla/tarjetas sin tratar a estas
 * series como un caso especial — `unidadExpresion` queda tal como la
 * interpreta `formatearValorSerie` en `lib/macro/formato.ts`.
 */
async function getFila(serie: SerieLocal): Promise<BcraVariable> {
  const punto = await getUltimoValorSerie(serie.id);
  return {
    idVariable: serie.idSintetico,
    descripcion: serie.descripcion,
    categoria: "datos.gob.ar",
    tipoSerie: "",
    periodicidad: "Mensual",
    unidadExpresion: serie.esPorcentaje ? "En porcentaje" : "Pesos corrientes",
    moneda: "",
    primerFechaInformada: "",
    ultFechaInformada: punto.fecha,
    ultValorInformado: serie.esPorcentaje ? punto.valor * 100 : punto.valor,
  };
}

/** Un pedido por serie, best-effort (mismo criterio que `getIndicadoresMacroUsa` en `lib/fred/macro.ts`): si alguna falla no tira abajo las demás. */
export async function getIndicadoresDatosGobAr(): Promise<BcraVariable[]> {
  const resultados = await Promise.allSettled(SERIES.map(getFila));

  return resultados
    .filter((resultado): resultado is PromiseFulfilledResult<BcraVariable> => {
      if (resultado.status === "rejected") {
        console.error("[datosgobar:indicadores-local]", resultado.reason);
        return false;
      }
      return true;
    })
    .map((resultado) => resultado.value);
}
