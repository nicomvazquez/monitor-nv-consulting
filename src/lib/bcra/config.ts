export const BCRA_BASE_URL = "https://api.bcra.gob.ar/estadisticas/v4.0";

/**
 * Estas series son diarias como mucho (inflación es mensual, la tasa de
 * política monetaria hace más de un año que no se actualiza), así que no
 * hace falta revalidar seguido — media hora ya es generoso.
 */
export const REVALIDATE_SECONDS_MACRO = 30 * 60;

/**
 * IDs de `idVariable` a mostrar, en este orden (pedido explícito del
 * usuario). Verificado a mano contra la API real:
 * 1   Reservas internacionales
 * 27  Inflación mensual
 * 28  Inflación interanual
 * 160 Tasa de interés de política monetaria
 * 139 Tasa BADLAR de bancos privados (benchmark de depósitos en pesos — a
 *     diferencia de la 160, sigue actualizándose día a día)
 * 15  Base monetaria
 * 155 LELIQ y NOTALQ
 */
export const MACRO_IDS = [1, 27, 28, 160, 139, 15] as const;

/**
 * Ids negativos a propósito, para no colisionar con ningún id real del
 * BCRA — todos viven acá, sea cual sea la fuente real detrás (ArgentinaDatos
 * para UVA, datos.gob.ar para IPC por categoría y salario/pobreza — ver
 * `lib/datosgobar/indicadoresLocal.ts` —, INDEC para el resto — ver
 * `lib/indec/indicadoresLocal.ts`), para tener un solo lugar donde se arman
 * los grupos y no pisarse entre sí. EMAE pasó a salir de INDEC directo (más
 * fresco que el espejo de datos.gob.ar) sin cambiar de id.
 */
export const ID_UVA_SINTETICO = -1;
export const ID_EMAE_SINTETICO = -2;
export const ID_IPC_NUCLEO_SINTETICO = -3;
export const ID_IPC_REGULADOS_SINTETICO = -4;
export const ID_IPC_ESTACIONALES_SINTETICO = -5;
export const ID_SALARIO_MINIMO_SINTETICO = -6;
export const ID_LINEA_POBREZA_SINTETICO = -7;
export const ID_LINEA_INDIGENCIA_SINTETICO = -8;
export const ID_TASA_ACTIVIDAD_SINTETICO = -9;
export const ID_TASA_EMPLEO_SINTETICO = -10;
export const ID_TASA_DESOCUPACION_SINTETICO = -11;
export const ID_TASA_POBREZA_PERSONAS_SINTETICO = -12;
export const ID_TASA_INDIGENCIA_PERSONAS_SINTETICO = -13;
export const ID_INDICE_SALARIOS_SINTETICO = -14;
export const ID_EXPORTACIONES_SINTETICO = -15;
export const ID_IMPORTACIONES_SINTETICO = -16;
export const ID_SALDO_COMERCIAL_SINTETICO = -17;
export const ID_CBA_SINTETICO = -18;
export const ID_CBT_SINTETICO = -19;
export const ID_IPP_SINTETICO = -20;
export const ID_ICC_SINTETICO = -21;
export const ID_IPI_MANUFACTURERO_SINTETICO = -22;
export const ID_IPI_MINERO_SINTETICO = -23;

/**
 * Catálogo ampliado para la pestaña "Local" de `/macro` (tarjetas por
 * categoría, ver `MacroLocalPanel`) — el widget compacto del sidebar/panel
 * privado se queda con `MACRO_IDS`, sin estos. Verificado a mano contra la
 * API real (`/estadisticas/v4.0/monetarias`):
 * 4   Tipo de cambio minorista (promedio vendedor)
 * 5   Tipo de cambio mayorista de referencia
 * 8   Tasa TM20 de bancos privados
 * 11  Tasa BAIBAR (préstamos entre entidades financieras privadas)
 * 16  Circulación monetaria
 * 25  Variación interanual del M2 privado (promedio móvil 30 días)
 * 26  Préstamos de las entidades financieras al sector privado
 * 29  Expectativas de inflación a 12 meses (mediana del REM)
 * 30  CER (coeficiente de estabilización de referencia)
 * 44  Tasa TAMAR de bancos privados
 * 138 Tasa BADLAR de bancos públicos y privados
 * 100 Depósitos del sector privado no financiero, en pesos (moneda local, "ML")
 * 108 Depósitos del sector privado no financiero, en dólares (moneda extranjera,
 *     "ME") — mismo concepto que 100 pero en otra moneda, confirmado contra el
 *     campo `moneda`/`unidadExpresion` real de la API (no por el texto de la
 *     descripción, que es idéntico en ambos)
 * 12  Tasa de interés de depósitos a 30 días de plazo en entidades financieras
 *     (plazo fijo minorista — a diferencia de la BADLAR, sin piso de un millón
 *     de pesos)
 */
export const MACRO_GRUPOS_LOCAL: { titulo: string; ids: number[] }[] = [
  {
    titulo: "Precios",
    ids: [
      27,
      28,
      29,
      ID_UVA_SINTETICO,
      30,
      ID_IPC_NUCLEO_SINTETICO,
      ID_IPC_REGULADOS_SINTETICO,
      ID_IPC_ESTACIONALES_SINTETICO,
      ID_IPP_SINTETICO,
      ID_ICC_SINTETICO,
    ],
  },
  { titulo: "Tipo de cambio", ids: [4, 5] },
  { titulo: "Tasas de interés", ids: [160, 139, 138, 44, 8, 11, 12] },
  { titulo: "Agregados monetarios", ids: [1, 15, 16, 25, 26, 100, 108] },
  { titulo: "Actividad", ids: [ID_EMAE_SINTETICO, ID_IPI_MANUFACTURERO_SINTETICO, ID_IPI_MINERO_SINTETICO] },
  { titulo: "Mercado laboral", ids: [ID_TASA_ACTIVIDAD_SINTETICO, ID_TASA_EMPLEO_SINTETICO, ID_TASA_DESOCUPACION_SINTETICO] },
  {
    titulo: "Ingresos y pobreza",
    ids: [
      ID_SALARIO_MINIMO_SINTETICO,
      ID_INDICE_SALARIOS_SINTETICO,
      ID_LINEA_POBREZA_SINTETICO,
      ID_LINEA_INDIGENCIA_SINTETICO,
      ID_CBA_SINTETICO,
      ID_CBT_SINTETICO,
      ID_TASA_POBREZA_PERSONAS_SINTETICO,
      ID_TASA_INDIGENCIA_PERSONAS_SINTETICO,
    ],
  },
  { titulo: "Comercio exterior", ids: [ID_EXPORTACIONES_SINTETICO, ID_IMPORTACIONES_SINTETICO, ID_SALDO_COMERCIAL_SINTETICO] },
];
