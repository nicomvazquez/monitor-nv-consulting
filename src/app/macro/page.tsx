import type { Metadata } from "next";
import { IndicadoresMacro } from "@/components/macro/IndicadoresMacro";
import { getRiesgoPais } from "@/lib/argentinadatos/riesgoPais";
import { getIndicadoresMacro } from "@/lib/bcra/macro";
import { getIndicadoresMacroUsa } from "@/lib/fred/macro";
import { getVix } from "@/lib/yahoofinance/vix";

export const metadata: Metadata = {
  title: "Macro",
  description: "Indicadores macroeconómicos de Argentina (BCRA) y Estados Unidos (FRED), riesgo país y VIX.",
};

function logError(panel: string, cause: unknown) {
  console.error(`[${panel}]`, cause);
}

async function fetchMacro() {
  try {
    return { indicadores: await getIndicadoresMacro(), error: null as string | null };
  } catch (cause) {
    logError("macro-bcra", cause);
    return {
      indicadores: null,
      error: "No se pudieron cargar los indicadores macro. Probá recargar la página en unos minutos.",
    };
  }
}

async function fetchRiesgoPais() {
  try {
    return { riesgoPais: await getRiesgoPais(), riesgoPaisError: null as string | null };
  } catch (cause) {
    logError("riesgo-pais", cause);
    return {
      riesgoPais: null,
      riesgoPaisError: "No se pudo cargar el riesgo país. Probá recargar la página en unos minutos.",
    };
  }
}

async function fetchMacroUsa() {
  try {
    return { indicadoresUsa: await getIndicadoresMacroUsa(), errorUsa: null as string | null };
  } catch (cause) {
    logError("macro-usa", cause);
    return {
      indicadoresUsa: null,
      errorUsa: "No se pudieron cargar los indicadores macro de EE.UU. Probá recargar la página en unos minutos.",
    };
  }
}

async function fetchVix() {
  try {
    return { vix: await getVix(), vixError: null as string | null };
  } catch (cause) {
    logError("vix", cause);
    return { vix: null, vixError: "No se pudo cargar el VIX. Probá recargar la página en unos minutos." };
  }
}

/**
 * Primera versión: el mismo panel "Indicadores macro" que ya vive en el
 * sidebar de la home, pero en su propia página — arranca acá para después
 * seguir sumando cosas (ver conversación), no es el punto final.
 */
export default async function MacroPage() {
  const [macro, riesgoPais, macroUsa, vix] = await Promise.all([
    fetchMacro(),
    fetchRiesgoPais(),
    fetchMacroUsa(),
    fetchVix(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Macro</h1>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Indicadores macroeconómicos de Argentina y Estados Unidos, riesgo país y VIX.
        </p>
      </div>

      <div className="max-w-xl">
        <IndicadoresMacro
          indicadores={macro.indicadores}
          error={macro.error}
          riesgoPais={riesgoPais.riesgoPais}
          riesgoPaisError={riesgoPais.riesgoPaisError}
          indicadoresUsa={macroUsa.indicadoresUsa}
          errorUsa={macroUsa.errorUsa}
          vix={vix.vix}
          vixError={vix.vixError}
        />
      </div>
    </main>
  );
}
