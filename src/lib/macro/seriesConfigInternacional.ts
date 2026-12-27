/**
 * Mismo espíritu que `seriesConfig.ts` (metadata de presentación, no el dato
 * en sí) pero para el panel Internacional: acá no hay `BcraVariable` de por
 * medio, así que la clave es un id de texto propio (no un `idVariable`
 * sintético) — "FEDFUNDS"/"UST10Y" cuando coincide con el id real de FRED,
 * o uno inventado corto ("SPREAD_2S10S", "ORO") cuando la serie sale de
 * Yahoo Finance o es derivada.
 */
export type GrupoSerieInternacional = "mercados" | "tasas" | "preciosEmpleo" | "commodities" | "actividadConsumo";

export interface MacroSerieConfigInternacional {
  grupo: GrupoSerieInternacional;
  fuente: string;
  descripcionCorta: string;
  reglaInterpretacion?: string;
}

export const SERIES_CONFIG_INTERNACIONAL: Record<string, MacroSerieConfigInternacional> = {
  VIX: {
    grupo: "mercados",
    fuente: "Yahoo Finance",
    descripcionCorta: "Volatilidad implícita del S&P 500 a 30 días — el \"índice del miedo\": sube cuando el mercado espera turbulencia.",
    reglaInterpretacion: "Por debajo de 20 se lee como calma; arriba de 30, como estrés financiero generalizado.",
  },
  SP500: {
    grupo: "mercados",
    fuente: "Yahoo Finance",
    descripcionCorta: "Índice de las 500 mayores empresas que cotizan en EE.UU. — el termómetro más seguido de la bolsa estadounidense.",
  },
  DOW: {
    grupo: "mercados",
    fuente: "Yahoo Finance",
    descripcionCorta: "Promedio de 30 empresas industriales grandes de EE.UU. — el índice bursátil más antiguo, hoy menos representativo que el S&P 500.",
  },
  NASDAQ: {
    grupo: "mercados",
    fuente: "Yahoo Finance",
    descripcionCorta: "Índice con mayor peso de tecnología — más sensible a expectativas de tasas de interés que el S&P 500.",
  },
  RUSSELL: {
    grupo: "mercados",
    fuente: "Yahoo Finance",
    descripcionCorta: "Índice de 2000 empresas chicas de EE.UU. — más expuesto al mercado interno que las grandes multinacionales del S&P 500.",
  },
  BOVESPA: {
    grupo: "mercados",
    fuente: "Yahoo Finance",
    descripcionCorta: "Principal índice bursátil de Brasil, en dólares — referencia del vecino de mayor peso económico en la región.",
  },
  DXY: {
    grupo: "mercados",
    fuente: "Yahoo Finance",
    descripcionCorta: "Índice del dólar frente a las principales monedas desarrolladas (euro, yen, libra, entre otras).",
    reglaInterpretacion: "Un dólar más fuerte globalmente suele presionar a la baja los precios de commodities y a las monedas emergentes.",
  },
  FEDFUNDS: {
    grupo: "tasas",
    fuente: "FRED (Reserva Federal)",
    descripcionCorta: "Tasa de política monetaria de la Reserva Federal de EE.UU. — la referencia para el costo del dinero en dólares.",
  },
  UST10Y: {
    grupo: "tasas",
    fuente: "FRED (Reserva Federal)",
    descripcionCorta: "Rendimiento del bono del Tesoro de EE.UU. a 10 años — la \"tasa libre de riesgo\" de referencia global.",
    reglaInterpretacion: "Sube cuando el mercado espera más inflación o más suba de tasas; es la vara con la que se compara el riesgo país.",
  },
  UST2Y: {
    grupo: "tasas",
    fuente: "FRED (Reserva Federal)",
    descripcionCorta: "Rendimiento del bono del Tesoro de EE.UU. a 2 años — refleja mejor que el de 10 años la expectativa de tasas de corto plazo.",
  },
  SPREAD_2S10S: {
    grupo: "tasas",
    fuente: "FRED (Reserva Federal)",
    descripcionCorta: "Diferencia entre el rendimiento a 10 años y a 2 años — la \"curva de rendimientos\".",
    reglaInterpretacion: "Cuando se vuelve negativa (se invierte) históricamente anticipó recesiones en EE.UU. con 12-18 meses de anticipación.",
  },
  M2: {
    grupo: "tasas",
    fuente: "FRED (Reserva Federal)",
    descripcionCorta: "Oferta monetaria en dólares (M2) — el equivalente estadounidense a la base monetaria del BCRA.",
  },
  CPI: {
    grupo: "preciosEmpleo",
    fuente: "FRED (Bureau of Labor Statistics)",
    descripcionCorta: "Variación interanual del índice de precios al consumidor de EE.UU. — la medida de inflación más citada.",
  },
  PCE: {
    grupo: "preciosEmpleo",
    fuente: "FRED (Bureau of Economic Analysis)",
    descripcionCorta: "Variación interanual del índice de precios del gasto en consumo — la medida de inflación que la Fed mira para decidir tasas.",
  },
  DESEMPLEO: {
    grupo: "preciosEmpleo",
    fuente: "FRED (Bureau of Labor Statistics)",
    descripcionCorta: "Tasa de desempleo de EE.UU. — junto con la inflación, el otro mandato de la Reserva Federal.",
  },
  PBI: {
    grupo: "preciosEmpleo",
    fuente: "FRED (Bureau of Economic Analysis)",
    descripcionCorta: "Variación trimestral anualizada del PBI de EE.UU. — el ritmo de crecimiento de la economía más grande del mundo.",
  },
  ORO: {
    grupo: "commodities",
    fuente: "Yahoo Finance",
    descripcionCorta: "Precio del oro — activo de refugio cuando sube la aversión al riesgo o se espera más inflación.",
  },
  PETROLEO: {
    grupo: "commodities",
    fuente: "Yahoo Finance",
    descripcionCorta: "Precio del petróleo WTI — referencia global de energía, con efecto directo sobre la inflación de cualquier país importador.",
  },
  SOJA: {
    grupo: "commodities",
    fuente: "Yahoo Finance",
    descripcionCorta: "Precio de la soja — el principal commodity de exportación argentino.",
    reglaInterpretacion: "Una suba abarata las retenciones en términos reales y mejora la balanza comercial argentina, a igual volumen exportado.",
  },
  MAIZ: {
    grupo: "commodities",
    fuente: "Yahoo Finance",
    descripcionCorta: "Precio del maíz — segundo cultivo de exportación en volumen para Argentina.",
  },
  TRIGO: {
    grupo: "commodities",
    fuente: "Yahoo Finance",
    descripcionCorta: "Precio del trigo — tercer cultivo agrícola de exportación relevante para Argentina.",
  },
  WALCL: {
    grupo: "tasas",
    fuente: "FRED (Reserva Federal)",
    descripcionCorta: "Tamaño del balance de la Reserva Federal — crece con la compra de bonos (QE) y se achica cuando los deja vencer (QT).",
    reglaInterpretacion: "Una suba inyecta liquidez al sistema financiero; una baja sostenida (QT) la retira.",
  },
  HY_SPREAD: {
    grupo: "tasas",
    fuente: "FRED (ICE BofA)",
    descripcionCorta: "Sobretasa que pagan las empresas de EE.UU. con calificación crediticia más baja (high yield) frente al Tesoro.",
    reglaInterpretacion: "Una suba marcada indica que el mercado les exige más prima por riesgo de default — señal de aversión al riesgo.",
  },
  IG_SPREAD: {
    grupo: "tasas",
    fuente: "FRED (ICE BofA)",
    descripcionCorta: "Sobretasa que pagan las empresas de EE.UU. con grado de inversión (investment grade) frente al Tesoro.",
  },
  PAYEMS: {
    grupo: "preciosEmpleo",
    fuente: "FRED (Bureau of Labor Statistics)",
    descripcionCorta: "Nómina no agrícola: empleos netos creados en el mes en EE.UU. — el dato de empleo más seguido del mundo.",
  },
  BREAKEVEN_5Y: {
    grupo: "preciosEmpleo",
    fuente: "FRED (Reserva Federal)",
    descripcionCorta: "Inflación que el mercado de bonos espera en promedio para los próximos 5 años (implícita en el precio de los bonos).",
  },
  BREAKEVEN_10Y: {
    grupo: "preciosEmpleo",
    fuente: "FRED (Reserva Federal)",
    descripcionCorta: "Inflación que el mercado de bonos espera en promedio para los próximos 10 años.",
    reglaInterpretacion: "A diferencia del CPI (pasado), es una medida forward-looking: mide expectativa, no inflación ya ocurrida.",
  },
  UMCSENT: {
    grupo: "preciosEmpleo",
    fuente: "FRED (Universidad de Michigan)",
    descripcionCorta: "Índice de confianza del consumidor de EE.UU. — anticipa el ritmo del consumo, dos tercios del PBI estadounidense.",
  },
  EEM: {
    grupo: "mercados",
    fuente: "Yahoo Finance",
    descripcionCorta: "ETF que sigue a las bolsas de mercados emergentes (incluida Argentina) — mide el apetito global por riesgo emergente.",
    reglaInterpretacion: "Una suba suele coincidir con más apetito por activos de países emergentes, incluida la deuda y las acciones argentinas.",
  },
  UST3M: {
    grupo: "tasas",
    fuente: "FRED (Reserva Federal)",
    descripcionCorta: "Rendimiento de la Letra del Tesoro de EE.UU. a 3 meses — el extremo corto de la curva, el más sensible a la tasa de la Fed.",
  },
  ICSA: {
    grupo: "actividadConsumo",
    fuente: "FRED (Departamento de Trabajo)",
    descripcionCorta: "Solicitudes iniciales de seguro de desempleo en EE.UU., semanal — el dato de mercado laboral más frecuente y más en tiempo real.",
    reglaInterpretacion: "Por debajo de 300 mil se lee como un mercado laboral sólido; una suba sostenida suele anticipar un enfriamiento.",
  },
  HOUST: {
    grupo: "actividadConsumo",
    fuente: "FRED (Census Bureau)",
    descripcionCorta: "Inicios de construcción de viviendas en EE.UU. (tasa anualizada) — uno de los componentes más cíclicos de la actividad.",
  },
  RSXFS: {
    grupo: "actividadConsumo",
    fuente: "FRED (Census Bureau)",
    descripcionCorta: "Ventas minoristas en EE.UU. — el termómetro mensual del consumo, dos tercios del PBI estadounidense.",
  },
  BRENT: {
    grupo: "commodities",
    fuente: "Yahoo Finance",
    descripcionCorta: "Precio del petróleo Brent — referencia de precios de crudo fuera de EE.UU. (Europa, Medio Oriente, la mayoría de las importaciones argentinas).",
  },
  COBRE: {
    grupo: "commodities",
    fuente: "Yahoo Finance",
    descripcionCorta: "Precio del cobre — insumo clave de construcción e industria eléctrica, muy sensible al ciclo económico global (\"Dr. Copper\").",
  },
  GAS_NATURAL: {
    grupo: "commodities",
    fuente: "Yahoo Finance",
    descripcionCorta: "Precio del gas natural en EE.UU. (Henry Hub) — referencia relevante por el potencial exportador de Vaca Muerta.",
  },
  SHANGHAI: {
    grupo: "mercados",
    fuente: "Yahoo Finance",
    descripcionCorta: "Índice Compuesto de Shanghái — principal referencia bursátil de China, el mayor comprador de soja argentina.",
  },
  YUAN: {
    grupo: "mercados",
    fuente: "Yahoo Finance",
    descripcionCorta: "Tipo de cambio yuan chino por dólar (USD/CNY) — una devaluación del yuan suele presionar a la baja los precios de los commodities en dólares.",
  },
};

export function configInternacionalDe(id: string): MacroSerieConfigInternacional | undefined {
  return SERIES_CONFIG_INTERNACIONAL[id];
}
