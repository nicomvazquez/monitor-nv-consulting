/**
 * Envoltorio obligatorio para cualquier métrica calculada de un bono (TIR,
 * paridad, duration, etc.): nunca se renderiza un número "pelado" sin pasar
 * por acá, así ningún componente puede mostrar un valor fabricado cuando
 * falta el insumo real (cronograma de pagos, precio, cotización).
 *
 * - "ok": calculado con datos frescos y completos.
 * - "stale": calculado, pero con un insumo más viejo de lo ideal (ej. un
 *   precio de cierre de ayer porque el mercado está cerrado).
 * - "partial": calculado, pero con una limitación conocida que lo vuelve una
 *   aproximación (ej. TIR nominal de un bono CER sin reproyectar el ajuste).
 * - "missing": no hay el insumo necesario (ej. Docta no tiene el cronograma
 *   de este ticker todavía) — no es un error, simplemente no está.
 * - "error": se intentó calcular y falló (ej. el bono ya no tiene pagos
 *   futuros a la fecha de liquidación).
 */
export type EstadoDato<T> =
  | { estado: "ok"; valor: T }
  | { estado: "stale"; valor: T; detalle: string }
  | { estado: "partial"; valor: T; detalle: string }
  | { estado: "missing"; valor: null; detalle?: string }
  | { estado: "error"; valor: null; detalle: string };

export function datoOk<T>(valor: T): EstadoDato<T> {
  return { estado: "ok", valor };
}

export function datoFaltante<T>(detalle?: string): EstadoDato<T> {
  return { estado: "missing", valor: null, detalle };
}

export function datoParcial<T>(valor: T, detalle: string): EstadoDato<T> {
  return { estado: "partial", valor, detalle };
}

export function datoError<T>(detalle: string): EstadoDato<T> {
  return { estado: "error", valor: null, detalle };
}

/** `true` para "ok"/"stale"/"partial": estados con un `valor` renderizable (TS los distingue, pero conviene un solo chequeo en los componentes). */
export function tieneValor<T>(dato: EstadoDato<T>): dato is Extract<EstadoDato<T>, { valor: T }> {
  return dato.valor !== null;
}
