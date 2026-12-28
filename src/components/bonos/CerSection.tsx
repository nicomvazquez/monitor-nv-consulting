import type { FilaCotizacion } from "@/lib/types";
import { construirFilasCer } from "@/lib/bonos/cer";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ModuloSeccion } from "@/components/ui/Modulo";
import { CerTable } from "./CerTable";

interface CerSectionProps {
  cotizaciones: FilaCotizacion[] | null;
  error: string | null;
}

export function CerSection({ cotizaciones, error }: CerSectionProps) {
  return (
    <ModuloSeccion titulo="Bonos CER — cotizaciones en vivo (IOL)">
      {error ? <ErrorMessage>{error}</ErrorMessage> : <CerTable filas={construirFilasCer(cotizaciones ?? [])} />}
    </ModuloSeccion>
  );
}
