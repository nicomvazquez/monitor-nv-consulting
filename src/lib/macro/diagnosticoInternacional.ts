import { formatPrice, formatTasa } from "@/lib/format";

/** Mismo criterio que `diagnostico.ts`: frases armadas con plantillas sobre números ya calculados, nunca texto inventado. */

export function diagnosticoResumenGlobal(vix: number | null, sp500DeltaPct: number | null, ust10yDeltaPuntos: number | null): string[] {
  const frases: string[] = [];
  if (vix !== null) {
    frases.push(
      vix < 20
        ? `El VIX está en ${formatPrice(vix)}, en zona de calma (por debajo de 20).`
        : vix < 30
          ? `El VIX está en ${formatPrice(vix)}, en una zona de cautela (entre 20 y 30).`
          : `El VIX está en ${formatPrice(vix)}, en zona de estrés financiero (por encima de 30).`,
    );
  }
  if (sp500DeltaPct !== null) {
    frases.push(`El S&P 500 ${sp500DeltaPct >= 0 ? "subió" : "cayó"} ${formatTasa(Math.abs(sp500DeltaPct))} en el período seleccionado.`);
  }
  if (ust10yDeltaPuntos !== null) {
    frases.push(
      `El rendimiento del Tesoro a 10 años ${ust10yDeltaPuntos >= 0 ? "subió" : "bajó"} ${formatTasa(Math.abs(ust10yDeltaPuntos))} puntos porcentuales en el período.`,
    );
  }
  return frases;
}

export function diagnosticoTasasCurva(fedFunds: number | null, spread2s10s: number | null, hySpread: number | null): string[] {
  const frases: string[] = [];
  if (fedFunds !== null) {
    frases.push(`La tasa de la Fed está en ${formatTasa(fedFunds)}.`);
  }
  if (spread2s10s !== null) {
    frases.push(
      spread2s10s < 0
        ? `La curva 10 años-2 años está invertida (${formatTasa(spread2s10s)} puntos) — señal históricamente asociada a una recesión futura en EE.UU.`
        : `La curva 10 años-2 años es positiva (+${formatTasa(spread2s10s)} puntos), sin señal de inversión.`,
    );
  }
  if (hySpread !== null) {
    frases.push(
      hySpread < 4
        ? `El spread de crédito high yield está en ${formatTasa(hySpread)} puntos, un nivel bajo — el mercado no está pidiendo mucha prima por riesgo de default.`
        : `El spread de crédito high yield está en ${formatTasa(hySpread)} puntos, un nivel elevado — señal de más cautela sobre el riesgo de default corporativo.`,
    );
  }
  return frases;
}

export function diagnosticoPreciosEmpleoGlobal(
  cpi: number | null,
  pce: number | null,
  desempleo: number | null,
  payemsDelta: number | null,
  umcsent: number | null,
): string[] {
  const frases: string[] = [];
  if (cpi !== null) {
    frases.push(`La inflación interanual (CPI) de EE.UU. se ubica en ${formatTasa(cpi)}.`);
  }
  if (pce !== null && cpi !== null) {
    const diferencia = cpi - pce;
    if (Math.abs(diferencia) >= 0.1) {
      frases.push(
        `El PCE (la medida que mira la Fed) está en ${formatTasa(pce)}, ${diferencia > 0 ? "por debajo" : "por encima"} del CPI.`,
      );
    }
  }
  if (desempleo !== null) {
    frases.push(`El desempleo en EE.UU. es del ${formatTasa(desempleo)}.`);
  }
  if (payemsDelta !== null) {
    frases.push(
      `La nómina no agrícola ${payemsDelta >= 0 ? "sumó" : "perdió"} ${formatPrice(Math.abs(payemsDelta))} mil empleos en el último mes informado.`,
    );
  }
  if (umcsent !== null) {
    frases.push(`La confianza del consumidor (Universidad de Michigan) está en ${formatPrice(umcsent)} puntos.`);
  }
  return frases;
}

export function diagnosticoActividadConsumo(
  pbi: number | null,
  joblessClaims: number | null,
  housingDeltaPct: number | null,
  retailDeltaPct: number | null,
): string[] {
  const frases: string[] = [];
  if (pbi !== null) {
    frases.push(
      pbi >= 0
        ? `El PBI de EE.UU. creció ${formatTasa(pbi)} trimestral anualizado.`
        : `El PBI de EE.UU. cayó ${formatTasa(Math.abs(pbi))} trimestral anualizado.`,
    );
  }
  if (joblessClaims !== null) {
    const claimsMil = joblessClaims / 1000;
    frases.push(
      claimsMil < 300
        ? `Las solicitudes iniciales de desempleo están en ${formatPrice(claimsMil)} mil por semana, un nivel bajo consistente con un mercado laboral sólido.`
        : `Las solicitudes iniciales de desempleo están en ${formatPrice(claimsMil)} mil por semana, un nivel elevado — señal de enfriamiento del mercado laboral.`,
    );
  }
  if (housingDeltaPct !== null) {
    frases.push(
      `Los permisos de construcción (housing starts) ${housingDeltaPct >= 0 ? "subieron" : "bajaron"} ${formatTasa(Math.abs(housingDeltaPct))} en el período seleccionado.`,
    );
  }
  if (retailDeltaPct !== null) {
    frases.push(
      `Las ventas minoristas ${retailDeltaPct >= 0 ? "subieron" : "bajaron"} ${formatTasa(Math.abs(retailDeltaPct))} en el período seleccionado.`,
    );
  }
  return frases;
}

export function diagnosticoMercadosCommodities(sojaDeltaPct: number | null, petroleoDeltaPct: number | null, dxyDeltaPct: number | null): string[] {
  const frases: string[] = [];
  if (sojaDeltaPct !== null) {
    frases.push(
      `La soja ${sojaDeltaPct >= 0 ? "subió" : "cayó"} ${formatTasa(Math.abs(sojaDeltaPct))} en el período — ${sojaDeltaPct >= 0 ? "una buena noticia" : "una mala noticia"} para la balanza comercial argentina, a igual volumen exportado.`,
    );
  }
  if (petroleoDeltaPct !== null) {
    frases.push(`El petróleo WTI ${petroleoDeltaPct >= 0 ? "subió" : "cayó"} ${formatTasa(Math.abs(petroleoDeltaPct))} en el período.`);
  }
  if (dxyDeltaPct !== null) {
    frases.push(
      `El dólar ${dxyDeltaPct >= 0 ? "se fortaleció" : "se debilitó"} ${formatTasa(Math.abs(dxyDeltaPct))} frente a las principales monedas en el período.`,
    );
  }
  return frases;
}
