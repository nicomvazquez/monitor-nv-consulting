import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { esPropietario } from "@/config/env";
import { CarruselNoticias } from "@/components/noticias/CarruselNoticias";
import { ContextoCambiarioResumenDia } from "@/components/resumenDia/ContextoCambiarioResumenDia";
import { CriptoHoyResumenDia } from "@/components/resumenDia/CriptoHoyResumenDia";
import { HeroResumenDia } from "@/components/resumenDia/HeroResumenDia";
import { KpiStripResumenDia } from "@/components/resumenDia/KpiStripResumenDia";
import { MoversResumenDia } from "@/components/resumenDia/MoversResumenDia";
import { obtenerReportePrivadoDiario } from "@/lib/reportes/reportePrivado";
import { getDatosResumenDia } from "@/lib/resumenDia/datos";

export const metadata: Metadata = {
  title: "Panel privado",
  // noindex: por las dudas, no reemplaza el chequeo de mail de abajo — es solo para que no aparezca en buscadores.
  robots: { index: false, follow: false },
};

/**
 * Nota interna de Arata S.A.: mismo formato y mismos datos que
 * `/resumen-del-dia` (no se duplica nada — se reusan sus componentes y su
 * fuente de datos tal cual), con la marca puesta en la óptica interna de
 * Arata en vez de la pública de Monitor, y con la descarga apuntando a la
 * nota diaria de Arata (`/api/panel-privado/reporte`, ver
 * `ReportePrivadoDocument.tsx`) en vez del reporte público de cierre.
 * Gateado por mail exacto (`OWNER_EMAIL`, ver `config/env.ts`): cualquier
 * otra persona logueada con Google, que hoy puede entrar al reporte
 * público, acá se encuentra un 404 — no un "no tenés permiso" que confirme
 * que la página existe.
 */
export default async function PanelPrivadoPage() {
  const sesion = await auth();
  if (!esPropietario(sesion?.user?.email)) notFound();

  const [datos, reporte] = await Promise.all([getDatosResumenDia(), obtenerReportePrivadoDiario()]);

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      {datos.noticias.length > 0 && <CarruselNoticias noticias={datos.noticias} />}

      <HeroResumenDia
        horaConsulta={datos.horaConsulta}
        mercadoAbierto={datos.mercadoAbierto}
        sentimiento={datos.sentimiento}
        estaLogueado
        titulo="Arata S.A. — Nota interna"
        subtitulo="Cómo viene el día para uso interno: dólares, acciones, bonos y cripto, en un vistazo."
        apiPathReporte="/api/panel-privado/reporte"
        nombreArchivoReporte="nota-interna"
        etiquetaReporte="Nota interna (Arata)"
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
