import type { Metadata } from "next";
import { BonosTabs } from "@/components/bonos/BonosTabs";
import { datoError, datoOk, type EstadoDato } from "@/lib/bonos/estado";
import type { RiesgoPais } from "@/lib/argentinadatos/types";
import { getRiesgoPais } from "@/lib/argentinadatos/riesgoPais";
import { getDolares } from "@/lib/dolarapi/dolares";
import { getBonosSheet } from "@/lib/googlesheets/bonos";
import { getLecapsSheet } from "@/lib/googlesheets/lecaps";
import { getTasasCaucion, type FilaCaucion } from "@/lib/iol/caucion";
import { getBonosCer, getPrecioBono } from "@/lib/iol/cotizaciones";
import type { FilaCotizacion } from "@/lib/types";

export const metadata: Metadata = {
  title: "Bonos",
  description:
    "Panel de deuda pública soberana argentina: KPIs de riesgo país, tasas y dólar implícito, curvas de " +
    "rendimiento en pesos tasa fija, CER y hard dollar, y dólar linked — con TIR, duration, paridad y " +
    "sensibilidad calculadas a partir de datos reales, nunca estimadas.",
};

/** Los 3 tickers que Docta Capital reconoce como `DOLLAR_LINKED` dentro del universo soberano — ver auditoría del panel. */
const TICKERS_DOLAR_LINKED = ["TZV27", "TZVD8", "D12M7"];

async function fetchBonosSheet() {
  try {
    return { filas: await getBonosSheet(), error: null as string | null };
  } catch (cause) {
    console.error("[bonos-sheet]", cause);
    return {
      filas: null,
      error: "No se pudo cargar la tabla de bonos. Probá recargar la página en unos minutos.",
    };
  }
}

async function fetchLecapsSheet() {
  try {
    return { filas: await getLecapsSheet(), error: null as string | null };
  } catch (cause) {
    console.error("[lecaps-sheet]", cause);
    return {
      filas: null,
      error: "No se pudo cargar la tabla de LECAPs. Probá recargar la página en unos minutos.",
    };
  }
}

/** MEP y CCL: el primero es el dólar de referencia habitual para esta operatoria, el segundo arma el "canje" del KPI de dólar implícito. */
async function fetchDolares() {
  try {
    const dolares = await getDolares();
    const mep = dolares.find((d) => d.casa === "bolsa");
    const ccl = dolares.find((d) => d.casa === "contadoconliqui");
    return { mep: mep ? { compra: mep.compra, venta: mep.venta } : null, ccl: ccl?.venta ?? null };
  } catch (cause) {
    console.error("[dolares-bonos]", cause);
    return { mep: null, ccl: null };
  }
}

async function fetchCauciones() {
  try {
    return { filas: await getTasasCaucion(), error: null as string | null };
  } catch (cause) {
    console.error("[cauciones-bonos]", cause);
    return { filas: null as FilaCaucion[] | null, error: "No se pudo cargar la caución. Probá recargar la página en unos minutos." };
  }
}

async function fetchRiesgoPais(): Promise<EstadoDato<RiesgoPais>> {
  try {
    return datoOk(await getRiesgoPais());
  } catch (cause) {
    console.error("[riesgo-pais-bonos]", cause);
    return datoError("No se pudo cargar el riesgo país.");
  }
}

async function fetchCer() {
  try {
    return { cotizaciones: await getBonosCer(), error: null as string | null };
  } catch (cause) {
    console.error("[bonos-cer]", cause);
    return { cotizaciones: null as FilaCotizacion[] | null, error: "No se pudieron cargar las cotizaciones de bonos CER." };
  }
}

async function fetchDolarLinked() {
  try {
    const filas = await Promise.all(TICKERS_DOLAR_LINKED.map((ticker) => getPrecioBono(ticker)));
    return { filas: filas.filter((fila): fila is FilaCotizacion => fila !== null), error: null as string | null };
  } catch (cause) {
    console.error("[dolar-linked-bonos]", cause);
    return { filas: null as FilaCotizacion[] | null, error: "No se pudieron cargar las cotizaciones de dólar linked." };
  }
}

export default async function BonosPage() {
  const [bonosSheet, lecapsSheet, dolares, cauciones, riesgoPais, cer, dolarLinked] = await Promise.all([
    fetchBonosSheet(),
    fetchLecapsSheet(),
    fetchDolares(),
    fetchCauciones(),
    fetchRiesgoPais(),
    fetchCer(),
    fetchDolarLinked(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-8 max-sm:gap-4 px-6 max-sm:px-1 py-8 max-sm:py-2">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Bonos</h1>
        <p className="text-sm text-muted-foreground">Panel de deuda pública soberana argentina</p>
      </div>

      <BonosTabs
        bonos={bonosSheet}
        lecaps={lecapsSheet}
        dolarMep={dolares.mep}
        dolarCcl={dolares.ccl}
        cauciones={cauciones}
        riesgoPais={riesgoPais}
        cer={cer}
        dolarLinked={dolarLinked}
      />
    </main>
  );
}
