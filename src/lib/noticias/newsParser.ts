/**
 * Detección de tickers/activos mencionados en un titular, para armar pills que linkeen a la
 * ficha correspondiente de la app. Deliberadamente conservador: solo matchea códigos de ticker
 * exactos (con límite de palabra) o frases bien distintivas — nada de palabras sueltas ambiguas
 * (ej. "sol" o "Galicia" solas, que dan falsos positivos con el sol/la región española) para no
 * mostrar un pill que no corresponde al activo real.
 */
export interface TickerDetectado {
  etiqueta: string;
  href: string;
}

interface DefinicionTicker {
  etiqueta: string;
  patron: RegExp;
  href: string;
}

const DEFINICIONES: DefinicionTicker[] = [
  { etiqueta: "BTC", patron: /\bbitcoin\b|\bbtc\b/i, href: "/tokenomics/BTC" },
  { etiqueta: "ETH", patron: /\bethereum\b|\beth\b/i, href: "/tokenomics/ETH" },
  { etiqueta: "SOL", patron: /\bsolana\b/i, href: "/tokenomics/SOL" },
  { etiqueta: "XRP", patron: /\bxrp\b|\bripple\b/i, href: "/tokenomics/XRP" },
  { etiqueta: "Cripto", patron: /cripto|criptomoneda|stablecoin|blockchain/i, href: "/criptomonedas" },
  { etiqueta: "YPFD", patron: /\bypfd\b|\bypf\b/i, href: "/acciones-argentinas/YPFD" },
  { etiqueta: "GGAL", patron: /\bggal\b/i, href: "/acciones-argentinas/GGAL" },
  { etiqueta: "PAMP", patron: /\bpampa energ[ií]a\b|\bpamp\b/i, href: "/acciones-argentinas/PAMP" },
  { etiqueta: "AL30", patron: /\bal30\b/i, href: "/bonos" },
  { etiqueta: "GD30", patron: /\bgd30\b/i, href: "/bonos" },
  { etiqueta: "LECAP", patron: /\blecap(s)?\b/i, href: "/bonos" },
  { etiqueta: "Merval", patron: /\bmerval\b/i, href: "/acciones-argentinas" },
  { etiqueta: "CEDEARs", patron: /\bcedear(s)?\b/i, href: "/acciones-internacionales" },
  { etiqueta: "Riesgo País", patron: /riesgo pa[ií]s/i, href: "/macro" },
  { etiqueta: "BCRA", patron: /\bbcra\b|banco central/i, href: "/macro" },
  { etiqueta: "MEP", patron: /\bmep\b|d[oó]lar bolsa/i, href: "/resumen-del-dia" },
  { etiqueta: "CCL", patron: /\bccl\b|contado con liquidaci[oó]n/i, href: "/resumen-del-dia" },
  { etiqueta: "Dólar", patron: /\bd[oó]lar(es)?\b/i, href: "/resumen-del-dia" },
];

/** Tickers/activos detectados en un texto (título + lo que se le pase), sin duplicados, en el orden de `DEFINICIONES`. */
export function detectarTickers(texto: string): TickerDetectado[] {
  const detectados: TickerDetectado[] = [];
  for (const def of DEFINICIONES) {
    if (def.patron.test(texto)) detectados.push({ etiqueta: def.etiqueta, href: def.href });
  }
  return detectados;
}
