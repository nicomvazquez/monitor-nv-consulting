export type RangoTiempo = "6m" | "1a" | "2a" | "max";

export const OPCIONES_RANGO: { valor: RangoTiempo; etiqueta: string }[] = [
  { valor: "6m", etiqueta: "6M" },
  { valor: "1a", etiqueta: "1A" },
  { valor: "2a", etiqueta: "2A" },
  { valor: "max", etiqueta: "Máx" },
];

const DIAS_POR_RANGO: Record<Exclude<RangoTiempo, "max">, number> = {
  "6m": 183,
  "1a": 365,
  "2a": 730,
};

/**
 * Recorte client-side sobre lo que ya se trajo del servidor (que siempre
 * pide como mínimo lo necesario para "Máx") — un solo selector sirve para
 * series diarias (TC, reservas) y mensuales (inflación, EMAE) por igual,
 * comparando fechas en vez de cantidad fija de puntos.
 */
export function recortarPorRango<T extends { fecha: string }>(puntos: T[], rango: RangoTiempo): T[] {
  if (rango === "max" || puntos.length === 0) return puntos;

  const dias = DIAS_POR_RANGO[rango];
  const ultimaFecha = new Date(`${puntos[puntos.length - 1].fecha}T00:00:00`);
  const limite = new Date(ultimaFecha);
  limite.setDate(limite.getDate() - dias);

  return puntos.filter((punto) => new Date(`${punto.fecha}T00:00:00`) >= limite);
}
