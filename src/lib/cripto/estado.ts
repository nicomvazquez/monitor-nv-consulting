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
export function tieneValor<T>(dato: EstadoDato<T>): dato is Extract<EstadoDato<T>, { valor: T }> {
  return dato.valor !== null;
}
