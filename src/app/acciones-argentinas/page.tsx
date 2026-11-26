import { GridFour, Table } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { MapaCalorTradingView } from "@/components/acciones/MapaCalorTradingView";
import { TablaAccionesCompleta } from "@/components/acciones/TablaAccionesCompleta";
import { Modulo } from "@/components/ui/Modulo";
import { getAccionesArgentinas } from "@/lib/iol/cotizaciones";
import type { AccionCompleta } from "@/lib/iol/types";

export const metadata: Metadata = {
  title: "Acciones argentinas",
  description:
    "Mapa de calor en vivo y todas las acciones del Panel Líder y el Panel General de BYMA, con precio, variación, apertura, máximo, mínimo, puntas y volumen.",
};

const NOMBRE_PANEL = { lider: "Panel Líder", general: "Panel General" } as const;

/**
 * Cada panel se pide y se falla por separado (`allSettled`, no `all`): antes,
 * si uno de los dos pedidos a IOL fallaba de forma transitoria, el `catch`
 * único tiraba abajo los dos paneles y ocultaba toda la tabla, aunque el otro
 * panel sí hubiera llegado bien. Así, un panel que falla solo se nota en ese
 * panel (con el motivo real logueado, para poder diagnosticarlo si se repite).
 */
async function fetchPaneles(): Promise<{ lider: AccionCompleta[]; general: AccionCompleta[]; fallidos: (keyof typeof NOMBRE_PANEL)[] }> {
  const [lider, general] = await Promise.allSettled([getAccionesArgentinas("lider"), getAccionesArgentinas("general")]);

  const fallidos: (keyof typeof NOMBRE_PANEL)[] = [];
  if (lider.status === "rejected") {
    console.error("[acciones-argentinas:lider]", lider.reason);
    fallidos.push("lider");
  }
  if (general.status === "rejected") {
    console.error("[acciones-argentinas:general]", general.reason);
    fallidos.push("general");
  }

  return {
    lider: lider.status === "fulfilled" ? lider.value : [],
    general: general.status === "fulfilled" ? general.value : [],
    fallidos,
  };
}

export default async function AccionesArgentinasPage() {
  const { lider, general, fallidos } = await fetchPaneles();

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Acciones argentinas</h1>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Panel Líder y Panel General de BYMA, con todos los datos que informa IOL: precio, apertura, máximo, mínimo, cierre anterior, puntas de compra/venta, volumen y operaciones.
        </p>
      </div>

      {fallidos.length > 0 && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300 max-sm:px-2.5 max-sm:py-2">
          No se pudo cargar {fallidos.map((panel) => NOMBRE_PANEL[panel]).join(" ni el ")}. Probá recargar la página en unos minutos
          {fallidos.length < 2 ? " — el otro panel sí se cargó bien" : ""}.
        </p>
      )}

      <Modulo
        titulo="Mapa de calor"
        descripcion="Merval o todas las acciones argentinas — agrupado por sector, tamaño por capitalización, color por variación del día"
        Icono={GridFour}
      >
        <MapaCalorTradingView opciones={["merval", "todas"]} inicial="merval" />
      </Modulo>

      {fallidos.length < 2 && (
        <Modulo titulo="Cotizaciones" descripcion="Elegí el panel para ver sus acciones" Icono={Table}>
          <TablaAccionesCompleta
            rutaBase="/acciones-argentinas"
            paneles={[
              { id: "lider", etiqueta: "Panel Líder", datos: lider },
              { id: "general", etiqueta: "Panel General", datos: general },
            ]}
          />
        </Modulo>
      )}
    </main>
  );
}
