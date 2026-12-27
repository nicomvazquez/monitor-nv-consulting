import type { Metadata } from "next";
import { MacroLocalPanel } from "@/components/macro/MacroLocalPanel";
import { MacroTabs } from "@/components/macro/MacroTabs";
import { PanelMacroInternacional } from "@/components/macro/PanelMacroInternacional";
import { getRiesgoPais, getRiesgoPaisHistorico } from "@/lib/argentinadatos/riesgoPais";
import { getHistoricoBcra } from "@/lib/bcra/historico";
import { getIndicadoresMacroLocalCompleto } from "@/lib/bcra/macro";
import { getIndicadoresDatosGobAr } from "@/lib/datosgobar/indicadoresLocal";
import { getDolares } from "@/lib/dolarapi/dolares";
import { getHistoricoFred } from "@/lib/fred/historico";
import { getIndicadoresIndec } from "@/lib/indec/indicadoresLocal";
import { getHistoricoBalanzaComercial, getHistoricoEmaeInteranual } from "@/lib/indec/historico";
import { getEmaeSectorial } from "@/lib/indec/sectores";
import { getCommodities } from "@/lib/yahoofinance/commodities";
import { getHistoricoYahoo } from "@/lib/yahoofinance/historico";
import { getIndicesAmericanos } from "@/lib/yahoofinance/indices";

/** Ids de `idVariable` del BCRA — ver `src/lib/bcra/config.ts`. */
const ID_TC_MINORISTA = 4;
const ID_TC_MAYORISTA = 5;
const ID_RESERVAS = 1;
const ID_INFLACION_MENSUAL = 27;
const ID_INFLACION_INTERANUAL = 28;
const ID_BADLAR_PRIVADA = 139;

/** "Máx" en el selector de rango recorta client-side sobre esto — alcanza para años de histórico diario y una década de histórico mensual. */
const LIMITE_HISTORICO_DIARIO = 1500;
const LIMITE_HISTORICO_MENSUAL = 120;
const LIMITE_HISTORICO_EMAE_COMERCIO = 36;
/** Yahoo Finance pide el histórico en meses, no en cantidad de puntos (a diferencia de BCRA/FRED). */
const MESES_HISTORICO_YAHOO = 48;
/** Series trimestrales/mensuales que solo se muestran como dato suelto (sin gráfico en el panel Internacional): alcanza con 2 puntos. */
const LIMITE_STAT_SUELTO = 2;
/** El balance de la Fed (WALCL) es semanal — 260 puntos son ~5 años, de sobra para "Máx". */
const LIMITE_HISTORICO_SEMANAL = 260;

export const metadata: Metadata = {
  title: "Macro",
  description: "Panel macroeconómico de Argentina (BCRA, INDEC, datos.gob.ar) y Estados Unidos (FRED, Yahoo Finance).",
};

function logError(panel: string, cause: unknown) {
  console.error(`[${panel}]`, cause);
}

async function fetchMacro() {
  try {
    return { indicadores: await getIndicadoresMacroLocalCompleto(), error: null as string | null };
  } catch (cause) {
    logError("macro-local:bcra", cause);
    return {
      indicadores: null,
      error: "No se pudieron cargar los indicadores macro. Probá recargar la página en unos minutos.",
    };
  }
}

async function fetchMacroExtra() {
  try {
    return { indicadoresExtra: await getIndicadoresDatosGobAr(), errorExtra: null as string | null };
  } catch (cause) {
    logError("macro-local:datos-gob-ar", cause);
    return {
      indicadoresExtra: null,
      errorExtra: "No se pudieron cargar algunos indicadores adicionales (IPC por categoría, salario mínimo, canastas, líneas de pobreza/indigencia).",
    };
  }
}

async function fetchIndec() {
  try {
    return { indicadoresIndec: await getIndicadoresIndec(), errorIndec: null as string | null };
  } catch (cause) {
    logError("macro-local:indec", cause);
    return {
      indicadoresIndec: null,
      errorIndec: "No se pudieron cargar algunos indicadores de INDEC (EMAE, mercado de trabajo, pobreza, salarios, comercio exterior).",
    };
  }
}

async function fetchRiesgoPais() {
  try {
    return { riesgoPais: await getRiesgoPais(), riesgoPaisError: null as string | null };
  } catch (cause) {
    logError("macro-local:riesgo-pais", cause);
    return {
      riesgoPais: null,
      riesgoPaisError: "No se pudo cargar el riesgo país. Probá recargar la página en unos minutos.",
    };
  }
}

async function fetchHistoricoRiesgoPais() {
  try {
    return { historicoRiesgoPais: await getRiesgoPaisHistorico(2000), historicoRiesgoPaisError: null as string | null };
  } catch (cause) {
    logError("macro-local:riesgo-pais-historico", cause);
    return {
      historicoRiesgoPais: [],
      historicoRiesgoPaisError: "No se pudo cargar la evolución del riesgo país.",
    };
  }
}

async function fetchHistoricoTcMinorista() {
  try {
    return {
      historicoTcMinorista: await getHistoricoBcra(ID_TC_MINORISTA, LIMITE_HISTORICO_DIARIO),
      historicoTcMinoristaError: null as string | null,
    };
  } catch (cause) {
    logError("macro-local:tc-minorista-historico", cause);
    return { historicoTcMinorista: [], historicoTcMinoristaError: "No se pudo cargar la evolución del tipo de cambio minorista." };
  }
}

async function fetchHistoricoTcMayorista() {
  try {
    return {
      historicoTcMayorista: await getHistoricoBcra(ID_TC_MAYORISTA, LIMITE_HISTORICO_DIARIO),
      historicoTcMayoristaError: null as string | null,
    };
  } catch (cause) {
    logError("macro-local:tc-mayorista-historico", cause);
    return { historicoTcMayorista: [], historicoTcMayoristaError: "No se pudo cargar la evolución del tipo de cambio mayorista." };
  }
}

async function fetchHistoricoReservas() {
  try {
    return {
      historicoReservas: await getHistoricoBcra(ID_RESERVAS, LIMITE_HISTORICO_DIARIO),
      historicoReservasError: null as string | null,
    };
  } catch (cause) {
    logError("macro-local:reservas-historico", cause);
    return { historicoReservas: [], historicoReservasError: "No se pudo cargar la evolución de las reservas." };
  }
}

async function fetchHistoricoIpcMensual() {
  try {
    return {
      historicoIpcMensual: await getHistoricoBcra(ID_INFLACION_MENSUAL, LIMITE_HISTORICO_MENSUAL),
      historicoIpcMensualError: null as string | null,
    };
  } catch (cause) {
    logError("macro-local:ipc-mensual-historico", cause);
    return { historicoIpcMensual: [], historicoIpcMensualError: "No se pudo cargar la evolución del IPC mensual." };
  }
}

async function fetchHistoricoInflacion() {
  try {
    return {
      historicoInflacion: await getHistoricoBcra(ID_INFLACION_INTERANUAL, LIMITE_HISTORICO_MENSUAL),
      historicoInflacionError: null as string | null,
    };
  } catch (cause) {
    logError("macro-local:inflacion-historico", cause);
    return { historicoInflacion: [], historicoInflacionError: "No se pudo cargar la evolución de la inflación." };
  }
}

async function fetchHistoricoBadlar() {
  try {
    return {
      historicoBadlar: await getHistoricoBcra(ID_BADLAR_PRIVADA, LIMITE_HISTORICO_DIARIO),
      historicoBadlarError: null as string | null,
    };
  } catch (cause) {
    logError("macro-local:badlar-historico", cause);
    return { historicoBadlar: [], historicoBadlarError: "No se pudo cargar la evolución de la tasa BADLAR." };
  }
}

async function fetchHistoricoEmae() {
  try {
    return {
      historicoEmae: await getHistoricoEmaeInteranual(LIMITE_HISTORICO_EMAE_COMERCIO),
      historicoEmaeError: null as string | null,
    };
  } catch (cause) {
    logError("macro-local:emae-historico", cause);
    return { historicoEmae: [], historicoEmaeError: "No se pudo cargar la evolución del EMAE." };
  }
}

async function fetchHistoricoBalanzaComercial() {
  try {
    return {
      historicoBalanzaComercial: await getHistoricoBalanzaComercial(LIMITE_HISTORICO_EMAE_COMERCIO),
      historicoBalanzaComercialError: null as string | null,
    };
  } catch (cause) {
    logError("macro-local:balanza-comercial-historico", cause);
    return { historicoBalanzaComercial: [], historicoBalanzaComercialError: "No se pudo cargar la evolución del comercio exterior." };
  }
}

async function fetchSectoresEmae() {
  try {
    return await getEmaeSectorial();
  } catch (cause) {
    logError("macro-local:emae-sectorial", cause);
    return [];
  }
}

/** Brecha cambiaria (blue vs. oficial): solo el valor del momento, sin histórico — es un dato aparte de `dolarapi.com`, no de BCRA/INDEC. */
async function fetchBrechaBlue() {
  try {
    const dolares = await getDolares();
    const oficial = dolares.find((d) => d.casa === "oficial");
    const blue = dolares.find((d) => d.casa === "blue");
    if (!oficial || !blue) return null;
    return ((blue.venta - oficial.venta) / oficial.venta) * 100;
  } catch (cause) {
    logError("macro-internacional:brecha-blue", cause);
    return null;
  }
}

async function fetchHistoricoVix() {
  try {
    return { historicoVix: await getHistoricoYahoo("^VIX", MESES_HISTORICO_YAHOO), errorVix: null as string | null };
  } catch (cause) {
    logError("macro-internacional:vix-historico", cause);
    return { historicoVix: [], errorVix: "No se pudo cargar el VIX." };
  }
}

async function fetchHistoricoSp500() {
  try {
    return { historicoSp500: await getHistoricoYahoo("^GSPC", MESES_HISTORICO_YAHOO), errorSp500: null as string | null };
  } catch (cause) {
    logError("macro-internacional:sp500-historico", cause);
    return { historicoSp500: [], errorSp500: "No se pudo cargar el S&P 500." };
  }
}

async function fetchHistoricoDxy() {
  try {
    return { historicoDxy: await getHistoricoYahoo("DX-Y.NYB", MESES_HISTORICO_YAHOO), errorDxy: null as string | null };
  } catch (cause) {
    logError("macro-internacional:dxy-historico", cause);
    return { historicoDxy: [], errorDxy: "No se pudo cargar el índice del dólar (DXY)." };
  }
}

async function fetchHistoricoOro() {
  try {
    return { historicoOro: await getHistoricoYahoo("GC=F", MESES_HISTORICO_YAHOO), errorOro: null as string | null };
  } catch (cause) {
    logError("macro-internacional:oro-historico", cause);
    return { historicoOro: [], errorOro: "No se pudo cargar el precio del oro." };
  }
}

async function fetchHistoricoPetroleo() {
  try {
    return { historicoPetroleo: await getHistoricoYahoo("CL=F", MESES_HISTORICO_YAHOO), errorPetroleo: null as string | null };
  } catch (cause) {
    logError("macro-internacional:petroleo-historico", cause);
    return { historicoPetroleo: [], errorPetroleo: "No se pudo cargar el precio del petróleo." };
  }
}

async function fetchHistoricoSoja() {
  try {
    return { historicoSoja: await getHistoricoYahoo("ZS=F", MESES_HISTORICO_YAHOO), errorSoja: null as string | null };
  } catch (cause) {
    logError("macro-internacional:soja-historico", cause);
    return { historicoSoja: [], errorSoja: "No se pudo cargar el precio de la soja." };
  }
}

async function fetchHistoricoUst10y() {
  try {
    return { historicoUst10y: await getHistoricoFred("DGS10", LIMITE_HISTORICO_DIARIO), errorUst10y: null as string | null };
  } catch (cause) {
    logError("macro-internacional:ust10y-historico", cause);
    return { historicoUst10y: [], errorUst10y: "No se pudo cargar el rendimiento del Tesoro a 10 años." };
  }
}

async function fetchHistoricoUst2y() {
  try {
    return { historicoUst2y: await getHistoricoFred("DGS2", LIMITE_HISTORICO_DIARIO), errorUst2y: null as string | null };
  } catch (cause) {
    logError("macro-internacional:ust2y-historico", cause);
    return { historicoUst2y: [], errorUst2y: "No se pudo cargar el rendimiento del Tesoro a 2 años." };
  }
}

async function fetchSpread2s10s() {
  try {
    return { spread2s10s: await getHistoricoFred("T10Y2Y", LIMITE_STAT_SUELTO), errorSpread: null as string | null };
  } catch (cause) {
    logError("macro-internacional:spread-2s10s", cause);
    return { spread2s10s: [], errorSpread: "No se pudo cargar el spread de la curva de rendimientos." };
  }
}

async function fetchHistoricoFedFunds() {
  try {
    return { historicoFedFunds: await getHistoricoFred("FEDFUNDS", LIMITE_HISTORICO_MENSUAL), errorFedFunds: null as string | null };
  } catch (cause) {
    logError("macro-internacional:fedfunds-historico", cause);
    return { historicoFedFunds: [], errorFedFunds: "No se pudo cargar la tasa de la Fed." };
  }
}

async function fetchHistoricoCpiUsa() {
  try {
    return {
      historicoCpi: await getHistoricoFred("CPIAUCSL", LIMITE_HISTORICO_MENSUAL, "pc1"),
      errorCpi: null as string | null,
    };
  } catch (cause) {
    logError("macro-internacional:cpi-historico", cause);
    return { historicoCpi: [], errorCpi: "No se pudo cargar la inflación (CPI) de EE.UU." };
  }
}

async function fetchHistoricoDesempleoUsa() {
  try {
    return { historicoDesempleo: await getHistoricoFred("UNRATE", LIMITE_HISTORICO_MENSUAL), errorDesempleo: null as string | null };
  } catch (cause) {
    logError("macro-internacional:desempleo-historico", cause);
    return { historicoDesempleo: [], errorDesempleo: "No se pudo cargar el desempleo de EE.UU." };
  }
}

async function fetchPceUsa() {
  try {
    return { pce: await getHistoricoFred("PCEPI", LIMITE_STAT_SUELTO, "pc1"), errorPce: null as string | null };
  } catch (cause) {
    logError("macro-internacional:pce", cause);
    return { pce: [], errorPce: "No se pudo cargar el índice de precios PCE." };
  }
}

async function fetchPbiUsa() {
  try {
    return { pbi: await getHistoricoFred("A191RL1Q225SBEA", LIMITE_STAT_SUELTO), errorPbi: null as string | null };
  } catch (cause) {
    logError("macro-internacional:pbi", cause);
    return { pbi: [], errorPbi: "No se pudo cargar el PBI de EE.UU." };
  }
}

async function fetchM2Usa() {
  try {
    return { m2: await getHistoricoFred("M2SL", LIMITE_STAT_SUELTO), errorM2: null as string | null };
  } catch (cause) {
    logError("macro-internacional:m2", cause);
    return { m2: [], errorM2: "No se pudo cargar la oferta monetaria (M2) de EE.UU." };
  }
}

async function fetchHistoricoWalcl() {
  try {
    return { historicoWalcl: await getHistoricoFred("WALCL", LIMITE_HISTORICO_SEMANAL), errorWalcl: null as string | null };
  } catch (cause) {
    logError("macro-internacional:walcl-historico", cause);
    return { historicoWalcl: [], errorWalcl: "No se pudo cargar el balance de la Reserva Federal." };
  }
}

async function fetchHistoricoHySpread() {
  try {
    return {
      historicoHySpread: await getHistoricoFred("BAMLH0A0HYM2", LIMITE_HISTORICO_DIARIO),
      errorHySpread: null as string | null,
    };
  } catch (cause) {
    logError("macro-internacional:hy-spread-historico", cause);
    return { historicoHySpread: [], errorHySpread: "No se pudo cargar el spread de crédito high yield." };
  }
}

async function fetchHistoricoIgSpread() {
  try {
    return {
      historicoIgSpread: await getHistoricoFred("BAMLC0A0CM", LIMITE_HISTORICO_DIARIO),
      errorIgSpread: null as string | null,
    };
  } catch (cause) {
    logError("macro-internacional:ig-spread-historico", cause);
    return { historicoIgSpread: [], errorIgSpread: "No se pudo cargar el spread de crédito investment grade." };
  }
}

async function fetchHistoricoPayems() {
  try {
    return { historicoPayems: await getHistoricoFred("PAYEMS", LIMITE_STAT_SUELTO), errorPayems: null as string | null };
  } catch (cause) {
    logError("macro-internacional:payems", cause);
    return { historicoPayems: [], errorPayems: "No se pudo cargar la nómina no agrícola de EE.UU." };
  }
}

async function fetchBreakeven5y() {
  try {
    return { breakeven5y: await getHistoricoFred("T5YIE", LIMITE_STAT_SUELTO), errorBreakeven5y: null as string | null };
  } catch (cause) {
    logError("macro-internacional:breakeven-5y", cause);
    return { breakeven5y: [], errorBreakeven5y: "No se pudo cargar la inflación esperada a 5 años." };
  }
}

async function fetchBreakeven10y() {
  try {
    return { breakeven10y: await getHistoricoFred("T10YIE", LIMITE_STAT_SUELTO), errorBreakeven10y: null as string | null };
  } catch (cause) {
    logError("macro-internacional:breakeven-10y", cause);
    return { breakeven10y: [], errorBreakeven10y: "No se pudo cargar la inflación esperada a 10 años." };
  }
}

async function fetchUmcsent() {
  try {
    return { umcsent: await getHistoricoFred("UMCSENT", LIMITE_STAT_SUELTO), errorUmcsent: null as string | null };
  } catch (cause) {
    logError("macro-internacional:umcsent", cause);
    return { umcsent: [], errorUmcsent: "No se pudo cargar la confianza del consumidor de EE.UU." };
  }
}

async function fetchHistoricoEem() {
  try {
    return { historicoEem: await getHistoricoYahoo("EEM", MESES_HISTORICO_YAHOO), errorEem: null as string | null };
  } catch (cause) {
    logError("macro-internacional:eem-historico", cause);
    return { historicoEem: [], errorEem: "No se pudo cargar el ETF de mercados emergentes (EEM)." };
  }
}

async function fetchUst3m() {
  try {
    return { ust3m: await getHistoricoFred("DTB3", LIMITE_STAT_SUELTO), errorUst3m: null as string | null };
  } catch (cause) {
    logError("macro-internacional:ust3m", cause);
    return { ust3m: [], errorUst3m: "No se pudo cargar el rendimiento de la letra del Tesoro a 3 meses." };
  }
}

async function fetchHistoricoIcsa() {
  try {
    return { historicoIcsa: await getHistoricoFred("ICSA", LIMITE_HISTORICO_SEMANAL), errorIcsa: null as string | null };
  } catch (cause) {
    logError("macro-internacional:icsa-historico", cause);
    return { historicoIcsa: [], errorIcsa: "No se pudieron cargar las solicitudes de desempleo de EE.UU." };
  }
}

async function fetchHistoricoHoust() {
  try {
    return { historicoHoust: await getHistoricoFred("HOUST", LIMITE_HISTORICO_MENSUAL), errorHoust: null as string | null };
  } catch (cause) {
    logError("macro-internacional:houst-historico", cause);
    return { historicoHoust: [], errorHoust: "No se pudo cargar los permisos de construcción de EE.UU." };
  }
}

async function fetchHistoricoRsxfs() {
  try {
    return { historicoRsxfs: await getHistoricoFred("RSXFS", LIMITE_HISTORICO_MENSUAL), errorRsxfs: null as string | null };
  } catch (cause) {
    logError("macro-internacional:rsxfs-historico", cause);
    return { historicoRsxfs: [], errorRsxfs: "No se pudieron cargar las ventas minoristas de EE.UU." };
  }
}

async function fetchHistoricoShanghai() {
  try {
    return { historicoShanghai: await getHistoricoYahoo("000001.SS", MESES_HISTORICO_YAHOO), errorShanghai: null as string | null };
  } catch (cause) {
    logError("macro-internacional:shanghai-historico", cause);
    return { historicoShanghai: [], errorShanghai: "No se pudo cargar el índice Shanghai Composite." };
  }
}

async function fetchHistoricoYuan() {
  try {
    return { historicoYuan: await getHistoricoYahoo("CNY=X", MESES_HISTORICO_YAHOO), errorYuan: null as string | null };
  } catch (cause) {
    logError("macro-internacional:yuan-historico", cause);
    return { historicoYuan: [], errorYuan: "No se pudo cargar el tipo de cambio del yuan." };
  }
}

async function fetchHistoricoBrent() {
  try {
    return { historicoBrent: await getHistoricoYahoo("BZ=F", MESES_HISTORICO_YAHOO), errorBrent: null as string | null };
  } catch (cause) {
    logError("macro-internacional:brent-historico", cause);
    return { historicoBrent: [], errorBrent: "No se pudo cargar el precio del petróleo Brent." };
  }
}

async function fetchHistoricoCobre() {
  try {
    return { historicoCobre: await getHistoricoYahoo("HG=F", MESES_HISTORICO_YAHOO), errorCobre: null as string | null };
  } catch (cause) {
    logError("macro-internacional:cobre-historico", cause);
    return { historicoCobre: [], errorCobre: "No se pudo cargar el precio del cobre." };
  }
}

async function fetchHistoricoGasNatural() {
  try {
    return { historicoGasNatural: await getHistoricoYahoo("NG=F", MESES_HISTORICO_YAHOO), errorGasNatural: null as string | null };
  } catch (cause) {
    logError("macro-internacional:gas-natural-historico", cause);
    return { historicoGasNatural: [], errorGasNatural: "No se pudo cargar el precio del gas natural." };
  }
}

async function fetchIndicesInternacional() {
  try {
    return { indices: await getIndicesAmericanos(), errorIndices: null as string | null };
  } catch (cause) {
    logError("macro-internacional:indices", cause);
    return { indices: [], errorIndices: "No se pudieron cargar los índices bursátiles." };
  }
}

async function fetchCommoditiesInternacional() {
  try {
    return { commodities: await getCommodities(), errorCommodities: null as string | null };
  } catch (cause) {
    logError("macro-internacional:commodities", cause);
    return { commodities: [], errorCommodities: "No se pudieron cargar los commodities." };
  }
}

/**
 * Una sola página con un toggle (ver `MacroTabs`) entre "Local" y
 * "Internacional" — ambas vistas se piden server-side de entrada (mismo
 * criterio que `acciones-argentinas` con Panel Líder/General), el toggle
 * solo decide cuál se muestra, sin volver a pedir nada al cambiar de pestaña.
 * "Local" es el panel macroeconómico completo (`MacroLocalPanel`) y
 * "Internacional" su espejo con datos globales (`PanelMacroInternacional`):
 * header con controles, franja de KPIs y grilla de 3 columnas con pestañas.
 */
export default async function MacroPage() {
  const [
    macro,
    macroExtra,
    indec,
    riesgoPais,
    historicoRiesgoPais,
    historicoTcMinorista,
    historicoTcMayorista,
    historicoReservas,
    historicoIpcMensual,
    historicoInflacion,
    historicoBadlar,
    historicoEmae,
    historicoBalanzaComercial,
    sectoresEmae,
    brechaBlue,
    vix,
    sp500,
    dxy,
    oro,
    petroleo,
    soja,
    ust10y,
    ust2y,
    spread,
    fedFunds,
    cpiUsa,
    desempleoUsa,
    pce,
    pbi,
    m2,
    walcl,
    hySpread,
    igSpread,
    payems,
    breakeven5y,
    breakeven10y,
    umcsent,
    eem,
    ust3m,
    icsa,
    houst,
    rsxfs,
    shanghai,
    yuan,
    brent,
    cobre,
    gasNatural,
    indices,
    commodities,
  ] = await Promise.all([
    fetchMacro(),
    fetchMacroExtra(),
    fetchIndec(),
    fetchRiesgoPais(),
    fetchHistoricoRiesgoPais(),
    fetchHistoricoTcMinorista(),
    fetchHistoricoTcMayorista(),
    fetchHistoricoReservas(),
    fetchHistoricoIpcMensual(),
    fetchHistoricoInflacion(),
    fetchHistoricoBadlar(),
    fetchHistoricoEmae(),
    fetchHistoricoBalanzaComercial(),
    fetchSectoresEmae(),
    fetchBrechaBlue(),
    fetchHistoricoVix(),
    fetchHistoricoSp500(),
    fetchHistoricoDxy(),
    fetchHistoricoOro(),
    fetchHistoricoPetroleo(),
    fetchHistoricoSoja(),
    fetchHistoricoUst10y(),
    fetchHistoricoUst2y(),
    fetchSpread2s10s(),
    fetchHistoricoFedFunds(),
    fetchHistoricoCpiUsa(),
    fetchHistoricoDesempleoUsa(),
    fetchPceUsa(),
    fetchPbiUsa(),
    fetchM2Usa(),
    fetchHistoricoWalcl(),
    fetchHistoricoHySpread(),
    fetchHistoricoIgSpread(),
    fetchHistoricoPayems(),
    fetchBreakeven5y(),
    fetchBreakeven10y(),
    fetchUmcsent(),
    fetchHistoricoEem(),
    fetchUst3m(),
    fetchHistoricoIcsa(),
    fetchHistoricoHoust(),
    fetchHistoricoRsxfs(),
    fetchHistoricoShanghai(),
    fetchHistoricoYuan(),
    fetchHistoricoBrent(),
    fetchHistoricoCobre(),
    fetchHistoricoGasNatural(),
    fetchIndicesInternacional(),
    fetchCommoditiesInternacional(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Macro</h1>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Panel macroeconómico de Argentina y Estados Unidos, riesgo país y VIX.
        </p>
      </div>

      <MacroTabs
        local={
          <MacroLocalPanel
            indicadores={[...(macro.indicadores ?? []), ...(macroExtra.indicadoresExtra ?? []), ...(indec.indicadoresIndec ?? [])]}
            error={macro.error}
            errorExtra={macroExtra.errorExtra}
            errorIndec={indec.errorIndec}
            riesgoPais={riesgoPais.riesgoPais}
            riesgoPaisError={riesgoPais.riesgoPaisError}
            historicoRiesgoPais={historicoRiesgoPais.historicoRiesgoPais}
            historicoRiesgoPaisError={historicoRiesgoPais.historicoRiesgoPaisError}
            historicoTcMinorista={historicoTcMinorista.historicoTcMinorista}
            historicoTcMinoristaError={historicoTcMinorista.historicoTcMinoristaError}
            historicoTcMayorista={historicoTcMayorista.historicoTcMayorista}
            historicoTcMayoristaError={historicoTcMayorista.historicoTcMayoristaError}
            historicoReservas={historicoReservas.historicoReservas}
            historicoReservasError={historicoReservas.historicoReservasError}
            historicoIpcMensual={historicoIpcMensual.historicoIpcMensual}
            historicoIpcMensualError={historicoIpcMensual.historicoIpcMensualError}
            historicoInflacion={historicoInflacion.historicoInflacion}
            historicoInflacionError={historicoInflacion.historicoInflacionError}
            historicoBadlar={historicoBadlar.historicoBadlar}
            historicoBadlarError={historicoBadlar.historicoBadlarError}
            historicoEmae={historicoEmae.historicoEmae}
            historicoEmaeError={historicoEmae.historicoEmaeError}
            historicoBalanzaComercial={historicoBalanzaComercial.historicoBalanzaComercial}
            historicoBalanzaComercialError={historicoBalanzaComercial.historicoBalanzaComercialError}
            sectoresEmae={sectoresEmae}
            brechaBlue={brechaBlue}
          />
        }
        internacional={
          <PanelMacroInternacional
            historicoVix={vix.historicoVix}
            errorVix={vix.errorVix}
            historicoSp500={sp500.historicoSp500}
            errorSp500={sp500.errorSp500}
            historicoDxy={dxy.historicoDxy}
            errorDxy={dxy.errorDxy}
            historicoOro={oro.historicoOro}
            errorOro={oro.errorOro}
            historicoPetroleo={petroleo.historicoPetroleo}
            errorPetroleo={petroleo.errorPetroleo}
            historicoSoja={soja.historicoSoja}
            errorSoja={soja.errorSoja}
            historicoUst10y={ust10y.historicoUst10y}
            errorUst10y={ust10y.errorUst10y}
            historicoUst2y={ust2y.historicoUst2y}
            errorUst2y={ust2y.errorUst2y}
            historicoFedFunds={fedFunds.historicoFedFunds}
            errorFedFunds={fedFunds.errorFedFunds}
            historicoCpi={cpiUsa.historicoCpi}
            errorCpi={cpiUsa.errorCpi}
            historicoDesempleo={desempleoUsa.historicoDesempleo}
            errorDesempleo={desempleoUsa.errorDesempleo}
            spread2s10s={spread.spread2s10s}
            errorSpread={spread.errorSpread}
            pce={pce.pce}
            errorPce={pce.errorPce}
            pbi={pbi.pbi}
            errorPbi={pbi.errorPbi}
            m2={m2.m2}
            errorM2={m2.errorM2}
            historicoWalcl={walcl.historicoWalcl}
            errorWalcl={walcl.errorWalcl}
            historicoHySpread={hySpread.historicoHySpread}
            errorHySpread={hySpread.errorHySpread}
            historicoIgSpread={igSpread.historicoIgSpread}
            errorIgSpread={igSpread.errorIgSpread}
            historicoPayems={payems.historicoPayems}
            errorPayems={payems.errorPayems}
            breakeven5y={breakeven5y.breakeven5y}
            errorBreakeven5y={breakeven5y.errorBreakeven5y}
            breakeven10y={breakeven10y.breakeven10y}
            errorBreakeven10y={breakeven10y.errorBreakeven10y}
            umcsent={umcsent.umcsent}
            errorUmcsent={umcsent.errorUmcsent}
            historicoEem={eem.historicoEem}
            errorEem={eem.errorEem}
            ust3m={ust3m.ust3m}
            errorUst3m={ust3m.errorUst3m}
            historicoIcsa={icsa.historicoIcsa}
            errorIcsa={icsa.errorIcsa}
            historicoHoust={houst.historicoHoust}
            errorHoust={houst.errorHoust}
            historicoRsxfs={rsxfs.historicoRsxfs}
            errorRsxfs={rsxfs.errorRsxfs}
            historicoShanghai={shanghai.historicoShanghai}
            errorShanghai={shanghai.errorShanghai}
            historicoYuan={yuan.historicoYuan}
            errorYuan={yuan.errorYuan}
            historicoBrent={brent.historicoBrent}
            errorBrent={brent.errorBrent}
            historicoCobre={cobre.historicoCobre}
            errorCobre={cobre.errorCobre}
            historicoGasNatural={gasNatural.historicoGasNatural}
            errorGasNatural={gasNatural.errorGasNatural}
            indices={indices.indices}
            errorIndices={indices.errorIndices}
            commodities={commodities.commodities}
            errorCommodities={commodities.errorCommodities}
          />
        }
      />
    </main>
  );
}
