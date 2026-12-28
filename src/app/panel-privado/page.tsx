import { Table } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { esPropietario } from "@/config/env";
import { getRiesgoPais } from "@/lib/argentinadatos/riesgoPais";
import { datoError, datoOk } from "@/lib/bonos/estado";
import { getIndicadoresMacro } from "@/lib/bcra/macro";
import { getCryptosCompletas } from "@/lib/binance/cryptos";
import { getDatosPulsoCripto } from "@/lib/cripto/pulso";
import { getDolares } from "@/lib/dolarapi/dolares";
import { getIndicadoresMacroUsa } from "@/lib/fred/macro";
import { getBonosSheet } from "@/lib/googlesheets/bonos";
import { getLecapsSheet } from "@/lib/googlesheets/lecaps";
import { getCaucionesTabla, getTasasCaucion } from "@/lib/iol/caucion";
import {
  getAccionesArgentinas,
  getAccionesInternacionales,
  getBonosCer,
  getBonosSoberanosDolaresMep,
  getLetras,
  getPrecioBono,
} from "@/lib/iol/cotizaciones";
import type { FilaCotizacion } from "@/lib/types";
import { getVix } from "@/lib/yahoofinance/vix";
import { getCommodities } from "@/lib/yahoofinance/commodities";
import { getIndicesAmericanos } from "@/lib/yahoofinance/indices";
import { BonosTabs } from "@/components/bonos/BonosTabs";
import { PulsoGlobalSection } from "@/components/cripto/PulsoGlobalSection";
import { CriptoCompletaLivePanel } from "@/components/cryptos/CriptoCompletaLivePanel";
import { IndicadoresMacro } from "@/components/macro/IndicadoresMacro";
import { DescargarReporteButton } from "@/components/reportes/DescargarReporteButton";
import { TablaAccionesCompleta } from "@/components/acciones/TablaAccionesCompleta";
import { PanelSection } from "@/components/cotizaciones/PanelSection";
import { Modulo } from "@/components/ui/Modulo";

export const metadata: Metadata = {
  title: "Panel privado",
  // noindex: por las dudas, no reemplaza el chequeo de mail de abajo — es solo para que no aparezca en buscadores.
  robots: { index: false, follow: false },
};

/** Mismo criterio que el resto de las páginas (ver `lib/reportes/datosReporte.ts`): nunca deja que el fallo de un panel tire abajo los demás. */
async function resolver<T>(panel: string, fetcher: () => Promise<T>): Promise<{ datos: T | null; error: string | null }> {
  try {
    return { datos: await fetcher(), error: null };
  } catch (cause) {
    console.error(`[panel-privado:${panel}]`, cause);
    return { datos: null, error: "No se pudo cargar este panel." };
  }
}

async function fetchAccionesArgentinas() {
  try {
    const [lider, general] = await Promise.all([getAccionesArgentinas("lider", "cierre"), getAccionesArgentinas("general", "cierre")]);
    return { lider, general, error: null as string | null };
  } catch (cause) {
    console.error("[panel-privado:acciones-argentinas]", cause);
    return { lider: [], general: [], error: "No se pudieron cargar las acciones argentinas." };
  }
}

async function fetchAccionesInternacionales() {
  try {
    const { top20, general } = await getAccionesInternacionales("cierre");
    return { top20, general, error: null as string | null };
  } catch (cause) {
    console.error("[panel-privado:acciones-internacionales]", cause);
    return { top20: [], general: [], error: "No se pudieron cargar los CEDEARs." };
  }
}

async function fetchBonosSheet() {
  try {
    return { filas: await getBonosSheet(), error: null as string | null };
  } catch (cause) {
    console.error("[panel-privado:bonos-sheet]", cause);
    return { filas: null, error: "No se pudo cargar la tabla de bonos." };
  }
}

async function fetchLecapsSheet() {
  try {
    return { filas: await getLecapsSheet(), error: null as string | null };
  } catch (cause) {
    console.error("[panel-privado:lecaps-sheet]", cause);
    return { filas: null, error: "No se pudo cargar la tabla de LECAPs." };
  }
}

async function fetchDolares() {
  try {
    const dolares = await getDolares();
    const mep = dolares.find((d) => d.casa === "bolsa");
    const ccl = dolares.find((d) => d.casa === "contadoconliqui");
    return { mep: mep ? { compra: mep.compra, venta: mep.venta } : null, ccl: ccl?.venta ?? null };
  } catch (cause) {
    console.error("[panel-privado:dolares]", cause);
    return { mep: null, ccl: null };
  }
}

/** Los 3 tickers que Docta Capital reconoce como `DOLLAR_LINKED` dentro del universo soberano — ver auditoría del panel de bonos. */
const TICKERS_DOLAR_LINKED = ["TZV27", "TZVD8", "D12M7"];

async function fetchDolarLinked() {
  try {
    const filas = await Promise.all(TICKERS_DOLAR_LINKED.map((ticker) => getPrecioBono(ticker)));
    return { filas: filas.filter((fila): fila is FilaCotizacion => fila !== null), error: null as string | null };
  } catch (cause) {
    console.error("[panel-privado:dolar-linked]", cause);
    return { filas: null as FilaCotizacion[] | null, error: "No se pudieron cargar las cotizaciones de dólar linked." };
  }
}

/**
 * Resumen de trabajo privado: los mismos datos y componentes del resto del
 * sitio (nada de fuentes nuevas), pero todo junto en una sola página en vez
 * de repartido entre la home compacta y las páginas de detalle — pensado
 * para repasar el día completo de un vistazo. Gateado por mail exacto
 * (`OWNER_EMAIL`, ver `config/env.ts`): cualquier otra persona logueada con
 * Google, que hoy puede entrar al reporte público, acá se encuentra un 404
 * — no un "no tenés permiso" que confirme que la página existe.
 */
export default async function PanelPrivadoPage() {
  const sesion = await auth();
  if (!esPropietario(sesion?.user?.email)) notFound();

  const [
    macroAr,
    riesgoPais,
    macroUsa,
    vix,
    caucion,
    letras,
    bonosMep,
    bonosCer,
    accionesArgentinas,
    accionesInternacionales,
    bonosSheet,
    lecapsSheet,
    dolares,
    cauciones,
    dolarLinked,
    criptosCompletas,
    datosPulsoCripto,
    indices,
    commodities,
  ] = await Promise.all([
    resolver("macro-ar", getIndicadoresMacro),
    resolver("riesgo-pais", getRiesgoPais),
    resolver("macro-usa", getIndicadoresMacroUsa),
    resolver("vix", () => getVix("cierre")),
    resolver("caucion", getCaucionesTabla),
    resolver("letras", () => getLetras("cierre")),
    resolver("bonos-mep", () => getBonosSoberanosDolaresMep("cierre")),
    resolver("bonos-cer", () => getBonosCer("cierre")),
    fetchAccionesArgentinas(),
    fetchAccionesInternacionales(),
    fetchBonosSheet(),
    fetchLecapsSheet(),
    fetchDolares(),
    resolver("cauciones-bonos", getTasasCaucion),
    fetchDolarLinked(),
    resolver("criptos-completas", getCryptosCompletas),
    getDatosPulsoCripto(),
    resolver("indices", () => getIndicesAmericanos("cierre")),
    resolver("commodities", () => getCommodities("cierre")),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-6 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Panel privado</h1>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Resumen de trabajo — mismos datos del sitio, todos juntos en una sola página. Solo vos podés ver esto.
        </p>
      </div>

      <div className="max-w-sm">
        <DescargarReporteButton
          estaLogueado
          titulo="Nota interna (Arata)"
          apiPath="/api/panel-privado/reporte"
          nombreArchivo="nota-interna"
        />
      </div>

      <IndicadoresMacro
        indicadores={macroAr.datos}
        error={macroAr.error}
        riesgoPais={riesgoPais.datos}
        riesgoPaisError={riesgoPais.error}
        indicadoresUsa={macroUsa.datos}
        errorUsa={macroUsa.error}
        vix={vix.datos}
        vixError={vix.error}
      />

      <Modulo titulo="Acciones argentinas" descripcion="Panel Líder y Panel General" Icono={Table}>
        <TablaAccionesCompleta
          rutaBase="/acciones-argentinas"
          paneles={[
            { id: "lider", etiqueta: "Panel Líder", datos: accionesArgentinas.lider },
            { id: "general", etiqueta: "Panel General", datos: accionesArgentinas.general },
          ]}
        />
      </Modulo>

      <Modulo titulo="Acciones internacionales" descripcion="CEDEARs" Icono={Table}>
        <TablaAccionesCompleta
          rutaBase="/acciones-internacionales"
          paneles={[
            { id: "top20", etiqueta: "20 más operados", datos: accionesInternacionales.top20 },
            { id: "general", etiqueta: "General", datos: accionesInternacionales.general },
          ]}
        />
      </Modulo>

      <BonosTabs
        bonos={bonosSheet}
        lecaps={lecapsSheet}
        dolarMep={dolares.mep}
        dolarCcl={dolares.ccl}
        cauciones={{ filas: cauciones.datos, error: cauciones.error }}
        riesgoPais={riesgoPais.datos ? datoOk(riesgoPais.datos) : datoError(riesgoPais.error ?? "No se pudo cargar el riesgo país.")}
        cer={{ cotizaciones: bonosCer.datos, error: bonosCer.error }}
        dolarLinked={dolarLinked}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <PanelSection title="Letras" items={letras.datos} error={letras.error} />
        <PanelSection title="Bonos soberanos en dólares" items={bonosMep.datos} error={bonosMep.error} />
        <PanelSection title="Bonos CER" items={bonosCer.datos} error={bonosCer.error} />
        <PanelSection title="Caución" columnaPrecio="TNA" items={caucion.datos} error={caucion.error} />
      </div>

      <Modulo titulo="Criptomonedas" descripcion="Las 30 más importantes" Icono={Table}>
        <CriptoCompletaLivePanel inicial={criptosCompletas.datos ?? []} />
      </Modulo>

      <PulsoGlobalSection datos={datosPulsoCripto} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <PanelSection title="Índices" columnaPrecio="Último" items={indices.datos} error={indices.error} />
        <PanelSection title="Commodities" columnaPrecio="Último" items={commodities.datos} error={commodities.error} />
      </div>
    </main>
  );
}
