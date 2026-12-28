import type { LecapFila } from "@/lib/googlesheets/types";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ModuloSeccion } from "@/components/ui/Modulo";
import { CurvaRendimientoChart, type PuntoCurva } from "./CurvaRendimientoChart";

interface LecapsCurvaSectionProps {
  filas: LecapFila[] | null;
  error: string | null;
}

export function LecapsCurvaSection({ filas, error }: LecapsCurvaSectionProps) {
  const puntos: PuntoCurva[] = (filas ?? [])
    .filter((fila) => fila.plazoAlVencimiento !== null && fila.tir !== null)
    .map((fila) => ({ ticker: fila.ticker, x: fila.plazoAlVencimiento as number, y: fila.tir as number }));

  return (
    <ModuloSeccion titulo="Curva de rendimientos — LECAPs">
      {error ? (
        <ErrorMessage>{error}</ErrorMessage>
      ) : (
        <CurvaRendimientoChart
          puntos={puntos}
          etiquetaEjeX="Días al vencimiento"
          formatoEjeX={(x) => Math.round(x).toString()}
          ariaLabel="Curva de rendimientos (TIR vs. días al vencimiento) de LECAPs, con curva de regresión y letras marcadas"
          etiquetaBarato="Rinde sobre la curva (relativamente barata)"
          etiquetaCaro="Rinde bajo la curva (relativamente cara)"
          etiquetaBaratosCaros="Baratas / caras"
        />
      )}
    </ModuloSeccion>
  );
}
