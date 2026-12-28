import type { FilaExchangeArs } from "@/lib/criptoya/ars";

/**
 * Proxy de "basis anualizada": no hay fuente gratuita de un futuro dated
 * (trimestral) para compararlo contra spot, así que se anualiza el funding
 * OI-weighted (3 pagos de 8hs por día × 365) — es lo que efectivamente
 * arbitra el perpetuo contra el índice, pero es una aproximación, nunca la
 * basis real de un futuro con vencimiento. Se rotula así en la UI.
 */
export function calcularBasisAnualizadaPct(fundingPromedioOiWeightedPct: number): number {
  return fundingPromedioOiWeightedPct * 3 * 365;
}

export type NivelCrowded = "alto" | "medio" | "bajo";

export interface CrowdedTrade {
  simbolo: string;
  nivel: NivelCrowded;
  lado: "long" | "short" | null;
  motivo: string;
}

/**
 * Reglas puras (sin ML ni backtesting): mayoría de cuentas posicionada de un
 * lado + funding que la confirma + OI en alza = consenso apalancado nuevo,
 * más propenso a una liquidación en cascada si el precio se mueve en
 * contra. Es una lectura de estructura de mercado, no una señal de trading.
 */
export function detectarCrowdedTrade(params: { simbolo: string; longPct: number; fundingRatePct: number; oiVariacion24hPct: number }): CrowdedTrade {
  const { simbolo, longPct, fundingRatePct, oiVariacion24hPct } = params;
  const lado: "long" | "short" | null = longPct >= 60 ? "long" : longPct <= 40 ? "short" : null;
  if (!lado) return { simbolo, nivel: "bajo", lado: null, motivo: "Posicionamiento de cuentas balanceado (entre 40% y 60%)." };

  const fundingConfirma = lado === "long" ? fundingRatePct > 0.01 : fundingRatePct < -0.01;
  const oiSube = oiVariacion24hPct > 2;

  if (fundingConfirma && oiSube) {
    return {
      simbolo,
      nivel: "alto",
      lado,
      motivo: `${longPct.toFixed(0)}% de cuentas ${lado === "long" ? "largas" : "cortas"}, funding lo confirma y el OI sube: apalancamiento nuevo en la misma dirección.`,
    };
  }
  if (fundingConfirma || oiSube) {
    return {
      simbolo,
      nivel: "medio",
      lado,
      motivo: `${longPct.toFixed(0)}% de cuentas ${lado === "long" ? "largas" : "cortas"}, pero solo ${fundingConfirma ? "el funding" : "el OI en alza"} lo refuerza hoy.`,
    };
  }
  return {
    simbolo,
    nivel: "bajo",
    lado,
    motivo: `${longPct.toFixed(0)}% de cuentas ${lado === "long" ? "largas" : "cortas"}, sin funding ni OI que lo confirmen hoy.`,
  };
}

export interface RutaArbitraje {
  etiqueta: string;
  precio: number;
  /** USDT obtenidos (dirección "compra") o ARS recibidos (dirección "venta") — ver docstring de `calcularRutaArbitraje`. */
  resultado: number;
  diferenciaVsMepPct: number | null;
}

/**
 * Ordena los exchanges de CriptoYa (ya curados en `exchangesArs`) de mejor a
 * peor para la dirección elegida. "Compra": `monto` son ARS a gastar, mejor
 * precio = menor `venta` (ask) → más USDT obtenidos. "Venta": `monto` son
 * USDT a vender, mejor precio = mayor `compra` (bid) → más ARS recibidos. En
 * ambos casos el resultado queda ordenado de mejor (índice 0) a peor
 * (último), así el caller no repite el criterio de "mejor" dos veces.
 */
export function calcularRutaArbitraje(direccion: "compra" | "venta", monto: number, filas: FilaExchangeArs[], mep: number | null): RutaArbitraje[] {
  if (monto <= 0 || filas.length === 0) return [];
  const precioDe = (f: FilaExchangeArs) => (direccion === "compra" ? f.venta : f.compra);
  const ordenadas = [...filas].sort((a, b) => (direccion === "compra" ? precioDe(a) - precioDe(b) : precioDe(b) - precioDe(a)));

  return ordenadas.map((f) => {
    const precio = precioDe(f);
    return {
      etiqueta: f.etiqueta,
      precio,
      resultado: direccion === "compra" ? monto / precio : monto * precio,
      diferenciaVsMepPct: mep !== null && mep > 0 ? (precio / mep - 1) * 100 : null,
    };
  });
}

interface PuntoSerieDiaria {
  fecha: string;
  valor: number;
}

/**
 * Correlación de Pearson sobre RETORNOS diarios (no sobre niveles: dos series
 * con tendencia compartida dan una correlación de niveles espuria incluso
 * sin relación real). Alinea por fecha calendario (intersección de ambas
 * series) — `null` si quedan menos de 15 retornos en común, ventana
 * demasiado corta para que el número signifique algo.
 */
export function calcularCorrelacionRetornos(serieA: PuntoSerieDiaria[], serieB: PuntoSerieDiaria[]): number | null {
  const mapaB = new Map(serieB.map((p) => [p.fecha.slice(0, 10), p.valor]));
  const pares: [number, number][] = [];
  for (const puntoA of serieA) {
    const valorB = mapaB.get(puntoA.fecha.slice(0, 10));
    if (valorB !== undefined) pares.push([puntoA.valor, valorB]);
  }
  if (pares.length < 16) return null;

  const retornosA: number[] = [];
  const retornosB: number[] = [];
  for (let i = 1; i < pares.length; i++) {
    retornosA.push(pares[i][0] / pares[i - 1][0] - 1);
    retornosB.push(pares[i][1] / pares[i - 1][1] - 1);
  }

  const mediaA = retornosA.reduce((a, b) => a + b, 0) / retornosA.length;
  const mediaB = retornosB.reduce((a, b) => a + b, 0) / retornosB.length;
  let numerador = 0;
  let denomA = 0;
  let denomB = 0;
  for (let i = 0; i < retornosA.length; i++) {
    const da = retornosA[i] - mediaA;
    const db = retornosB[i] - mediaB;
    numerador += da * db;
    denomA += da * da;
    denomB += db * db;
  }
  if (denomA === 0 || denomB === 0) return null;
  return numerador / Math.sqrt(denomA * denomB);
}
