import type { AccionCompleta, PuntaCotizacion } from "./types";

/**
 * Módulo puro de analítica de acciones para el screener de
 * `/acciones-argentinas`: sin `fetch`, sin estado, sin nada de React —
 * cada función toma datos ya resueltos y devuelve un resultado determinístico,
 * así se puede probar o reusar sin levantar la app.
 *
 * Capa A: todo lo que se puede calcular HOY con la foto que ya da IOL
 * (`AccionCompleta`), sin pedir histórico extra.
 * Capa B: indicadores técnicos que necesitan una serie OHLCV (`PuntoOhlcv`) —
 * en este repo esa serie solo se pide bajo demanda, al abrir el detalle de
 * un papel puntual (ver `DrawerAccion`), nunca para las ~150 filas de la
 * tabla a la vez: pedirle a Yahoo Finance un histórico por cada fila en cada
 * carga de página sería lento y pesado de más para lo que aporta.
 */

// ---------------------------------------------------------------------------
// Capa A — con la snapshot de IOL
// ---------------------------------------------------------------------------

/** `(apertura - cierreAnterior) / cierreAnterior`, en %. `null` si falta algún dato. */
export function calcularGapApertura(apertura: number | null | undefined, cierreAnterior: number | null | undefined): number | null {
  if (!apertura || !cierreAnterior) return null;
  return ((apertura - cierreAnterior) / cierreAnterior) * 100;
}

/** Dónde está el último precio dentro del rango del día, de 0 (en el mínimo) a 1 (en el máximo). `null` si el rango es nulo o falta algún dato. */
export function calcularPosicionEnRango(
  ultimo: number | null | undefined,
  minimo: number | null | undefined,
  maximo: number | null | undefined,
): number | null {
  if (ultimo == null || minimo == null || maximo == null || maximo === minimo) return null;
  return Math.min(1, Math.max(0, (ultimo - minimo) / (maximo - minimo)));
}

export interface SpreadBidAsk {
  monto: number;
  porcentaje: number;
}

/** Spread compra/venta en $ y en % (sobre la punta de venta). `null` si el título no tiene puntas vigentes (fuera de rueda o sin liquidez). */
export function calcularSpread(puntas: PuntaCotizacion | null | undefined): SpreadBidAsk | null {
  if (!puntas || !puntas.precioCompra || !puntas.precioVenta || puntas.precioVenta <= puntas.precioCompra) return null;
  const monto = puntas.precioVenta - puntas.precioCompra;
  return { monto, porcentaje: (monto / puntas.precioVenta) * 100 };
}

export interface Breadth {
  subas: number;
  bajas: number;
  sinCambios: number;
  sinDato: number;
  total: number;
  /** `null` cuando no hay bajas (no se puede armar un ratio contra cero). */
  ratioAlcistaBajista: number | null;
}

/** Amplitud de mercado (market breadth) de un panel: conteo de subas/bajas/sin cambios y el ratio entre alcistas y bajistas. */
export function calcularBreadth(acciones: { variacionPorcentual: number | null }[]): Breadth {
  let subas = 0;
  let bajas = 0;
  let sinCambios = 0;
  let sinDato = 0;
  for (const accion of acciones) {
    if (accion.variacionPorcentual == null) sinDato++;
    else if (accion.variacionPorcentual > 0) subas++;
    else if (accion.variacionPorcentual < 0) bajas++;
    else sinCambios++;
  }
  return { subas, bajas, sinCambios, sinDato, total: acciones.length, ratioAlcistaBajista: bajas > 0 ? subas / bajas : null };
}

export interface TopMovers<T> {
  subas: T[];
  bajas: T[];
}

/**
 * Top N subas y top N bajas del día por variación %, dejando afuera los títulos sin variación informada.
 * Genérico sobre `T` (no fijo a `AccionCompleta`): el resumen cruzado del día lo reusa también sobre
 * `FilaCotizacion[]` (CEDEARs, bonos), que no tiene todos los campos de `AccionCompleta`.
 */
export function calcularTopMovers<T extends { variacionPorcentual: number | null }>(acciones: T[], cantidad = 3): TopMovers<T> {
  const conVariacion = acciones.filter((accion): accion is T & { variacionPorcentual: number } => accion.variacionPorcentual != null);
  const subas = conVariacion
    .filter((accion) => accion.variacionPorcentual > 0)
    .sort((a, b) => b.variacionPorcentual - a.variacionPorcentual)
    .slice(0, cantidad);
  const bajas = conVariacion
    .filter((accion) => accion.variacionPorcentual < 0)
    .sort((a, b) => a.variacionPorcentual - b.variacionPorcentual)
    .slice(0, cantidad);
  return { subas, bajas };
}

export interface LiquidezTotal {
  operacionesTotales: number;
  volumenTotal: number;
  /** IOL suele traer `volumen` en 0 para buena parte del Panel General — con eso en `false`, mejor rankear por operaciones que mostrar guiones. */
  volumenPoblado: boolean;
}

/** Totales de actividad de un panel — para decidir si conviene mostrar volumen o, en su defecto, solo cantidad de operaciones. */
export function calcularLiquidezTotal(acciones: AccionCompleta[]): LiquidezTotal {
  const operacionesTotales = acciones.reduce((acumulado, accion) => acumulado + (accion.cantidadOperaciones || 0), 0);
  const volumenTotal = acciones.reduce((acumulado, accion) => acumulado + (accion.volumen || 0), 0);
  return { operacionesTotales, volumenTotal, volumenPoblado: volumenTotal > 0 };
}

export interface ConcentracionItem {
  simbolo: string;
  descripcion: string;
  cantidadOperaciones: number;
  porcentajeOperaciones: number;
  volumen: number | null;
  porcentajeVolumen: number | null;
}

/** Top N papeles por cantidad de operaciones, con su % de participación sobre el total del panel (en operaciones y, si hay dato, en volumen). */
export function calcularConcentracionActividad(acciones: AccionCompleta[], cantidad = 3): ConcentracionItem[] {
  const { operacionesTotales, volumenTotal } = calcularLiquidezTotal(acciones);
  return [...acciones]
    .sort((a, b) => (b.cantidadOperaciones || 0) - (a.cantidadOperaciones || 0))
    .slice(0, cantidad)
    .map((accion) => ({
      simbolo: accion.simbolo,
      descripcion: accion.descripcion,
      cantidadOperaciones: accion.cantidadOperaciones || 0,
      porcentajeOperaciones: operacionesTotales > 0 ? ((accion.cantidadOperaciones || 0) / operacionesTotales) * 100 : 0,
      volumen: accion.volumen || null,
      porcentajeVolumen: volumenTotal > 0 ? ((accion.volumen || 0) / volumenTotal) * 100 : null,
    }));
}

export interface ProxyPanelLider {
  /** Variación ponderada por cantidad de operaciones — no hay capitalización bursátil en los datos de IOL, así que esto es un proxy, no el índice S&P Merval real. */
  variacionPonderada: number | null;
  cantidad: number;
}

/**
 * Proxy del Panel Líder cuando no hay un valor de índice propio: promedio de variaciones ponderado por
 * actividad (a falta de capitalización bursátil, mejor proxy que un promedio simple). Genérico sobre `T`:
 * el resumen cruzado del día lo reusa también sobre `FilaCotizacion[]` (CEDEARs), que trae el mismo
 * `cantidadOperaciones` opcional pero no el resto de los campos de `AccionCompleta`.
 */
export function calcularProxyPanelLider<T extends { variacionPorcentual: number | null; cantidadOperaciones?: number | null }>(
  acciones: T[],
): ProxyPanelLider {
  const conVariacion = acciones.filter((accion): accion is T & { variacionPorcentual: number } => accion.variacionPorcentual != null);
  if (conVariacion.length === 0) return { variacionPonderada: null, cantidad: 0 };
  const pesoTotal = conVariacion.reduce((acumulado, accion) => acumulado + (accion.cantidadOperaciones || 1), 0);
  const ponderada =
    conVariacion.reduce((acumulado, accion) => acumulado + accion.variacionPorcentual * (accion.cantidadOperaciones || 1), 0) / pesoTotal;
  return { variacionPonderada: ponderada, cantidad: conVariacion.length };
}

/** Convierte un valor en pesos a su equivalente en USD CCL (`valorArs / cclVenta`) — mismo criterio que ya usa `getIndicesAmericanos` para expresar el Merval en dólares. `null` si falta cualquiera de los dos datos. */
export function aUsdCcl(valorArs: number | null | undefined, cclVenta: number | null | undefined): number | null {
  if (valorArs == null || !cclVenta) return null;
  return valorArs / cclVenta;
}

export type ColumnaOrdenAccion = "simbolo" | "ultimo" | "variacion" | "gap" | "posicionRango" | "spreadPorcentaje" | "volumen" | "operaciones";

export interface ConfigOrdenAccion {
  columna: ColumnaOrdenAccion;
  direccion: "asc" | "desc";
}

function valorOrdenable(accion: AccionCompleta, columna: ColumnaOrdenAccion): number | string | null {
  switch (columna) {
    case "simbolo":
      return accion.simbolo;
    case "ultimo":
      return accion.ultimoPrecio;
    case "variacion":
      return accion.variacionPorcentual;
    case "gap":
      return calcularGapApertura(accion.apertura, accion.ultimoCierre);
    case "posicionRango":
      return calcularPosicionEnRango(accion.ultimoPrecio, accion.minimo, accion.maximo);
    case "spreadPorcentaje":
      return calcularSpread(accion.puntas)?.porcentaje ?? null;
    case "volumen":
      return accion.volumen;
    case "operaciones":
      return accion.cantidadOperaciones;
  }
}

/** Ordena una lista de acciones por cualquier columna de la tabla (incluidas las derivadas, como gap o posición en rango) — los valores sin dato quedan siempre al final, sin importar la dirección. */
export function ordenarAcciones(acciones: AccionCompleta[], config: ConfigOrdenAccion): AccionCompleta[] {
  const factor = config.direccion === "asc" ? 1 : -1;
  return [...acciones].sort((a, b) => {
    const valorA = valorOrdenable(a, config.columna);
    const valorB = valorOrdenable(b, config.columna);
    if (valorA == null && valorB == null) return 0;
    if (valorA == null) return 1;
    if (valorB == null) return -1;
    if (typeof valorA === "string" || typeof valorB === "string") return factor * String(valorA).localeCompare(String(valorB), "es-AR");
    return factor * (valorA - valorB);
  });
}

/** CSV (separado por comas, con header) de la lista de acciones dada — pensado para exportar exactamente lo que el usuario está viendo (ya filtrado/ordenado) en la tabla. */
export function generarCsvAcciones(acciones: AccionCompleta[]): string {
  const encabezados = [
    "Simbolo",
    "Descripcion",
    "Ultimo",
    "Variacion%",
    "Apertura",
    "Maximo",
    "Minimo",
    "CierreAnterior",
    "Compra",
    "Venta",
    "Volumen",
    "Operaciones",
    "Moneda",
  ];
  const filas = acciones.map((accion) =>
    [
      accion.simbolo,
      `"${accion.descripcion.replace(/"/g, '""')}"`,
      accion.ultimoPrecio,
      accion.variacionPorcentual ?? "",
      accion.apertura,
      accion.maximo,
      accion.minimo,
      accion.ultimoCierre,
      accion.puntas?.precioCompra ?? "",
      accion.puntas?.precioVenta ?? "",
      accion.volumen,
      accion.cantidadOperaciones,
      accion.moneda,
    ].join(","),
  );
  return [encabezados.join(","), ...filas].join("\n");
}

// ---------------------------------------------------------------------------
// Capa B — con histórico OHLCV (bajo demanda, ver `getHistoricoOhlcv`)
// ---------------------------------------------------------------------------

export interface PuntoOhlcv {
  fecha: string;
  apertura: number;
  maximo: number;
  minimo: number;
  cierre: number;
  volumen: number | null;
}

/** RSI (14) por el método de Wilder. `null` si no hay suficientes ruedas (`periodo + 1`). */
export function calcularRsi(cierres: number[], periodo = 14): number | null {
  if (cierres.length < periodo + 1) return null;

  let gananciaProm = 0;
  let perdidaProm = 0;
  for (let i = 1; i <= periodo; i++) {
    const delta = cierres[i] - cierres[i - 1];
    if (delta >= 0) gananciaProm += delta;
    else perdidaProm += -delta;
  }
  gananciaProm /= periodo;
  perdidaProm /= periodo;

  for (let i = periodo + 1; i < cierres.length; i++) {
    const delta = cierres[i] - cierres[i - 1];
    const ganancia = delta > 0 ? delta : 0;
    const perdida = delta < 0 ? -delta : 0;
    gananciaProm = (gananciaProm * (periodo - 1) + ganancia) / periodo;
    perdidaProm = (perdidaProm * (periodo - 1) + perdida) / periodo;
  }

  if (perdidaProm === 0) return 100;
  const rs = gananciaProm / perdidaProm;
  return 100 - 100 / (1 + rs);
}

/** Media móvil exponencial sobre el cierre, semilla con el promedio simple de los primeros `periodo` valores. `null` si no hay suficientes puntos. */
export function calcularEma(cierres: number[], periodo: number): number | null {
  if (cierres.length < periodo) return null;
  const k = 2 / (periodo + 1);
  let ema = cierres.slice(0, periodo).reduce((acumulado, valor) => acumulado + valor, 0) / periodo;
  for (let i = periodo; i < cierres.length; i++) {
    ema = cierres[i] * k + ema * (1 - k);
  }
  return ema;
}

/** Media móvil simple sobre los últimos `periodo` cierres. `null` si no hay suficientes puntos. */
export function calcularSma(cierres: number[], periodo: number): number | null {
  if (cierres.length < periodo) return null;
  const ventana = cierres.slice(-periodo);
  return ventana.reduce((acumulado, valor) => acumulado + valor, 0) / periodo;
}

/**
 * Igual que `calcularEma`, pero devuelve el valor en cada rueda (no solo el
 * último) — para dibujar la EMA como overlay en un gráfico. `null` en los
 * índices anteriores a la semilla (todavía no hay suficientes cierres).
 */
export function calcularSerieEma(cierres: number[], periodo: number): (number | null)[] {
  const serie = new Array<number | null>(cierres.length).fill(null);
  if (cierres.length < periodo) return serie;
  const k = 2 / (periodo + 1);
  let ema = cierres.slice(0, periodo).reduce((acumulado, valor) => acumulado + valor, 0) / periodo;
  serie[periodo - 1] = ema;
  for (let i = periodo; i < cierres.length; i++) {
    ema = cierres[i] * k + ema * (1 - k);
    serie[i] = ema;
  }
  return serie;
}

/** Volumen relativo: volumen de hoy sobre el promedio de los últimos `volumenesPrevios` (ya recortados a la ventana deseada, ej. 20 ruedas). `null` si falta el dato de hoy o no hay ventana previa con volumen. */
export function calcularRvol(volumenHoy: number | null | undefined, volumenesPrevios: number[]): number | null {
  const validos = volumenesPrevios.filter((volumen): volumen is number => volumen != null && volumen > 0);
  if (!volumenHoy || validos.length === 0) return null;
  const promedio = validos.reduce((acumulado, valor) => acumulado + valor, 0) / validos.length;
  return promedio > 0 ? volumenHoy / promedio : null;
}

/** ATR (14) de Wilder, expresado como % del último cierre (para comparar volatilidad entre papeles de precios muy distintos). `null` si no hay suficientes ruedas. */
export function calcularAtrPorcentual(puntos: PuntoOhlcv[], periodo = 14): number | null {
  if (puntos.length < periodo + 1) return null;

  const rangosVerdaderos: number[] = [];
  for (let i = 1; i < puntos.length; i++) {
    const actual = puntos[i];
    const anterior = puntos[i - 1];
    rangosVerdaderos.push(
      Math.max(actual.maximo - actual.minimo, Math.abs(actual.maximo - anterior.cierre), Math.abs(actual.minimo - anterior.cierre)),
    );
  }
  if (rangosVerdaderos.length < periodo) return null;

  let atr = rangosVerdaderos.slice(0, periodo).reduce((acumulado, valor) => acumulado + valor, 0) / periodo;
  for (let i = periodo; i < rangosVerdaderos.length; i++) {
    atr = (atr * (periodo - 1) + rangosVerdaderos[i]) / periodo;
  }

  const ultimoCierre = puntos[puntos.length - 1].cierre;
  return ultimoCierre > 0 ? (atr / ultimoCierre) * 100 : null;
}

/** Caída (%, negativa o 0) del último cierre respecto al máximo de los últimos 252 cierres (~52 semanas hábiles). `null` sin datos. */
export function calcularDrawdown52Semanas(cierres: number[]): number | null {
  if (cierres.length === 0) return null;
  const ventana = cierres.slice(-252);
  const maximo = Math.max(...ventana);
  const ultimo = cierres[cierres.length - 1];
  return maximo > 0 ? ((ultimo - maximo) / maximo) * 100 : null;
}

export interface ConfluenciaTecnica {
  /** Suma simple de señales (-3 a +3): positivo = confluencia alcista, negativo = bajista. No es una recomendación de inversión, solo un resumen de las señales de abajo. */
  score: number;
  detalle: string[];
}

/** Score de confluencia técnica simple (tendencia vs. EMAs + momentum RSI + contexto de volumen), con el detalle de cada señal para mostrar en un tooltip. */
export function calcularConfluenciaTecnica({
  ultimoPrecio,
  ema20,
  ema50,
  rsi,
  rvol,
}: {
  ultimoPrecio: number | null;
  ema20: number | null;
  ema50: number | null;
  rsi: number | null;
  rvol: number | null;
}): ConfluenciaTecnica {
  let score = 0;
  const detalle: string[] = [];

  if (ultimoPrecio != null && ema20 != null) {
    if (ultimoPrecio > ema20) {
      score += 1;
      detalle.push("Precio por encima de la EMA 20: tendencia de corto plazo alcista.");
    } else {
      score -= 1;
      detalle.push("Precio por debajo de la EMA 20: tendencia de corto plazo bajista.");
    }
  }

  if (ultimoPrecio != null && ema50 != null) {
    if (ultimoPrecio > ema50) {
      score += 1;
      detalle.push("Precio por encima de la EMA 50: tendencia de mediano plazo alcista.");
    } else {
      score -= 1;
      detalle.push("Precio por debajo de la EMA 50: tendencia de mediano plazo bajista.");
    }
  }

  if (rsi != null) {
    if (rsi > 70) {
      score -= 1;
      detalle.push(`RSI en ${rsi.toFixed(0)}: zona de sobrecompra.`);
    } else if (rsi < 30) {
      score += 1;
      detalle.push(`RSI en ${rsi.toFixed(0)}: zona de sobreventa, posible rebote técnico.`);
    }
  }

  if (rvol != null && rvol >= 1.5) {
    detalle.push(`Volumen relativo de ${rvol.toFixed(1)}×: mucha más actividad que el promedio reciente.`);
  }

  return { score, detalle };
}

export interface IndicadoresTecnicos {
  rsi14: number | null;
  ema20: number | null;
  ema50: number | null;
  ema200: number | null;
  distanciaEma20: number | null;
  distanciaEma50: number | null;
  distanciaEma200: number | null;
  rvol20: number | null;
  atr14Porcentual: number | null;
  drawdown52Semanas: number | null;
  confluencia: ConfluenciaTecnica;
}

/** Arma el paquete completo de indicadores técnicos (Capa B) a partir de una serie OHLCV y el volumen de hoy — lo que consume `DrawerAccion` para la pestaña técnica de un papel puntual. */
export function calcularIndicadoresTecnicos(puntos: PuntoOhlcv[], volumenHoy: number | null): IndicadoresTecnicos {
  const cierres = puntos.map((punto) => punto.cierre);
  const ultimoPrecio = cierres.length > 0 ? cierres[cierres.length - 1] : null;

  const rsi14 = calcularRsi(cierres, 14);
  const ema20 = calcularEma(cierres, 20);
  const ema50 = calcularEma(cierres, 50);
  const ema200 = calcularEma(cierres, 200);
  const distancia = (ema: number | null) => (ultimoPrecio != null && ema ? ((ultimoPrecio - ema) / ema) * 100 : null);

  const volumenesPrevios = puntos
    .slice(0, -1)
    .map((punto) => punto.volumen)
    .filter((volumen): volumen is number => volumen != null)
    .slice(-20);
  const rvol20 = calcularRvol(volumenHoy, volumenesPrevios);
  const atr14Porcentual = calcularAtrPorcentual(puntos, 14);
  const drawdown52Semanas = calcularDrawdown52Semanas(cierres);
  const confluencia = calcularConfluenciaTecnica({ ultimoPrecio, ema20, ema50, rsi: rsi14, rvol: rvol20 });

  return {
    rsi14,
    ema20,
    ema50,
    ema200,
    distanciaEma20: distancia(ema20),
    distanciaEma50: distancia(ema50),
    distanciaEma200: distancia(ema200),
    rvol20,
    atr14Porcentual,
    drawdown52Semanas,
    confluencia,
  };
}
