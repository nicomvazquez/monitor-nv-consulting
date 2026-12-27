import { getIndec } from "./client";

export interface SectorEmae {
  codigo: string;
  descripcion: string;
  variacionInteranual: number;
}

/** Códigos CLAE de sección elegidos a mano (hay ~16 en total): los más seguidos, no la apertura completa. Verificado a mano contra la API real. */
const SECTORES: { codigo: string; descripcionCorta: string }[] = [
  { codigo: "A", descripcionCorta: "Agro" },
  { codigo: "D", descripcionCorta: "Industria" },
  { codigo: "G", descripcionCorta: "Comercio" },
  { codigo: "F", descripcionCorta: "Construcción" },
];

interface FilaSector {
  periodo: string;
  codigo: string;
  valor: number;
}

/**
 * Un solo pedido: se piden varias filas recientes (más de un período, por si
 * algún sector todavía no publicó el último mes) y se toma, por sector, la
 * primera que aparece — como vienen ordenadas por período descendente, es la
 * más reciente de cada uno.
 */
export async function getEmaeSectorial(): Promise<SectorEmae[]> {
  const filas = await getIndec<FilaSector[]>("estimador-mensual-de-actividad-economica-sectores", {
    select: "periodo,codigo,valor",
    tipo_de_indicador: "eq.Variación porcentual interanual",
    order: "periodo.desc",
    limit: "60",
  });

  const porCodigo = new Map(filas.map((fila) => [fila.codigo, fila]));

  return SECTORES.map(({ codigo, descripcionCorta }) => {
    const fila = porCodigo.get(codigo);
    if (!fila) return null;
    return { codigo, descripcion: descripcionCorta, variacionInteranual: fila.valor };
  }).filter((sector): sector is SectorEmae => sector !== null);
}
