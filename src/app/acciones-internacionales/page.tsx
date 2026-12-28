import type { Metadata } from "next";
import { PanelAccionesInternacionales } from "@/components/acciones/PanelAccionesInternacionales";
import { getDolares } from "@/lib/dolarapi/dolares";
import { getAccionesInternacionales } from "@/lib/iol/cotizaciones";
import { isMercadoAbierto } from "@/lib/iol/market-hours";
import type { AccionCompleta } from "@/lib/iol/types";
import { getCotizacionYahoo } from "@/lib/yahoofinance/cotizacion";
import { getHistoricoYahoo } from "@/lib/yahoofinance/historico";
import type { FilaCotizacion } from "@/lib/types";

export const metadata: Metadata = {
  title: "Acciones internacionales",
  description:
    "Screener de CEDEARs operados en BYMA: pulso del día (S&P 500, amplitud, top movers, liquidez), filtros por sector y por actividad, y el detalle técnico de cada papel del panel de 20 más operados y el General.",
};

const NOMBRE_PANEL = { top20: "20 más operados", general: "General" } as const;

/**
 * Mismo criterio que `/acciones-argentinas`: cada fuente se pide y se falla
 * por separado (`allSettled`), así lo que falla solo se nota en esa pieza
 * puntual, sin ocultar el resto del screener. El mercado de referencia es
 * BYMA (los CEDEARs se operan ahí, no en EE.UU.) — mismo `isMercadoAbierto()`
 * que usa la página de acciones argentinas.
 */
async function fetchDatosMercado(): Promise<{
  top20: AccionCompleta[];
  general: AccionCompleta[];
  mercadoAbierto: boolean;
  ccl: number | null;
  indice: FilaCotizacion | null;
  historicoIndice: { fecha: string; valor: number }[];
  fallidos: string[];
}> {
  const [paneles, mercadoAbierto, dolares, indice, historicoIndice] = await Promise.allSettled([
    getAccionesInternacionales(),
    isMercadoAbierto(),
    getDolares(),
    getCotizacionYahoo({ ticker: "^GSPC", nombre: "S&P 500" }),
    getHistoricoYahoo("^GSPC", 1),
  ]);

  const fallidos: string[] = [];
  if (paneles.status === "rejected") {
    console.error("[acciones-internacionales:paneles]", paneles.reason);
    fallidos.push(`${NOMBRE_PANEL.top20} y ${NOMBRE_PANEL.general}`);
  }
  if (dolares.status === "rejected") console.error("[acciones-internacionales:ccl]", dolares.reason);
  if (indice.status === "rejected") console.error("[acciones-internacionales:sp500]", indice.reason);
  if (historicoIndice.status === "rejected") console.error("[acciones-internacionales:historico-sp500]", historicoIndice.reason);

  const ccl = dolares.status === "fulfilled" ? (dolares.value.find((dolar) => dolar.casa === "contadoconliqui")?.venta ?? null) : null;

  return {
    top20: paneles.status === "fulfilled" ? paneles.value.top20 : [],
    general: paneles.status === "fulfilled" ? paneles.value.general : [],
    mercadoAbierto: mercadoAbierto.status === "fulfilled" ? mercadoAbierto.value : false,
    ccl,
    indice: indice.status === "fulfilled" ? indice.value : null,
    historicoIndice: historicoIndice.status === "fulfilled" ? historicoIndice.value : [],
    fallidos,
  };
}

export default async function AccionesInternacionalesPage() {
  const datos = await fetchDatosMercado();

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <PanelAccionesInternacionales {...datos} />
    </main>
  );
}
