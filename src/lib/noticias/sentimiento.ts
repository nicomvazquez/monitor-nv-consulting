/**
 * Lectura léxica estimada del tono de un titular (no es NLP real, es un diccionario acotado de
 * palabras frecuentes en coberturas financieras en español) — pensada como una lectura rápida,
 * no como una señal de inversión. Si el titular no matchea ninguna palabra, o matchea de los dos
 * lados a la vez (señal mixta), se clasifica "neutro": se prefiere no forzar una lectura antes
 * que adivinar.
 */
export type Sentimiento = "positivo" | "neutro" | "cauteloso";

const PALABRAS_POSITIVAS =
  /\b(sube(n)?|subi[oó]|rebote|rebota(n)?|repunta(n)?|recupera(n)?|recuperaci[oó]n|gana(n)?|ganancias|r[eé]cord|impulsa(n)?|mejora(n)?|crece(n)?|creci[oó]|avanza(n)?|dispara(n)?|alza|optimismo|acuerdo|super[aá]vit)\b/i;

const PALABRAS_CAUTELA =
  /\b(cae(n)?|cay[oó]|derrumbe|desplom[ae](n)?|hunde(n)?|baja(n)?|pierde(n)?|p[eé]rdidas|crisis|alerta|preocupa(n)?|riesgo|tensi[oó]n|colapso|d[eé]ficit|devaluaci[oó]n|recesi[oó]n|incertidumbre|cautela)\b/i;

export function clasificarSentimiento(titulo: string): Sentimiento {
  const positivo = PALABRAS_POSITIVAS.test(titulo);
  const cauteloso = PALABRAS_CAUTELA.test(titulo);
  if (positivo && !cauteloso) return "positivo";
  if (cauteloso && !positivo) return "cauteloso";
  return "neutro";
}

export interface DistribucionSentimiento {
  positivo: number;
  neutro: number;
  cauteloso: number;
  total: number;
}

/** Distribución de tonos sobre un conjunto de titulares (un titular por hecho, no por fuente, para no inflar un tono por pura repetición de medios). */
export function calcularDistribucionSentimiento(titulos: string[]): DistribucionSentimiento {
  const distribucion: DistribucionSentimiento = { positivo: 0, neutro: 0, cauteloso: 0, total: titulos.length };
  for (const titulo of titulos) distribucion[clasificarSentimiento(titulo)]++;
  return distribucion;
}
