import { formatPrice, formatTasa } from "@/lib/format";

/**
 * Frases armadas con plantillas sobre números reales ya calculados (deltas,
 * último valor) — nunca texto inventado ni opinión: cada función solo
 * interpola valores que ya vienen de la grilla de indicadores o de un
 * histórico. Si falta un dato, esa oración se omite en vez de inventarla.
 */

function signo(valor: number): string {
  return valor >= 0 ? "+" : "";
}

export function diagnosticoPrecios(
  ipcMensual: number | null,
  ipcInteranual: number | null,
  ipcNucleo: number | null,
  ippInteranual: number | null = null,
): string[] {
  const frases: string[] = [];
  if (ipcMensual !== null && ipcInteranual !== null) {
    frases.push(
      `El IPC subió ${formatTasa(ipcMensual)} en el último mes y acumula ${formatTasa(ipcInteranual)} contra igual mes del año pasado.`,
    );
  }
  if (ipcNucleo !== null && ipcMensual !== null) {
    const diferencia = ipcNucleo - ipcMensual;
    if (Math.abs(diferencia) >= 0.1) {
      frases.push(
        diferencia > 0
          ? `El núcleo (${formatTasa(ipcNucleo)}) subió más que el IPC general — la inflación "de fondo" corre más rápido que el promedio.`
          : `El núcleo (${formatTasa(ipcNucleo)}) subió menos que el IPC general — parte de la suba del mes vino de precios regulados o estacionales.`,
      );
    }
  }
  if (ippInteranual !== null && ipcInteranual !== null) {
    const diferencia = ippInteranual - ipcInteranual;
    if (Math.abs(diferencia) >= 1) {
      frases.push(
        diferencia > 0
          ? `Los precios mayoristas (${formatTasa(ippInteranual)} i.a.) corren por encima del IPC minorista — podría haber traslado a precios pendiente.`
          : `Los precios mayoristas (${formatTasa(ippInteranual)} i.a.) corren por debajo del IPC minorista.`,
      );
    }
  }
  return frases;
}

export function diagnosticoCambiario(tcMinorista: number | null, tcMayorista: number | null, brechaBlue: number | null): string[] {
  const frases: string[] = [];
  if (tcMinorista !== null && tcMayorista !== null) {
    const spread = ((tcMinorista - tcMayorista) / tcMayorista) * 100;
    frases.push(
      `El minorista ($${formatPrice(tcMinorista)}) cotiza ${formatTasa(Math.abs(spread))} ${spread >= 0 ? "por encima" : "por debajo"} del mayorista ($${formatPrice(tcMayorista)}).`,
    );
  }
  if (brechaBlue !== null) {
    frases.push(`La brecha entre el dólar blue y el oficial es de ${formatTasa(brechaBlue)}.`);
  }
  return frases;
}

export function diagnosticoActividad(
  emaeInteranual: number | null,
  saldoComercialMM: number | null,
  ipiManufacturero: number | null = null,
  ipiMinero: number | null = null,
): string[] {
  const frases: string[] = [];
  if (emaeInteranual !== null) {
    frases.push(
      emaeInteranual >= 0
        ? `La actividad económica (EMAE) creció ${formatTasa(emaeInteranual)} contra igual mes del año pasado.`
        : `La actividad económica (EMAE) cayó ${formatTasa(Math.abs(emaeInteranual))} contra igual mes del año pasado.`,
    );
  }
  if (saldoComercialMM !== null) {
    frases.push(
      saldoComercialMM >= 0
        ? `El comercio exterior cerró el mes con superávit: US$ ${formatPrice(saldoComercialMM)} M.`
        : `El comercio exterior cerró el mes con déficit: US$ ${formatPrice(Math.abs(saldoComercialMM))} M.`,
    );
  }
  if (ipiManufacturero !== null) {
    frases.push(
      ipiManufacturero >= 0
        ? `La industria manufacturera creció ${formatTasa(ipiManufacturero)} interanual.`
        : `La industria manufacturera cayó ${formatTasa(Math.abs(ipiManufacturero))} interanual.`,
    );
  }
  if (ipiMinero !== null) {
    frases.push(
      ipiMinero >= 0
        ? `La producción minera creció ${formatTasa(ipiMinero)} interanual.`
        : `La producción minera cayó ${formatTasa(Math.abs(ipiMinero))} interanual.`,
    );
  }
  return frases;
}

export function diagnosticoSocial(desocupacion: number | null, salarioInteranual: number | null, ipcInteranual: number | null): string[] {
  const frases: string[] = [];
  if (desocupacion !== null) {
    frases.push(`La desocupación (EPH) es del ${formatTasa(desocupacion)} de la población económicamente activa.`);
  }
  if (salarioInteranual !== null && ipcInteranual !== null) {
    const diferencia = salarioInteranual - ipcInteranual;
    frases.push(
      `El salario nominal subió ${formatTasa(salarioInteranual)} interanual, ${signo(diferencia)}${formatTasa(diferencia)} puntos ${diferencia >= 0 ? "por encima" : "por debajo"} de la inflación del mismo período (salario real ${diferencia >= 0 ? "ganó" : "perdió"} poder de compra).`,
    );
  }
  return frases;
}

export function diagnosticoResumen(riesgoPaisDeltaPct: number | null, ipcInteranual: number | null, tcDeltaPct: number | null): string[] {
  const frases: string[] = [];
  if (riesgoPaisDeltaPct !== null) {
    frases.push(
      `El riesgo país ${riesgoPaisDeltaPct >= 0 ? "subió" : "bajó"} ${formatTasa(Math.abs(riesgoPaisDeltaPct))} en el período seleccionado.`,
    );
  }
  if (ipcInteranual !== null) {
    frases.push(`La inflación interanual se ubica en ${formatTasa(ipcInteranual)}.`);
  }
  if (tcDeltaPct !== null) {
    frases.push(`El tipo de cambio minorista ${tcDeltaPct >= 0 ? "subió" : "bajó"} ${formatTasa(Math.abs(tcDeltaPct))} en el período seleccionado.`);
  }
  return frases;
}
