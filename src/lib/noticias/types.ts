/** Forma serializable de un titular (la fecha viaja como ISO desde el servidor) — compartida por el carrusel de la home/resumen del día y por el feed de `/noticias`. */
export interface NoticiaListado {
  titulo: string;
  medio: string;
  url?: string;
  fecha: string;
  cobertura: number;
}
