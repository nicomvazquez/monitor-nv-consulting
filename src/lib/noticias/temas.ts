/** Temas de las noticias, en orden de prioridad: el primero que matchea el titular es su tema. */
export const TEMAS = [
  { id: "bonos", nombre: "Bonos y riesgo país", patron: /bono|riesgo pa[ií]s|tesoro|letra|cer\b|deuda/i },
  { id: "cripto", nombre: "Cripto", patron: /cripto|bitcoin|ethereum|stablecoin|usdt|binance|blockchain|solana|\bxrp\b|\bbtc\b|\beth\b|\btoken/i },
  { id: "dolar", nombre: "Dólar y reservas", patron: /d[oó]lar|cambiari|reservas|brecha|devaluaci[oó]n/i },
  { id: "acciones", nombre: "Acciones", patron: /acci[oó]n|merval|bolsa|cedear|panel l[ií]der/i },
  { id: "macro", nombre: "Macro y tasas", patron: /inflaci[oó]n|bcra|tasa|fmi|caputo|econom|fiscal|d[eé]ficit|super[aá]vit/i },
  { id: "internacional", nombre: "Internacional", patron: /wall street|s&p|nasdaq|dow jones|\bfed\b|estados unidos|petr[oó]leo|oro\b|commodit/i },
] as const;

export type TemaId = (typeof TEMAS)[number]["id"] | "todos";

/** Tema de un titular, o null si no matchea ninguno (igual se muestra, solo queda fuera de los filtros por tema). */
export function temaDe(titulo: string): (typeof TEMAS)[number]["id"] | null {
  return TEMAS.find((tema) => tema.patron.test(titulo))?.id ?? null;
}

/** Un color fijo por tema (a diferencia de un hash por medio): con solo 6 temas, conviene que cada uno sea siempre el mismo color. */
export const COLOR_TEMA: Record<Exclude<TemaId, "todos">, string> = {
  bonos: "bg-sky-500/15 text-sky-300",
  cripto: "bg-amber-500/15 text-amber-300",
  dolar: "bg-emerald-500/15 text-emerald-300",
  acciones: "bg-fuchsia-500/15 text-fuchsia-300",
  macro: "bg-violet-500/15 text-violet-300",
  internacional: "bg-rose-500/15 text-rose-300",
};
