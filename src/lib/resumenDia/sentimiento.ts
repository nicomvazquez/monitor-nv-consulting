import { formatPercent } from "@/lib/format";

export type TonoDia = "alcista" | "bajista" | "mixto";

export interface SentimientoDia {
  etiqueta: string;
  tono: TonoDia;
  detalle: string[];
}

interface SenalesDia {
  proxyMerval: number | null;
  proxyCedears: number | null;
  variacionBtc: number | null;
  /** Negativo = riesgo país bajando en el día — favorable para activos argentinos. */
  deltaRiesgoPais: number | null;
}

/**
 * Síntesis puramente mecánica de 4 señales ya calculadas en otro lado (sin IA, sin pronóstico):
 * cada una que tenga dato y no esté exactamente en 0 (un valor plano no tiene dirección que leer)
 * suma +1 (favorable) o -1 (desfavorable). "Alcista"/"bajista" exigen mayoría clara (60%+ de las
 * señales disponibles en un sentido); el resto queda "mixto". Si ninguna señal aporta dirección,
 * devuelve `null` — nunca inventa una lectura sin insumos reales.
 */
export function calcularSentimientoDia(senales: SenalesDia): SentimientoDia | null {
  const puntos: { signo: 1 | -1; texto: string }[] = [];

  if (senales.proxyMerval !== null && senales.proxyMerval !== 0) {
    const sube = senales.proxyMerval > 0;
    puntos.push({ signo: sube ? 1 : -1, texto: `Panel Líder ${sube ? "en alza" : "en baja"} (${formatPercent(senales.proxyMerval)})` });
  }
  if (senales.proxyCedears !== null && senales.proxyCedears !== 0) {
    const sube = senales.proxyCedears > 0;
    puntos.push({ signo: sube ? 1 : -1, texto: `CEDEARs ${sube ? "en alza" : "en baja"} (${formatPercent(senales.proxyCedears)})` });
  }
  if (senales.variacionBtc !== null && senales.variacionBtc !== 0) {
    const sube = senales.variacionBtc > 0;
    puntos.push({ signo: sube ? 1 : -1, texto: `BTC ${sube ? "en alza" : "en baja"} (${formatPercent(senales.variacionBtc)})` });
  }
  if (senales.deltaRiesgoPais !== null && senales.deltaRiesgoPais !== 0) {
    const baja = senales.deltaRiesgoPais < 0;
    puntos.push({ signo: baja ? 1 : -1, texto: `Riesgo país ${baja ? "bajando" : "subiendo"} (${formatPercent(senales.deltaRiesgoPais)})` });
  }

  if (puntos.length === 0) return null;

  const favorables = puntos.filter((p) => p.signo === 1).length;
  const ratio = favorables / puntos.length;
  const tono: TonoDia = ratio >= 0.6 ? "alcista" : ratio <= 0.4 ? "bajista" : "mixto";
  const etiqueta =
    tono === "alcista" ? "Día mayormente alcista" : tono === "bajista" ? "Día mayormente bajista" : "Día mixto, sin una dirección clara";

  return { etiqueta, tono, detalle: puntos.map((p) => p.texto) };
}
