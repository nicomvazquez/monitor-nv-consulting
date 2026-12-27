import {
  ID_CBA_SINTETICO,
  ID_CBT_SINTETICO,
  ID_EMAE_SINTETICO,
  ID_EXPORTACIONES_SINTETICO,
  ID_ICC_SINTETICO,
  ID_IMPORTACIONES_SINTETICO,
  ID_INDICE_SALARIOS_SINTETICO,
  ID_IPC_ESTACIONALES_SINTETICO,
  ID_IPC_NUCLEO_SINTETICO,
  ID_IPC_REGULADOS_SINTETICO,
  ID_IPI_MANUFACTURERO_SINTETICO,
  ID_IPI_MINERO_SINTETICO,
  ID_IPP_SINTETICO,
  ID_LINEA_INDIGENCIA_SINTETICO,
  ID_LINEA_POBREZA_SINTETICO,
  ID_SALARIO_MINIMO_SINTETICO,
  ID_SALDO_COMERCIAL_SINTETICO,
  ID_TASA_ACTIVIDAD_SINTETICO,
  ID_TASA_DESOCUPACION_SINTETICO,
  ID_TASA_EMPLEO_SINTETICO,
  ID_TASA_INDIGENCIA_PERSONAS_SINTETICO,
  ID_TASA_POBREZA_PERSONAS_SINTETICO,
  ID_UVA_SINTETICO,
} from "@/lib/bcra/config";

export type GrupoSerie =
  | "precios"
  | "cambiario"
  | "tasas"
  | "monetario"
  | "actividad"
  | "comercioExterior"
  | "laboral"
  | "ingresos";

export interface MacroSerieConfig {
  grupo: GrupoSerie;
  fuente: string;
  /** "¿Qué mide?" — una oración, para la franja de KPIs y el glosario. */
  descripcionCorta: string;
  /** Cómo leer el signo/dirección del número, cuando no es obvio (ej. que una tasa suba no siempre es "malo"). */
  reglaInterpretacion?: string;
}

/**
 * Metadata de presentación por serie — lo que NO sale ya de la `BcraVariable`
 * en sí (unidad, fecha, periodicidad: eso se lee en vivo de cada variable
 * para no arriesgar que esta tabla quede desactualizada respecto a la API
 * real). Agregar una serie nueva es: sumar su id en `bcra/config.ts` (o el
 * conector que corresponda) y una entrada acá — ningún componente de
 * `/macro` necesita tocarse.
 */
export const SERIES_CONFIG: Record<number, MacroSerieConfig> = {
  1: {
    grupo: "monetario",
    fuente: "BCRA",
    descripcionCorta: "Dólares y otros activos líquidos que el BCRA puede usar para intervenir en el mercado cambiario.",
    reglaInterpretacion: "Una suba es, en general, una señal de fortaleza; una caída sostenida suele anticipar presión cambiaria.",
  },
  27: {
    grupo: "precios",
    fuente: "BCRA",
    descripcionCorta: "Variación del Índice de Precios al Consumidor (IPC) contra el mes anterior.",
  },
  28: {
    grupo: "precios",
    fuente: "BCRA",
    descripcionCorta: "Variación del IPC contra el mismo mes del año anterior — la medida de inflación más citada.",
  },
  29: {
    grupo: "precios",
    fuente: "BCRA",
    descripcionCorta: "Mediana de lo que esperan los analistas del REM para la inflación de los próximos 12 meses.",
  },
  30: {
    grupo: "precios",
    fuente: "BCRA",
    descripcionCorta: "Coeficiente de Estabilización de Referencia: ajusta créditos y contratos por inflación (IPC con un mes de rezago).",
  },
  [ID_UVA_SINTETICO]: {
    grupo: "precios",
    fuente: "ArgentinaDatos",
    descripcionCorta: "Unidad de Valor Adquisitivo: ajusta créditos hipotecarios y depósitos UVA por inflación, igual lógica que el CER.",
  },
  [ID_IPC_NUCLEO_SINTETICO]: {
    grupo: "precios",
    fuente: "datos.gob.ar",
    descripcionCorta: "IPC excluyendo precios estacionales y regulados — la lectura que mejor refleja la inercia inflacionaria de fondo.",
  },
  [ID_IPC_REGULADOS_SINTETICO]: {
    grupo: "precios",
    fuente: "datos.gob.ar",
    descripcionCorta: "Precios con alta intervención estatal (tarifas, combustibles, transporte).",
  },
  [ID_IPC_ESTACIONALES_SINTETICO]: {
    grupo: "precios",
    fuente: "datos.gob.ar",
    descripcionCorta: "Precios con alta volatilidad estacional (frutas, verduras, indumentaria, turismo).",
  },
  [ID_IPP_SINTETICO]: {
    grupo: "precios",
    fuente: "INDEC",
    descripcionCorta: "Índice de Precios Internos al por Mayor (IPIM): precios a los que venden los productores, antes de llegar a la góndola.",
    reglaInterpretacion: "Suele adelantar al IPC minorista: si corre bien por encima, parte de esa suba todavía no se trasladó a precios al consumidor.",
  },
  [ID_ICC_SINTETICO]: {
    grupo: "precios",
    fuente: "INDEC",
    descripcionCorta: "Costo de la construcción (materiales, mano de obra y gastos generales) en el Gran Buenos Aires — único relevamiento con cobertura nacional implícita de INDEC.",
  },
  4: {
    grupo: "cambiario",
    fuente: "BCRA",
    descripcionCorta: "Tipo de cambio minorista, promedio de ventanillas bancarias — el que paga el público en general.",
  },
  5: {
    grupo: "cambiario",
    fuente: "BCRA",
    descripcionCorta: "Tipo de cambio mayorista de referencia (Comunicación \"A\" 3500) — el que usa el comercio exterior y el BCRA.",
  },
  160: {
    grupo: "tasas",
    fuente: "BCRA",
    descripcionCorta: "Tasa de referencia de política monetaria del BCRA.",
  },
  139: {
    grupo: "tasas",
    fuente: "BCRA",
    descripcionCorta: "BADLAR de bancos privados: tasa de depósitos a plazo fijo mayores a un millón de pesos, a 30-35 días.",
    reglaInterpretacion: "Compararla contra la inflación esperada muestra si la tasa es positiva o negativa en términos reales.",
  },
  138: {
    grupo: "tasas",
    fuente: "BCRA",
    descripcionCorta: "Igual que la BADLAR privada, pero incluyendo también bancos públicos.",
  },
  44: {
    grupo: "tasas",
    fuente: "BCRA",
    descripcionCorta: "TAMAR: tasa de depósitos a 30 días de bancos privados, el benchmark que reemplazó a la BADLAR en muchos contratos.",
  },
  8: {
    grupo: "tasas",
    fuente: "BCRA",
    descripcionCorta: "TM20 de bancos privados: tasa de depósitos de los 20 bancos con mayor volumen.",
  },
  11: {
    grupo: "tasas",
    fuente: "BCRA",
    descripcionCorta: "BAIBAR: tasa a la que se prestan dinero entre sí las entidades financieras privadas.",
  },
  12: {
    grupo: "tasas",
    fuente: "BCRA",
    descripcionCorta: "Tasa de plazo fijo minorista a 30 días (sin piso de monto, a diferencia de la BADLAR) — la que accede cualquier ahorrista.",
    reglaInterpretacion: "Compararla contra la inflación esperada (id. BCRA 29) muestra si el ahorro en pesos rinde en términos reales.",
  },
  15: {
    grupo: "monetario",
    fuente: "BCRA",
    descripcionCorta: "Pasivos monetarios del BCRA: billetes y monedas en circulación más los depósitos de los bancos en el BCRA.",
  },
  16: {
    grupo: "monetario",
    fuente: "BCRA",
    descripcionCorta: "Billetes y monedas efectivamente en poder del público y los bancos (no incluye los depósitos de los bancos en el BCRA).",
  },
  25: {
    grupo: "monetario",
    fuente: "BCRA",
    descripcionCorta: "Variación interanual del dinero (M2) en manos del sector privado — plazo fijo y caja de ahorro incluidos.",
  },
  26: {
    grupo: "monetario",
    fuente: "BCRA",
    descripcionCorta: "Saldo de créditos otorgados por bancos al sector privado (empresas y familias).",
  },
  100: {
    grupo: "monetario",
    fuente: "BCRA",
    descripcionCorta: "Depósitos en pesos del sector privado (empresas y familias) en el sistema bancario.",
  },
  108: {
    grupo: "monetario",
    fuente: "BCRA",
    descripcionCorta: "Depósitos en dólares del sector privado en el sistema bancario — mide cuánto ahorro elige quedarse en moneda extranjera.",
    reglaInterpretacion: "Una suba sostenida suele reflejar más dolarización de carteras (desconfianza en el peso); una caída, lo contrario.",
  },
  [ID_EMAE_SINTETICO]: {
    grupo: "actividad",
    fuente: "INDEC",
    descripcionCorta: "Estimador Mensual de Actividad Económica: adelanto mensual del PBI, variación contra el mismo mes del año anterior.",
  },
  [ID_IPI_MANUFACTURERO_SINTETICO]: {
    grupo: "actividad",
    fuente: "INDEC",
    descripcionCorta: "Índice de Producción Industrial Manufacturero: actividad de las fábricas, variación contra el mismo mes del año anterior.",
  },
  [ID_IPI_MINERO_SINTETICO]: {
    grupo: "actividad",
    fuente: "INDEC",
    descripcionCorta: "Índice de Producción Industrial Minero (incluye petróleo y gas): variación contra el mismo mes del año anterior.",
    reglaInterpretacion: "Relevante por el peso creciente de Vaca Muerta y el litio en la actividad y las exportaciones.",
  },
  [ID_TASA_ACTIVIDAD_SINTETICO]: {
    grupo: "laboral",
    fuente: "INDEC (EPH)",
    descripcionCorta: "% de la población que trabaja o busca trabajo activamente, sobre el total de 31 aglomerados urbanos.",
  },
  [ID_TASA_EMPLEO_SINTETICO]: {
    grupo: "laboral",
    fuente: "INDEC (EPH)",
    descripcionCorta: "% de la población que tiene un empleo (formal o informal).",
  },
  [ID_TASA_DESOCUPACION_SINTETICO]: {
    grupo: "laboral",
    fuente: "INDEC (EPH)",
    descripcionCorta: "% de la población económicamente activa que busca trabajo y no consigue.",
    reglaInterpretacion: "Una suba es una señal negativa del mercado de trabajo.",
  },
  [ID_SALARIO_MINIMO_SINTETICO]: {
    grupo: "ingresos",
    fuente: "datos.gob.ar",
    descripcionCorta: "Salario Mínimo, Vital y Móvil nominal, fijado por el Consejo del Salario.",
  },
  [ID_INDICE_SALARIOS_SINTETICO]: {
    grupo: "ingresos",
    fuente: "INDEC",
    descripcionCorta: "Variación interanual del salario nominal (nivel general, todos los sectores) — no está ajustado por inflación.",
    reglaInterpretacion: "Compararlo contra la inflación interanual (id. BCRA 28) muestra si el salario le gana o le pierde a los precios.",
  },
  [ID_LINEA_POBREZA_SINTETICO]: {
    grupo: "ingresos",
    fuente: "datos.gob.ar",
    descripcionCorta: "Ingreso mensual mínimo para que un hogar tipo no sea considerado pobre.",
  },
  [ID_LINEA_INDIGENCIA_SINTETICO]: {
    grupo: "ingresos",
    fuente: "datos.gob.ar",
    descripcionCorta: "Ingreso mensual mínimo para cubrir solo la Canasta Básica Alimentaria de un hogar tipo.",
  },
  [ID_CBA_SINTETICO]: {
    grupo: "ingresos",
    fuente: "datos.gob.ar",
    descripcionCorta: "Canasta Básica Alimentaria: costo de los alimentos mínimos — la base de la línea de indigencia.",
  },
  [ID_CBT_SINTETICO]: {
    grupo: "ingresos",
    fuente: "datos.gob.ar",
    descripcionCorta: "Canasta Básica Total: CBA más bienes y servicios no alimentarios — la base de la línea de pobreza.",
  },
  [ID_TASA_POBREZA_PERSONAS_SINTETICO]: {
    grupo: "ingresos",
    fuente: "INDEC (EPH)",
    descripcionCorta: "% de personas cuyo hogar tiene ingresos por debajo de la línea de pobreza.",
  },
  [ID_TASA_INDIGENCIA_PERSONAS_SINTETICO]: {
    grupo: "ingresos",
    fuente: "INDEC (EPH)",
    descripcionCorta: "% de personas cuyo hogar tiene ingresos por debajo de la línea de indigencia.",
  },
  [ID_EXPORTACIONES_SINTETICO]: {
    grupo: "comercioExterior",
    fuente: "INDEC",
    descripcionCorta: "Valor FOB de los bienes exportados en el mes.",
  },
  [ID_IMPORTACIONES_SINTETICO]: {
    grupo: "comercioExterior",
    fuente: "INDEC",
    descripcionCorta: "Valor CIF de los bienes importados en el mes.",
  },
  [ID_SALDO_COMERCIAL_SINTETICO]: {
    grupo: "comercioExterior",
    fuente: "INDEC",
    descripcionCorta: "Exportaciones menos importaciones de bienes del mes (superávit si es positivo).",
  },
};

export function configDe(idVariable: number): MacroSerieConfig | undefined {
  return SERIES_CONFIG[idVariable];
}
