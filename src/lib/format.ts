const numberFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const percentFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "always",
});

export function formatPrice(value: number): string {
  return numberFormatter.format(value);
}

export function formatPercent(value: number): string {
  return `${percentFormatter.format(value)}%`;
}

/** Para valores porcentuales sin signo forzado (ej. tasas), a diferencia de `formatPercent`. */
export function formatTasa(value: number): string {
  return `${numberFormatter.format(value)}%`;
}

const volumenAbreviadoFormatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });

/**
 * Volumen abreviado (ej. "48,3M"): el número crudo tiene demasiados dígitos para una columna angosta.
 * A partir de 10^12 se escribe "billones" en vez de agregar una letra ("T"): en es-AR "billón" ya es 10^12
 * (escala larga), así que una letra inventada ahí sería ambigua — "B" en esta función sigue significando
 * 10^9 (como en el resto del repo), nunca 10^12.
 */
const fechaFormatter = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

/**
 * Para fechas que son solo un calendario (ej. `fechaCierre`, anclada a
 * medianoche UTC — ver `getFechaUltimoCierre`), nunca un instante real: por
 * eso fuerza `timeZone: "UTC"`, para no correrse un día según la hora local
 * de quien mire la pantalla (a la madrugada en Argentina, formatear en hora
 * local restaría un día a una fecha ya pensada como "el 24", no "23 a las 21hs").
 */
export function formatFecha(fecha: Date): string {
  return fechaFormatter.format(fecha);
}

export function formatVolumen(value: number): string {
  if (value >= 1_000_000_000_000) return `${volumenAbreviadoFormatter.format(value / 1_000_000_000_000)} billones`;
  if (value >= 1_000_000_000) return `${volumenAbreviadoFormatter.format(value / 1_000_000_000)}B`;
  if (value >= 1_000_000) return `${volumenAbreviadoFormatter.format(value / 1_000_000)}M`;
  if (value >= 1_000) return `${volumenAbreviadoFormatter.format(value / 1_000)}K`;
  return volumenAbreviadoFormatter.format(value);
}
