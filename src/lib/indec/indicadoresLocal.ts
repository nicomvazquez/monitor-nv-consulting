import {
  ID_EMAE_SINTETICO,
  ID_EXPORTACIONES_SINTETICO,
  ID_ICC_SINTETICO,
  ID_IMPORTACIONES_SINTETICO,
  ID_INDICE_SALARIOS_SINTETICO,
  ID_IPI_MANUFACTURERO_SINTETICO,
  ID_IPI_MINERO_SINTETICO,
  ID_IPP_SINTETICO,
  ID_SALDO_COMERCIAL_SINTETICO,
  ID_TASA_ACTIVIDAD_SINTETICO,
  ID_TASA_DESOCUPACION_SINTETICO,
  ID_TASA_EMPLEO_SINTETICO,
  ID_TASA_INDIGENCIA_PERSONAS_SINTETICO,
  ID_TASA_POBREZA_PERSONAS_SINTETICO,
} from "@/lib/bcra/config";
import type { BcraVariable } from "@/lib/bcra/types";
import { getIndec } from "./client";

function fechaDeAnioMes(anio: number, mes: number): string {
  return `${anio}-${String(mes).padStart(2, "0")}-01`;
}

/** "202610" (formato de `periodo` en varios endpoints de INDEC) -> "2026-10-01". */
function fechaDePeriodoMensual(periodo: string): string {
  return fechaDeAnioMes(Number(periodo.slice(0, 4)), Number(periodo.slice(4, 6)));
}

/** EPH es trimestral/semestral: se usa el último mes del período como fecha representativa (mismo criterio que mostrar datos mensuales siempre en día 01). */
function fechaDeTrimestre(anio: number, trimestre: number): string {
  return fechaDeAnioMes(anio, trimestre * 3);
}
function fechaDeSemestre(anio: number, semestre: number): string {
  return fechaDeAnioMes(anio, semestre === 1 ? 6 : 12);
}

interface FilaEmae {
  periodo: string;
  valor: number;
}

/** Mismo id que la versión de datos.gob.ar que reemplaza (`ID_EMAE_SINTETICO`): INDEC es la fuente primaria, siempre más fresca que ese espejo. */
async function getEmaeInteranual(): Promise<BcraVariable> {
  const filas = await getIndec<FilaEmae[]>("estimador-mensual-de-actividad-economica-nivel-general", {
    select: "periodo,valor",
    tipo_de_indicador_descripcion: "eq.Var % interanual serie original",
    order: "periodo.desc",
    limit: "1",
  });
  const fila = filas[0];
  if (!fila) throw new Error("INDEC no devolvió el EMAE interanual");
  return {
    idVariable: ID_EMAE_SINTETICO,
    descripcion: "Actividad económica (EMAE, interanual)",
    categoria: "INDEC",
    tipoSerie: "",
    periodicidad: "Mensual",
    unidadExpresion: "En porcentaje",
    moneda: "",
    primerFechaInformada: "",
    ultFechaInformada: fechaDePeriodoMensual(fila.periodo),
    ultValorInformado: fila.valor,
  };
}

interface FilaIndiceSalarios {
  periodo: string;
  valor: number;
}

/** Nivel general, variación interanual — único "tipo de indicador" disponible es nominal (IS 2001), INDEC no publica acá una versión ya deflactada por inflación. */
async function getIndiceSalariosInteranual(): Promise<BcraVariable> {
  const filas = await getIndec<FilaIndiceSalarios[]>("indice_salarios", {
    select: "periodo,valor",
    nivel: "eq.0",
    codigo: "eq.0",
    tipo_de_indicador: "eq.v_ia",
    order: "periodo.desc",
    limit: "1",
  });
  const fila = filas[0];
  if (!fila) throw new Error("INDEC no devolvió el índice de salarios");
  return {
    idVariable: ID_INDICE_SALARIOS_SINTETICO,
    descripcion: "Salarios (nominal, interanual)",
    categoria: "INDEC",
    tipoSerie: "",
    periodicidad: "Mensual",
    unidadExpresion: "En porcentaje",
    moneda: "",
    primerFechaInformada: "",
    ultFechaInformada: fechaDePeriodoMensual(fila.periodo),
    ultValorInformado: fila.valor,
  };
}

interface FilaIndicePrecio {
  periodo: string;
  valor: number;
}

/** IPIM (Índice de Precios Internos al por Mayor), nivel general, variación interanual — complementa al IPC con la inflación "antes del mostrador". */
async function getIpp(): Promise<BcraVariable> {
  const filas = await getIndec<FilaIndicePrecio[]>("sipm_precios_mayoristas", {
    select: "periodo,valor",
    nivel: "eq.Nivel general",
    region: "eq.Total del país",
    indicador: "eq.IPIM",
    tipo_de_indicador: "eq.v_ia",
    order: "periodo.desc",
    limit: "1",
  });
  const fila = filas[0];
  if (!fila) throw new Error("INDEC no devolvió el IPIM");
  return {
    idVariable: ID_IPP_SINTETICO,
    descripcion: "Precios mayoristas (IPIM, interanual)",
    categoria: "INDEC",
    tipoSerie: "",
    periodicidad: "Mensual",
    unidadExpresion: "En porcentaje",
    moneda: "",
    primerFechaInformada: "",
    ultFechaInformada: fechaDePeriodoMensual(fila.periodo),
    ultValorInformado: fila.valor,
  };
}

/** Índice del Costo de la Construcción, nivel general, variación interanual — INDEC solo lo releva para GBA, no hay versión nacional. */
async function getIcc(): Promise<BcraVariable> {
  const filas = await getIndec<FilaIndicePrecio[]>("icc_precios_construccion", {
    select: "periodo,valor",
    nivel: "eq.Nivel general",
    region: "eq.GBA",
    tipo_de_indicador: "eq.v_ia",
    order: "periodo.desc",
    limit: "1",
  });
  const fila = filas[0];
  if (!fila) throw new Error("INDEC no devolvió el ICC");
  return {
    idVariable: ID_ICC_SINTETICO,
    descripcion: "Costo de la construcción (ICC-GBA, interanual)",
    categoria: "INDEC",
    tipoSerie: "",
    periodicidad: "Mensual",
    unidadExpresion: "En porcentaje",
    moneda: "",
    primerFechaInformada: "",
    ultFechaInformada: fechaDePeriodoMensual(fila.periodo),
    ultValorInformado: fila.valor,
  };
}

/** Producción industrial manufacturera, nivel general, variación interanual — complementa al EMAE con el dato específico de fábricas. */
async function getIpiManufacturero(): Promise<BcraVariable> {
  const filas = await getIndec<FilaIndicePrecio[]>("ipi_manufacturero", {
    select: "periodo,valor",
    descripcion: "eq.IPI Manufacturero - Nivel general",
    tipo_de_indicador: "eq.Variación interanual",
    order: "periodo.desc",
    limit: "1",
  });
  const fila = filas[0];
  if (!fila) throw new Error("INDEC no devolvió el IPI manufacturero");
  return {
    idVariable: ID_IPI_MANUFACTURERO_SINTETICO,
    descripcion: "Producción industrial manufacturera (interanual)",
    categoria: "INDEC",
    tipoSerie: "",
    periodicidad: "Mensual",
    unidadExpresion: "En porcentaje",
    moneda: "",
    primerFechaInformada: "",
    ultFechaInformada: fechaDePeriodoMensual(fila.periodo),
    ultValorInformado: fila.valor,
  };
}

/** Producción minera, nivel general, variación interanual — relevante por el peso creciente de litio/cobre en las exportaciones. */
async function getIpiMinero(): Promise<BcraVariable> {
  const filas = await getIndec<FilaIndicePrecio[]>("ipi_minero", {
    select: "periodo,valor",
    descripcion: "eq.Nivel General - IPI Minero",
    tipo_de_indicador: "eq.Variación interanual",
    order: "periodo.desc",
    limit: "1",
  });
  const fila = filas[0];
  if (!fila) throw new Error("INDEC no devolvió el IPI minero");
  return {
    idVariable: ID_IPI_MINERO_SINTETICO,
    descripcion: "Producción minera (interanual)",
    categoria: "INDEC",
    tipoSerie: "",
    periodicidad: "Mensual",
    unidadExpresion: "En porcentaje",
    moneda: "",
    primerFechaInformada: "",
    ultFechaInformada: fechaDePeriodoMensual(fila.periodo),
    ultValorInformado: fila.valor,
  };
}

interface FilaMercadoTrabajo {
  anio: number;
  trimestre: number;
  tasa_de_actividad: number;
  tasa_de_empleo: number;
  tasa_de_desocupacion: number;
}

/** Un solo pedido: la fila más reciente ya trae las tres tasas juntas (tabla nacional única — "T_31_A", sin desagregar por aglomerado). */
async function getIndicadoresMercadoTrabajo(): Promise<BcraVariable[]> {
  const filas = await getIndec<FilaMercadoTrabajo[]>("mercado_trabajo_eph", {
    select: "anio,trimestre,tasa_de_actividad,tasa_de_empleo,tasa_de_desocupacion",
    order: "periodo.desc",
    limit: "1",
  });
  const fila = filas[0];
  if (!fila) throw new Error("INDEC no devolvió tasas del mercado de trabajo (EPH)");

  const base = {
    categoria: "INDEC",
    tipoSerie: "",
    periodicidad: "Trimestral",
    unidadExpresion: "En porcentaje",
    moneda: "",
    primerFechaInformada: "",
    ultFechaInformada: fechaDeTrimestre(fila.anio, fila.trimestre),
  };

  return [
    { ...base, idVariable: ID_TASA_ACTIVIDAD_SINTETICO, descripcion: "Tasa de actividad (EPH)", ultValorInformado: fila.tasa_de_actividad },
    { ...base, idVariable: ID_TASA_EMPLEO_SINTETICO, descripcion: "Tasa de empleo (EPH)", ultValorInformado: fila.tasa_de_empleo },
    {
      ...base,
      idVariable: ID_TASA_DESOCUPACION_SINTETICO,
      descripcion: "Tasa de desocupación (EPH)",
      ultValorInformado: fila.tasa_de_desocupacion,
    },
  ];
}

interface FilaPobreza {
  anio: number;
  semestre: number;
  tasa_pobreza_personas: number;
  tasa_indigencia_personas: number;
}

/** Complementa a las líneas de pobreza/indigencia en pesos (datos.gob.ar): acá es el % de personas por debajo, no el valor de la canasta. */
async function getIndicadoresPobrezaEph(): Promise<BcraVariable[]> {
  const filas = await getIndec<FilaPobreza[]>("pobreza_eph", {
    select: "anio,semestre,tasa_pobreza_personas,tasa_indigencia_personas",
    order: "periodo.desc",
    limit: "1",
  });
  const fila = filas[0];
  if (!fila) throw new Error("INDEC no devolvió tasas de pobreza (EPH)");

  const base = {
    categoria: "INDEC",
    tipoSerie: "",
    periodicidad: "Semestral",
    unidadExpresion: "En porcentaje",
    moneda: "",
    primerFechaInformada: "",
    ultFechaInformada: fechaDeSemestre(fila.anio, fila.semestre),
  };

  return [
    {
      ...base,
      idVariable: ID_TASA_POBREZA_PERSONAS_SINTETICO,
      descripcion: "Pobreza (% de personas, EPH)",
      ultValorInformado: fila.tasa_pobreza_personas,
    },
    {
      ...base,
      idVariable: ID_TASA_INDIGENCIA_PERSONAS_SINTETICO,
      descripcion: "Indigencia (% de personas, EPH)",
      ultValorInformado: fila.tasa_indigencia_personas,
    },
  ];
}

interface FilaPeriodo {
  Periodo: string;
}
interface FilaSuma {
  total: number | null;
}

/**
 * No hay un endpoint de "balanza comercial" ya armado — exportación e
 * importación son tablas de detalle por rubro/país, así que el total
 * mensual sale de un agregado `sum()` server-side (confirmado que
 * PostgREST lo soporta) filtrado al último período con datos.
 */
async function getBalanzaComercial(): Promise<BcraVariable[]> {
  const ultimoPeriodo = await getIndec<FilaPeriodo[]>("comercio_exterior_exportacion_bienes", {
    select: "Periodo",
    order: "Periodo.desc",
    limit: "1",
  });
  const periodo = ultimoPeriodo[0]?.Periodo;
  if (!periodo) throw new Error("INDEC no devolvió período de comercio exterior");

  const [exportacion, importacion] = await Promise.all([
    getIndec<FilaSuma[]>("comercio_exterior_exportacion_bienes", {
      Periodo: `eq.${periodo}`,
      select: "total:valor_FOB.sum()",
    }),
    getIndec<FilaSuma[]>("comercio_exterior_importacion_bienes", {
      Periodo: `eq.${periodo}`,
      select: "total:valor_CIF.sum()",
    }),
  ]);

  const totalExportado = exportacion[0]?.total;
  const totalImportado = importacion[0]?.total;
  if (totalExportado == null || totalImportado == null) {
    throw new Error(`INDEC no tiene comercio exterior completo para el período ${periodo}`);
  }

  const exportacionesMM = totalExportado / 1_000_000;
  const importacionesMM = totalImportado / 1_000_000;

  const base = {
    categoria: "INDEC",
    tipoSerie: "",
    periodicidad: "Mensual",
    unidadExpresion: "En millones de USD",
    moneda: "ME",
    primerFechaInformada: "",
    ultFechaInformada: fechaDePeriodoMensual(periodo),
  };

  return [
    { ...base, idVariable: ID_EXPORTACIONES_SINTETICO, descripcion: "Exportaciones de bienes (FOB)", ultValorInformado: exportacionesMM },
    { ...base, idVariable: ID_IMPORTACIONES_SINTETICO, descripcion: "Importaciones de bienes (CIF)", ultValorInformado: importacionesMM },
    {
      ...base,
      idVariable: ID_SALDO_COMERCIAL_SINTETICO,
      descripcion: "Saldo comercial",
      ultValorInformado: exportacionesMM - importacionesMM,
    },
  ];
}

/**
 * Se arman como `BcraVariable` más (mismo truco que UVA/datos.gob.ar) para
 * reusar la misma grilla/tarjetas. Un pedido por grupo temático (no por
 * indicador individual: varias tasas salen juntas en una sola fila de la
 * API), best-effort — si un grupo falla no tira abajo a los demás.
 */
export async function getIndicadoresIndec(): Promise<BcraVariable[]> {
  const resultados = await Promise.allSettled([
    getEmaeInteranual().then((variable) => [variable]),
    getIndiceSalariosInteranual().then((variable) => [variable]),
    getIndicadoresMercadoTrabajo(),
    getIndicadoresPobrezaEph(),
    getBalanzaComercial(),
    getIpp().then((variable) => [variable]),
    getIcc().then((variable) => [variable]),
    getIpiManufacturero().then((variable) => [variable]),
    getIpiMinero().then((variable) => [variable]),
  ]);

  return resultados.flatMap((resultado) => {
    if (resultado.status === "rejected") {
      console.error("[indec:indicadores-local]", resultado.reason);
      return [];
    }
    return resultado.value;
  });
}
