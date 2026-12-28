import type { FilaCotizacion } from "@/lib/types";
import { buscarEnCatalogoCer, CER_EXCLUIDOS_DUAL_TAMAR, type BonoCerCatalogo } from "./catalogoCer";
import { datoFaltante, datoOk, type EstadoDato } from "./estado";

const RAZON_SIN_TIR =
  "Para pasar el cronograma oficial a pesos comparables contra el precio de hoy hace falta el valor técnico vigente, que depende del CER base de emisión — ese dato no está verificado contra una fuente oficial todavía, así que no se calcula para no mostrar una TIR no confiable.";

export interface FilaCer {
  ticker: string;
  descripcion: string;
  precio: EstadoDato<number>;
  variacionPorcentual: number | null;
  /** `null` si el ticker no está en el catálogo (sin cronograma cargado todavía) — distinto de "missing" con detalle, que es cuando SÍ está pero falta el valor técnico para la TIR. */
  catalogo: BonoCerCatalogo | null;
  esDualTamar: boolean;
  tirReal: EstadoDato<number>;
  duration: EstadoDato<number>;
}

/**
 * Combina las cotizaciones en vivo de IOL (`getBonosCer`, todo el universo
 * listado en el panel de bonos soberanos) con el cronograma oficial cargado
 * a mano (`catalogoCer.ts`). La TIR real queda "missing" con el motivo
 * explícito de arriba para TODOS los tickers — incluso los 3 con cronograma
 * cargado — hasta que se verifique el CER base de emisión; ver el comentario
 * en `catalogoCer.ts`.
 */
export function construirFilasCer(cotizaciones: FilaCotizacion[]): FilaCer[] {
  return cotizaciones
    .map((fila): FilaCer => {
      const catalogo = buscarEnCatalogoCer(fila.simbolo);
      const esDualTamar = (CER_EXCLUIDOS_DUAL_TAMAR as readonly string[]).includes(fila.simbolo);

      return {
        ticker: fila.simbolo,
        descripcion: fila.descripcion,
        precio: fila.ultimoPrecio !== null ? datoOk(fila.ultimoPrecio) : datoFaltante("IOL no informó precio."),
        variacionPorcentual: fila.variacionPorcentual,
        catalogo,
        esDualTamar,
        tirReal: datoFaltante(RAZON_SIN_TIR),
        duration: datoFaltante(RAZON_SIN_TIR),
      };
    })
    .sort((a, b) => a.ticker.localeCompare(b.ticker));
}
