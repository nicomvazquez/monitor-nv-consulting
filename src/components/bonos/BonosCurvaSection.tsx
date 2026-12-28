import type { BonoFila } from "@/lib/googlesheets/types";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ModuloSeccion } from "@/components/ui/Modulo";
import { CurvaRendimientoChart, type PuntoCurva } from "./CurvaRendimientoChart";

interface BonosCurvaSectionProps {
  filas: BonoFila[] | null;
  error: string | null;
  /** Título de la sección de la hoja a graficar (ej. "ley local", "ley new york"). */
  seccion: string;
  titulo: string;
}

export function BonosCurvaSection({ filas, error, seccion, titulo }: BonosCurvaSectionProps) {
  const puntos: PuntoCurva[] = (filas ?? [])
    .filter((fila) => fila.seccion.toLowerCase() === seccion.toLowerCase() && fila.duration !== null && fila.tir !== null)
    .map((fila) => ({ ticker: fila.ticker, x: fila.duration as number, y: fila.tir as number }));

  return (
    <ModuloSeccion titulo={titulo}>
      {error ? (
        <ErrorMessage>{error}</ErrorMessage>
      ) : (
        <CurvaRendimientoChart
          puntos={puntos}
          etiquetaEjeX="Duration (años)"
          ariaLabel={`Curva de rendimientos (TIR vs. duration) de bonos ${seccion}, con curva de regresión y bonos marcados`}
        />
      )}
    </ModuloSeccion>
  );
}
