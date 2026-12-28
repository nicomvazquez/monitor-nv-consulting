import { cache } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { ControladorFichaCedear } from "@/components/acciones/ControladorFichaCedear";
import { getComparadorSectorialCedear } from "@/lib/acciones/peersSectoriales";
import { getCedearPorSimbolo } from "@/lib/iol/cotizaciones";
import { isMercadoAbierto } from "@/lib/iol/market-hours";
import type { AccionCompleta } from "@/lib/iol/types";
import { getFundamentals, getHistoricoOhlcv, type Fundamentals } from "@/lib/yahoofinance/fundamentals";
import type { PuntoOhlcv } from "@/lib/iol/equityAnalytics";
import type { ComparadorSectorial } from "@/lib/acciones/peersSectoriales";

/** Mismo criterio que `/acciones-argentinas/[simbolo]`: ~5 años de profundidad para el rango "5A" del gráfico y las medias de 200 ruedas. */
const MESES_HISTORICO = 60;

interface DatosFichaCedear {
  fundamentals: Fundamentals | null;
  ohlcv: PuntoOhlcv[];
  cedear: { accion: AccionCompleta; enTop20: boolean } | null;
  mercadoAbierto: boolean;
  comparador: ComparadorSectorial | null;
}

/**
 * El símbolo del CEDEAR coincide con el ticker de la empresa real en su
 * mercado de origen (ver el mismo criterio ya establecido en
 * `DrawerAccion`/el historico route de esta sección), así que tanto
 * `fundamentals` como `ohlcv` se piden sin sufijo ".BA" — a diferencia de
 * `/acciones-argentinas`, donde sí hace falta. Cada fuente se resuelve por
 * separado (`allSettled`): si el comparador sectorial falla, la ficha igual
 * se arma con el resto.
 */
const fetchDatos = cache(async (simbolo: string): Promise<DatosFichaCedear> => {
  const [fundamentals, ohlcv, cedear, mercadoAbierto, comparador] = await Promise.allSettled([
    getFundamentals(simbolo, ""),
    getHistoricoOhlcv(simbolo, MESES_HISTORICO, ""),
    getCedearPorSimbolo(simbolo),
    isMercadoAbierto(),
    getComparadorSectorialCedear(simbolo),
  ]);

  if (fundamentals.status === "rejected") console.error(`[acciones-internacionales/${simbolo}:fundamentals]`, fundamentals.reason);
  if (ohlcv.status === "rejected") console.error(`[acciones-internacionales/${simbolo}:ohlcv]`, ohlcv.reason);
  if (cedear.status === "rejected") console.error(`[acciones-internacionales/${simbolo}:iol]`, cedear.reason);
  if (comparador.status === "rejected") console.error(`[acciones-internacionales/${simbolo}:comparador]`, comparador.reason);

  return {
    fundamentals: fundamentals.status === "fulfilled" ? fundamentals.value : null,
    ohlcv: ohlcv.status === "fulfilled" ? ohlcv.value : [],
    cedear: cedear.status === "fulfilled" ? cedear.value : null,
    mercadoAbierto: mercadoAbierto.status === "fulfilled" ? mercadoAbierto.value : false,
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
    <Link href="/acciones-internacionales" className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-accent">
      <ArrowLeft size={16} weight="bold" aria-hidden="true" />
      Acciones internacionales
    </Link>
  );
}

export default async function CedearFichaPage({ params }: { params: Promise<{ simbolo: string }> }) {
  const { simbolo } = await params;
  const simboloNormalizado = simbolo.toUpperCase();
  const { fundamentals, ohlcv, cedear, mercadoAbierto, comparador } = await fetchDatos(simboloNormalizado);

  if (!fundamentals || !cedear) {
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
      <ControladorFichaCedear
        simbolo={simboloNormalizado}
        nombre={nombre}
        sector={perfil?.sector}
        industria={perfil?.industry}
        enTop20={cedear.enTop20}
        accion={cedear.accion}
        mercadoAbierto={mercadoAbierto}
        ohlcv={ohlcv}
        fundamentals={fundamentals}
        exchangeSubyacente={fundamentals.price?.exchangeName}
        comparador={comparador}
      />

      <p className="px-1 text-[0.65rem] text-muted-foreground/60">
        Fuentes: IOL (cotización del CEDEAR en vivo, puntas, estado de rueda) y Yahoo Finance ({simboloNormalizado}, fundamentales e histórico de la
        empresa real detrás del CEDEAR). El ratio de conversión CEDEAR-acción real no está cargado en la app, así que no se muestra un CCL implícito
        para este instrumento. Puede haber datos faltantes para CEDEARs poco conocidos.
      </p>
    </main>
  );
}
