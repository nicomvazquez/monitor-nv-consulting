/**
 * Catálogo estático de bonos CER soberanos, cargado a mano desde fuentes
 * oficiales (no desde ninguna API — no existe una fuente gratuita con el
 * cronograma de pagos de estos bonos, ver auditoría del panel de bonos).
 * Fuentes por bono abajo de cada entrada.
 *
 * IMPORTANTE — por qué este catálogo NO alcanza para calcular una TIR real:
 * para pasar el cronograma (porcentajes del valor nominal original) a pesos
 * comparables contra el precio de mercado de hoy, hace falta el "valor
 * técnico" vigente — que depende del CER base de emisión (el valor del
 * índice CER el día de emisión de cada serie) y, en el caso de DICP, de los
 * intereses capitalizados entre 2003 y 2013. No tengo ese valor base
 * verificado contra una fuente oficial — usar un valor de memoria acá sería
 * exactamente el tipo de dato inventado que este panel tiene prohibido
 * mostrar. Por eso la TIR/duration de estos bonos queda en "missing" en
 * `lib/bonos/cer.ts` hasta que se cargue ese dato verificado.
 *
 * Lo que SÍ se puede mostrar con esto, con total confianza: el cronograma de
 * amortización/cupón real (fechas y porcentajes), para que el usuario vea
 * cuándo y cuánto cobra cada bono sin que se le muestre una TIR inventada.
 */

export type AmortizacionTipo = "semestral_igual" | "bullet";

export interface TramoCupon {
  /** "YYYY-MM-DD", inclusive. */
  desde: string;
  /** "YYYY-MM-DD", exclusive. */
  hasta: string;
  /** Tasa anual efectiva (cash, ya cobrada) de ese tramo, como % (ej. 5.83). */
  tasaCashPct: number;
  /** Tasa anual que se capitaliza al capital en vez de cobrarse (DICP, 2003-2013) — 0 si no capitaliza nada. */
  tasaCapitalizadaPct?: number;
}

export interface PagoAmortizacion {
  /** "YYYY-MM-DD". */
  fecha: string;
  /** % del valor nominal original que amortiza en esa fecha (ej. 5 para un 5%). */
  porcentaje: number;
}

export interface BonoCerCatalogo {
  ticker: string;
  /** IOL usa un ticker propio distinto del de Docta para el mismo bono (confirmado comparando descripciones en vivo) — se busca también por estos alias. */
  aliasesIol?: string[];
  nombre: string;
  ley: "Argentina";
  moneda: "ARS";
  fechaEmision: string;
  fechaVencimiento: string;
  amortizacionTipo: AmortizacionTipo;
  pagosAmortizacion: PagoAmortizacion[];
  tramosCupon: TramoCupon[];
  fuentes: string[];
}

export const CATALOGO_CER: BonoCerCatalogo[] = [
  {
    ticker: "DICP",
    aliasesIol: ["DIP0"],
    nombre: "Bono Discount en Pesos 5,83% Vto. 2033 (Ley Argentina)",
    ley: "Argentina",
    moneda: "ARS",
    fechaEmision: "2003-12-31",
    fechaVencimiento: "2033-12-31",
    amortizacionTipo: "semestral_igual",
    // 20 cuotas semestrales iguales del 5%, 30/06 y 31/12, desde 30/06/2024 hasta 31/12/2033.
    pagosAmortizacion: Array.from({ length: 20 }, (_, i) => {
      const anio = 2024 + Math.floor(i / 2);
      const mes = i % 2 === 0 ? "06-30" : "12-31";
      return { fecha: `${anio}-${mes}`, porcentaje: 5 };
    }),
    tramosCupon: [
      { desde: "2003-12-31", hasta: "2008-12-31", tasaCashPct: 2.79, tasaCapitalizadaPct: 3.04 },
      { desde: "2008-12-31", hasta: "2013-12-31", tasaCashPct: 4.06, tasaCapitalizadaPct: 1.77 },
      { desde: "2013-12-31", hasta: "2033-12-31", tasaCashPct: 5.83, tasaCapitalizadaPct: 0 },
    ],
    fuentes: [
      "https://sec.gov/Archives/edgar/data/914021/000095012305000302/y04567e424b5.htm",
      "https://www.argentina.gob.ar/sites/default/files/cupones.xlsx (hoja \"Discount $\")",
    ],
  },
  {
    ticker: "PARP",
    aliasesIol: ["PAP0"],
    nombre: "Bono a la Par en Pesos Step Up Vto. 2038 (Ley Argentina)",
    ley: "Argentina",
    moneda: "ARS",
    fechaEmision: "2003-12-31",
    fechaVencimiento: "2038-12-31",
    amortizacionTipo: "semestral_igual",
    // 20 cuotas semestrales iguales del 5%, 31/03 y 30/09, desde 30/09/2029 hasta 31/12/2038 (última fuera de patrón, según el prospecto).
    pagosAmortizacion: [
      ...Array.from({ length: 19 }, (_, i) => {
        const anio = 2029 + Math.floor(i / 2);
        const mesDia = i % 2 === 0 ? "09-30" : "03-31";
        return { fecha: `${anio}-${mesDia}`, porcentaje: 5 };
      }),
      { fecha: "2038-12-31", porcentaje: 5 },
    ],
    tramosCupon: [
      { desde: "2003-12-31", hasta: "2009-03-31", tasaCashPct: 0.63 },
      { desde: "2009-03-31", hasta: "2019-03-31", tasaCashPct: 1.18 },
      { desde: "2019-03-31", hasta: "2029-03-31", tasaCashPct: 1.77 },
      { desde: "2029-03-31", hasta: "2038-12-31", tasaCashPct: 2.48 },
    ],
    fuentes: [
      "https://sec.gov/Archives/edgar/data/914021/000095012305000302/y04567e424b5.htm",
      "https://www.argentina.gob.ar/sites/default/files/cupones.xlsx (hoja \"Par $\")",
    ],
  },
  {
    ticker: "TZXM7",
    nombre: "Bono del Tesoro Nacional en Pesos Cero Cupón con Ajuste por CER Vto. 31/03/2027",
    ley: "Argentina",
    moneda: "ARS",
    fechaEmision: "2024-05-20",
    fechaVencimiento: "2027-03-31",
    amortizacionTipo: "bullet",
    pagosAmortizacion: [{ fecha: "2027-03-31", porcentaje: 100 }],
    tramosCupon: [],
    fuentes: ["https://www.argentina.gob.ar/node/455629"],
  },
];

/**
 * TXMJ8 y TXMD8 (sub_asset_class "CER" en Docta) NO son BONCER puros: son
 * "duales CER/TAMAR" — al vencimiento pagan el MÁXIMO entre una fórmula
 * atada a CER y otra atada a la tasa TAMAR futura (desconocida hoy). No se
 * pueden modelar con un cronograma CER determinístico como los de arriba sin
 * asumir un escenario de TAMAR — se documentan acá para no mezclarlos por
 * error con la curva CER pura, no para calcular nada con ellos.
 */
export const CER_EXCLUIDOS_DUAL_TAMAR = ["TXMJ8", "TXMD8"] as const;

export function buscarEnCatalogoCer(ticker: string): BonoCerCatalogo | null {
  return CATALOGO_CER.find((b) => b.ticker === ticker || b.aliasesIol?.includes(ticker)) ?? null;
}
