import { cache } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { ControladorFichaAccion } from "@/components/acciones/ControladorFichaAccion";
import { getComparadorSectorialAccionArgentina } from "@/lib/acciones/peersSectoriales";
import { getDolares } from "@/lib/dolarapi/dolares";
import { getAccionPorSimbolo } from "@/lib/iol/cotizaciones";
import { isMercadoAbierto } from "@/lib/iol/market-hours";
import type { AccionCompleta } from "@/lib/iol/types";
import { getCotizacionAdr, type CotizacionAdr } from "@/lib/yahoofinance/adrs";
import { getFundamentals, getHistoricoOhlcv, type Fundamentals } from "@/lib/yahoofinance/fundamentals";
import type { PuntoOhlcv } from "@/lib/iol/equityAnalytics";
import type { ComparadorSectorial } from "@/lib/acciones/peersSectoriales";

/**
 * Profundidad del histórico: ~5 años para cubrir el rango "5A" del gráfico y
 * dejar que EMA 200/SMA 200 tengan suficiente cola previa en cualquier
 * ventana visible, no solo en "5A".
 */
const MESES_HISTORICO = 60;

interface DatosFicha {
  fundamentals: Fundamentals | null;
  ohlcv: PuntoOhlcv[];
  accionIol: { accion: AccionCompleta; panel: "lider" | "general" } | null;
  mercadoAbierto: boolean;
  cclVenta: number | null;
  adr: CotizacionAdr | null;
  comparador: ComparadorSectorial | null;
}

/**
 * Cada fuente se resuelve por separado (`allSettled`): si el ADR, el CCL o
 * los pares sectoriales fallan, la ficha igual se arma con lo que sí llegó
 * (y lo que falta se marca N/D en la UI) en vez de romper toda la página por
 * una fuente secundaria caída. Los fundamentales de Yahoo son la única
 * pieza sin la que no tiene sentido mostrar nada.
 */
const fetchDatos = cache(async (simbolo: string): Promise<DatosFicha> => {
  const [fundamentals, ohlcv, accionIol, mercadoAbierto, dolares, adr, comparador] = await Promise.allSettled([
    getFundamentals(simbolo),
    getHistoricoOhlcv(simbolo, MESES_HISTORICO),
    getAccionPorSimbolo(simbolo),
    isMercadoAbierto(),
    getDolares(),
    getCotizacionAdr(simbolo),
    getComparadorSectorialAccionArgentina(simbolo),
  ]);

  if (fundamentals.status === "rejected") console.error(`[acciones-argentinas/${simbolo}:fundamentals]`, fundamentals.reason);
  if (ohlcv.status === "rejected") console.error(`[acciones-argentinas/${simbolo}:ohlcv]`, ohlcv.reason);
  if (accionIol.status === "rejected") console.error(`[acciones-argentinas/${simbolo}:iol]`, accionIol.reason);
  if (dolares.status === "rejected") console.error(`[acciones-argentinas/${simbolo}:ccl]`, dolares.reason);
  if (adr.status === "rejected") console.error(`[acciones-argentinas/${simbolo}:adr]`, adr.reason);
  if (comparador.status === "rejected") console.error(`[acciones-argentinas/${simbolo}:comparador]`, comparador.reason);

  return {
    fundamentals: fundamentals.status === "fulfilled" ? fundamentals.value : null,
    ohlcv: ohlcv.status === "fulfilled" ? ohlcv.value : [],
    accionIol: accionIol.status === "fulfilled" ? accionIol.value : null,
    mercadoAbierto: mercadoAbierto.status === "fulfilled" ? mercadoAbierto.value : false,
    cclVenta: dolares.status === "fulfilled" ? (dolares.value.find((dolar) => dolar.casa === "contadoconliqui")?.venta ?? null) : null,
    adr: adr.status === "fulfilled" ? adr.value : null,
    comparador: comparador.status === "fulfilled" ? comparador.value : null,
  };
});

export async function generateMetadata({ params }: { params: Promise<{ simbolo: string }> }): Promise<Metadata> {
  const { simbolo } = await params;
  const simboloNormalizado = simbolo.toUpperCase();
  const { fundamentals } = await fetchDatos(simboloNormalizado);
  const nombre = fundamentals?.price?.longName ?? fundamentals?.price?.shortName ?? simboloNormalizado;
  return { title: `${simboloNormalizado} — ${nombre}` };
}

function EnlaceVolver() {
  return (
    <Link href="/acciones-argentinas" className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-accent">
      <ArrowLeft size={16} weight="bold" aria-hidden="true" />
      Acciones argentinas
    </Link>
  );
}

export default async function AccionFichaPage({ params }: { params: Promise<{ simbolo: string }> }) {
  const { simbolo } = await params;
  const simboloNormalizado = simbolo.toUpperCase();
  const { fundamentals, ohlcv, accionIol, mercadoAbierto, cclVenta, adr, comparador } = await fetchDatos(simboloNormalizado);

  if (!fundamentals || !accionIol) {
    return (
      <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 px-1 py-2 sm:px-6 sm:py-6">
        <EnlaceVolver />
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300 max-sm:px-2.5 max-sm:py-2">
          No hay datos suficientes para mostrar la ficha de {simboloNormalizado} en este momento.
        </p>
      </main>
    );
  }

  const perfil = fundamentals.assetProfile;
  const nombre = fundamentals.price?.longName ?? fundamentals.price?.shortName ?? simboloNormalizado;

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-5 px-1 py-2 sm:px-6 sm:py-6">
      <ControladorFichaAccion
        simbolo={simboloNormalizado}
        nombre={nombre}
        sector={perfil?.sector}
        industria={perfil?.industry}
        panel={accionIol.panel}
        accion={accionIol.accion}
        mercadoAbierto={mercadoAbierto}
        ohlcv={ohlcv}
        fundamentals={fundamentals}
        adr={adr}
        cclVenta={cclVenta}
        comparador={comparador}
      />

      <p className="px-1 text-[0.65rem] text-muted-foreground/60">
        Fuentes: IOL (cotización en vivo, puntas, estado de rueda) y Yahoo Finance ({simboloNormalizado}.BA, fundamentales e histórico). El CCL implícito es una derivación propia a partir del precio local, el precio del ADR y el dólar CCL de referencia — no un dato publicado por ningún bróker. Puede haber datos
        faltantes o desactualizados para acciones poco operadas.
      </p>
    </main>
  );
}
