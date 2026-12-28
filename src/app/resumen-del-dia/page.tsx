import type { Metadata } from "next";
import { auth } from "@/auth";
import { CarruselNoticias } from "@/components/noticias/CarruselNoticias";
import { ContextoCambiarioResumenDia } from "@/components/resumenDia/ContextoCambiarioResumenDia";
import { CriptoHoyResumenDia } from "@/components/resumenDia/CriptoHoyResumenDia";
import { HeroResumenDia } from "@/components/resumenDia/HeroResumenDia";
import { KpiStripResumenDia } from "@/components/resumenDia/KpiStripResumenDia";
import { MoversResumenDia } from "@/components/resumenDia/MoversResumenDia";
import { obtenerReporteDiario } from "@/lib/reportes/reporteDiario";
import { getDatosResumenDia } from "@/lib/resumenDia/datos";

export const metadata: Metadata = {
  title: "Resumen del día",
  description: "Cómo viene el día en tiempo real: dólares, acciones argentinas, CEDEARs, bonos soberanos y cripto, en un solo vistazo.",
};

export default async function ResumenDelDiaPage() {
  const [datos, sesion, reporte] = await Promise.all([getDatosResumenDia(), auth(), obtenerReporteDiario()]);

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      {datos.noticias.length > 0 && <CarruselNoticias noticias={datos.noticias} />}

      <HeroResumenDia
        horaConsulta={datos.horaConsulta}
        mercadoAbierto={datos.mercadoAbierto}
        sentimiento={datos.sentimiento}
        estaLogueado={Boolean(sesion)}
        fechaReporteDisponible={reporte?.fechaCierre ?? null}
      />
      <KpiStripResumenDia datos={datos} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <div className="flex flex-col gap-5 rounded-xl border border-border/50 p-3 sm:p-4">
          <h2 className="text-sm font-semibold text-accent uppercase tracking-wide">Movers y amplitud del día</h2>
          <MoversResumenDia merval={datos.merval} cedears={datos.cedears} bonos={datos.bonos} />
        </div>

        <div className="flex flex-col gap-5 rounded-xl border border-border/50 p-3 sm:p-4">
          <h2 className="text-sm font-semibold text-accent uppercase tracking-wide">Dólares y cripto</h2>
          <ContextoCambiarioResumenDia dolares={datos.dolares} />
          <CriptoHoyResumenDia cripto={datos.cripto} />
        </div>
      </div>
    </main>
  );
}
