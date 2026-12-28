import type { FilaCotizacion } from "@/lib/types";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ModuloSeccion } from "@/components/ui/Modulo";
import { DolarLinkedTable } from "./DolarLinkedTable";

interface DolarLinkedSectionProps {
  filas: FilaCotizacion[] | null;
  error: string | null;
  onVerSensibilidad: (ticker: string, precioSucio: number) => void;
}

export function DolarLinkedSection({ filas, error, onVerSensibilidad }: DolarLinkedSectionProps) {
  return (
    <ModuloSeccion titulo="Dólar linked">
      {error ? (
        <ErrorMessage>{error}</ErrorMessage>
      ) : (
        <div className="flex flex-col gap-2">
          <DolarLinkedTable filas={filas ?? []} onVerSensibilidad={onVerSensibilidad} />
          <p className="text-[0.7rem] text-muted-foreground">
            Universo acotado a los bonos que Docta Capital reconoce como dólar linked. Devaluación implícita vs. LECAPs equivalentes:
            todavía no implementado (ver guía de la auditoría).
          </p>
        </div>
      )}
    </ModuloSeccion>
  );
}
