import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { getIndec } from "./client";

function fechaDeAnioMes(anio: number, mes: number): string {
  return `${anio}-${String(mes).padStart(2, "0")}-01`;
}

function fechaDePeriodoMensual(periodo: string): string {
  return fechaDeAnioMes(Number(periodo.slice(0, 4)), Number(periodo.slice(4, 6)));
}

interface FilaEmae {
  periodo: string;
  valor: number;
}

/** Mismo endpoint que el valor puntual en `indicadoresLocal.ts`, pidiendo varios períodos en vez de uno solo. */
export async function getHistoricoEmaeInteranual(cantidad: number): Promise<PuntoHistoricoBcra[]> {
  const filas = await getIndec<FilaEmae[]>("estimador-mensual-de-actividad-economica-nivel-general", {
    select: "periodo,valor",
    tipo_de_indicador_descripcion: "eq.Var % interanual serie original",
    order: "periodo.desc",
    limit: String(cantidad),
  });
  return [...filas].reverse().map((fila) => ({ fecha: fechaDePeriodoMensual(fila.periodo), valor: fila.valor }));
}

export interface PuntoBalanzaComercial {
  fecha: string;
  exportaciones: number;
  importaciones: number;
  saldo: number;
}

interface FilaTotalPeriodo {
  Periodo: string;
  total: number;
}

/**
 * PostgREST agrupa solo (confirmado a mano) al pedir `select=Periodo,total:valor.sum()`:
 * un pedido por lado (exportación/importación) trae ya el total por mes, sin
 * tener que sumar cientos de filas de detalle por rubro/país acá. Se cruzan
 * por período y se descartan los meses que no estén en ambos lados (no
 * debería pasar en la práctica: ambas tablas se actualizan juntas).
 */
export async function getHistoricoBalanzaComercial(cantidad: number): Promise<PuntoBalanzaComercial[]> {
  const [exportaciones, importaciones] = await Promise.all([
    getIndec<FilaTotalPeriodo[]>("comercio_exterior_exportacion_bienes", {
      select: "Periodo,total:valor_FOB.sum()",
      order: "Periodo.desc",
      limit: String(cantidad),
    }),
    getIndec<FilaTotalPeriodo[]>("comercio_exterior_importacion_bienes", {
      select: "Periodo,total:valor_CIF.sum()",
      order: "Periodo.desc",
      limit: String(cantidad),
    }),
  ]);

  const importacionesPorPeriodo = new Map(importaciones.map((fila) => [fila.Periodo, fila.total]));

  return [...exportaciones]
    .reverse()
    .map((fila) => {
      const importado = importacionesPorPeriodo.get(fila.Periodo);
      if (importado == null) return null;
      const exportado = fila.total / 1_000_000;
      const importadoMM = importado / 1_000_000;
      return {
        fecha: fechaDePeriodoMensual(fila.Periodo),
        exportaciones: exportado,
        importaciones: importadoMM,
        saldo: exportado - importadoMM,
      };
    })
    .filter((punto): punto is PuntoBalanzaComercial => punto !== null);
}
