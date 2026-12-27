import type { Metadata } from "next";
import { PanelAccionesArgentinas } from "@/components/acciones/PanelAccionesArgentinas";
import { getDolares } from "@/lib/dolarapi/dolares";
import { getAccionesArgentinas } from "@/lib/iol/cotizaciones";
import { isMercadoAbierto } from "@/lib/iol/market-hours";
import type { AccionCompleta } from "@/lib/iol/types";
import { getCotizacionYahoo } from "@/lib/yahoofinance/cotizacion";
import { getHistoricoYahoo } from "@/lib/yahoofinance/historico";
import type { FilaCotizacion } from "@/lib/types";

export const metadata: Metadata = {
  title: "Acciones argentinas",
  description:
    "Screener de mercado de BYMA: pulso del día (Merval, amplitud, top movers, liquidez), filtros por sector y por actividad, y el detalle técnico de cada papel del Panel Líder y el Panel General.",
};

const NOMBRE_PANEL = { lider: "Panel Líder", general: "Panel General" } as const;

/**
 * Cada fuente se pide y se falla por separado (`allSettled`, no `all`):
 * antes, si un pedido fallaba de forma transitoria, el `catch` único tiraba
 * abajo toda la página. Así, lo que falla solo se nota en esa pieza puntual
 * (con el motivo real logueado), sin ocultar el resto del screener.
 */
async function fetchDatosMercado(): Promise<{
  lider: AccionCompleta[];
  general: AccionCompleta[];
  mercadoAbierto: boolean;
  ccl: number | null;
  merval: FilaCotizacion | null;
  historicoMerval: { fecha: string; valor: number }[];
  fallidos: string[];
}> {
  const [lider, general, mercadoAbierto, dolares, merval, historicoMerval] = await Promise.allSettled([
    getAccionesArgentinas("lider"),
    getAccionesArgentinas("general"),
    isMercadoAbierto(),
    getDolares(),
    getCotizacionYahoo({ ticker: "^MERV", nombre: "S&P Merval" }),
    getHistoricoYahoo("^MERV", 1),
  ]);

  const fallidos: string[] = [];
  if (lider.status === "rejected") {
    console.error("[acciones-argentinas:lider]", lider.reason);
    fallidos.push(NOMBRE_PANEL.lider);
  }
  if (general.status === "rejected") {
    console.error("[acciones-argentinas:general]", general.reason);
    fallidos.push(NOMBRE_PANEL.general);
  }
  if (dolares.status === "rejected") console.error("[acciones-argentinas:ccl]", dolares.reason);
  if (merval.status === "rejected") console.error("[acciones-argentinas:merval]", merval.reason);
  if (historicoMerval.status === "rejected") console.error("[acciones-argentinas:historico-merval]", historicoMerval.reason);

  const ccl = dolares.status === "fulfilled" ? (dolares.value.find((dolar) => dolar.casa === "contadoconliqui")?.venta ?? null) : null;

  return {
    lider: lider.status === "fulfilled" ? lider.value : [],
    general: general.status === "fulfilled" ? general.value : [],
    mercadoAbierto: mercadoAbierto.status === "fulfilled" ? mercadoAbierto.value : false,
    ccl,
    merval: merval.status === "fulfilled" ? merval.value : null,
    historicoMerval: historicoMerval.status === "fulfilled" ? historicoMerval.value : [],
    fallidos,
  };
}

export default async function AccionesArgentinasPage() {
  const datos = await fetchDatosMercado();

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <PanelAccionesArgentinas {...datos} />
    </main>
  );
}
