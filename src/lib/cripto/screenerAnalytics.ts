import type { ConfluenciaTecnica } from "@/lib/iol/equityAnalytics";
import type { CategoriaCripto } from "./categorias";

export type VistaScreenerCripto = "onchain" | "tecnico" | "tokenomics";

export interface MetricasOnChainCripto {
  marketCapUsd: number | null;
  fdvUsd: number | null;
  tvlUsd: number | null;
  fees24hUsd: number | null;
  sparkline7d: number[] | null;
}

export interface MetricasTecnicasCripto {
  rsi14: number | null;
  distEma20Pct: number | null;
  distEma50Pct: number | null;
  distEma200Pct: number | null;
  atrPorcentual: number | null;
  rvol: number | null;
  drawdownPct: number | null;
  /** Para reusar `BloqueTecnicoCripto` (y su badge) tal cual en el drawer del screener, sin recalcular nada client-side. */
  confluencia: ConfluenciaTecnica | null;
}

export interface MetricasDerivadosCripto {
  oiUsd: number | null;
  oiVariacion24hPct: number | null;
  fundingRatePct: number | null;
}

export interface MetricasTokenomicsCripto {
  circulantePct: number | null;
}

export interface FilaScreenerCripto {
  simbolo: string;
  nombre: string;
  categoria: CategoriaCripto;
  precioUsd: number | null;
  variacion24hPct: number | null;
  variacion7dPct: number | null;
  volumen24hUsd: number | null;
  onChain: MetricasOnChainCripto;
  tecnico: MetricasTecnicasCripto;
  derivados: MetricasDerivadosCripto;
  tokenomics: MetricasTokenomicsCripto;
}

/** FDV/MCap: >1 implica dilución futura (más tokens por emitirse) — `null` si falta alguno de los dos. */
export function calcularFdvMcapRatio(fdvUsd: number | null, marketCapUsd: number | null): number | null {
  if (fdvUsd == null || marketCapUsd == null || marketCapUsd <= 0) return null;
  return fdvUsd / marketCapUsd;
}

/** Umbral pedido por el usuario para la alerta visual de dilución. */
export const UMBRAL_ALERTA_FDV_MCAP = 2.5;

export type FiltroCategoriaScreener = "Top100" | "L1" | "L2" | "DeFi" | "AIRWA" | "Favoritas";

export function filasPorCategoria(filas: FilaScreenerCripto[], filtro: FiltroCategoriaScreener, favoritos: Set<string>): FilaScreenerCripto[] {
  switch (filtro) {
    case "Top100":
      return filas;
    case "L1":
      return filas.filter((f) => f.categoria === "L1");
    case "L2":
      return filas.filter((f) => f.categoria === "L2");
    case "DeFi":
      return filas.filter((f) => f.categoria === "DeFi");
    case "AIRWA":
      return filas.filter((f) => f.categoria === "AI" || f.categoria === "RWA");
    case "Favoritas":
      return filas.filter((f) => favoritos.has(f.simbolo));
  }
}

export function filasPorBusqueda(filas: FilaScreenerCripto[], busqueda: string): FilaScreenerCripto[] {
  const termino = busqueda.trim().toLowerCase();
  if (!termino) return filas;
  return filas.filter((f) => f.simbolo.toLowerCase().includes(termino) || f.nombre.toLowerCase().includes(termino));
}

export type ColumnaOrdenCripto =
  | "simbolo"
  | "precio"
  | "variacion24h"
  | "variacion7d"
  | "marketCap"
  | "tvl"
  | "fees24h"
  | "fdvMcap"
  | "rsi14"
  | "distEma20"
  | "distEma50"
  | "distEma200"
  | "atrPorcentual"
  | "rvol"
  | "drawdown"
  | "oiUsd"
  | "fundingRate"
  | "circulantePct";

export interface ConfigOrdenCripto {
  columna: ColumnaOrdenCripto;
  direccion: "asc" | "desc";
}

function valorOrdenable(fila: FilaScreenerCripto, columna: ColumnaOrdenCripto): number | string | null {
  switch (columna) {
    case "simbolo":
      return fila.simbolo;
    case "precio":
      return fila.precioUsd;
    case "variacion24h":
      return fila.variacion24hPct;
    case "variacion7d":
      return fila.variacion7dPct;
    case "marketCap":
      return fila.onChain.marketCapUsd;
    case "tvl":
      return fila.onChain.tvlUsd;
    case "fees24h":
      return fila.onChain.fees24hUsd;
    case "fdvMcap":
      return calcularFdvMcapRatio(fila.onChain.fdvUsd, fila.onChain.marketCapUsd);
    case "rsi14":
      return fila.tecnico.rsi14;
    case "distEma20":
      return fila.tecnico.distEma20Pct;
    case "distEma50":
      return fila.tecnico.distEma50Pct;
    case "distEma200":
      return fila.tecnico.distEma200Pct;
    case "atrPorcentual":
      return fila.tecnico.atrPorcentual;
    case "rvol":
      return fila.tecnico.rvol;
    case "drawdown":
      return fila.tecnico.drawdownPct;
    case "oiUsd":
      return fila.derivados.oiUsd;
    case "fundingRate":
      return fila.derivados.fundingRatePct;
    case "circulantePct":
      return fila.tokenomics.circulantePct;
  }
}

export function ordenarFilasCripto(filas: FilaScreenerCripto[], config: ConfigOrdenCripto): FilaScreenerCripto[] {
  const factor = config.direccion === "asc" ? 1 : -1;
  return [...filas].sort((a, b) => {
    const valorA = valorOrdenable(a, config.columna);
    const valorB = valorOrdenable(b, config.columna);
    if (valorA == null && valorB == null) return 0;
    if (valorA == null) return 1;
    if (valorB == null) return -1;
    if (typeof valorA === "string" || typeof valorB === "string") return factor * String(valorA).localeCompare(String(valorB), "es-AR");
    return factor * (valorA - valorB);
  });
}

/** CSV de lo que el usuario está viendo (filtrado/ordenado) — mismo criterio que `generarCsvAcciones`, columnas según la vista activa. */
export function generarCsvCripto(filas: FilaScreenerCripto[], vista: VistaScreenerCripto): string {
  if (vista === "tecnico") {
    const encabezados = ["Simbolo", "Precio", "RSI14", "DistEMA20%", "DistEMA50%", "DistEMA200%", "ATR%", "RVOL", "Drawdown%", "FundingRate%"];
    const filasCsv = filas.map((f) =>
      [f.simbolo, f.precioUsd, f.tecnico.rsi14, f.tecnico.distEma20Pct, f.tecnico.distEma50Pct, f.tecnico.distEma200Pct, f.tecnico.atrPorcentual, f.tecnico.rvol, f.tecnico.drawdownPct, f.derivados.fundingRatePct]
        .map((v) => v ?? "")
        .join(","),
    );
    return [encabezados.join(","), ...filasCsv].join("\n");
  }
  if (vista === "tokenomics") {
    const encabezados = ["Simbolo", "Precio", "MarketCap", "FDV", "FDV/MCap", "Circulante%"];
    const filasCsv = filas.map((f) =>
      [f.simbolo, f.precioUsd, f.onChain.marketCapUsd, f.onChain.fdvUsd, calcularFdvMcapRatio(f.onChain.fdvUsd, f.onChain.marketCapUsd), f.tokenomics.circulantePct]
        .map((v) => v ?? "")
        .join(","),
    );
    return [encabezados.join(","), ...filasCsv].join("\n");
  }
  const encabezados = ["Simbolo", "Precio", "Variacion24h%", "Variacion7d%", "MarketCap", "TVL", "Fees24h", "FDV/MCap"];
  const filasCsv = filas.map((f) =>
    [f.simbolo, f.precioUsd, f.variacion24hPct, f.variacion7dPct, f.onChain.marketCapUsd, f.onChain.tvlUsd, f.onChain.fees24hUsd, calcularFdvMcapRatio(f.onChain.fdvUsd, f.onChain.marketCapUsd)]
      .map((v) => v ?? "")
      .join(","),
  );
  return [encabezados.join(","), ...filasCsv].join("\n");
}
