/**
 * Tamaño de página que comparten `ReporteCierreDocument` y
 * `ReportePrivadoDocument` desde que dejaron de ser A4: una historia de
 * Instagram (1080x1920, vertical 9:16) — ya no son documentos "para
 * imprimir", son una sola imagen pensada para pantalla de celular (ver
 * `reportePng.ts`/`reportePngPrivado.ts`, que la rasterizan 1 a 1 a ese
 * mismo tamaño en píxeles).
 */
export const ANCHO_HISTORIA = 1080;
export const ALTO_HISTORIA = 1920;
export const TAMANIO_HISTORIA: [number, number] = [ANCHO_HISTORIA, ALTO_HISTORIA];

/**
 * Ancho y alto de una hoja A4 en puntos (72dpi) — el tamaño para el que se
 * afinó a mano cada valor de las hojas de estilos de los dos reportes antes
 * de este cambio. En vez de reafinar cada número a mano de nuevo, se escala
 * toda la hoja por estas proporciones — **dos**, no una: A4 es casi cuadrada
 * (0.71:1) y la historia es bien angosta y alta (0.56:1), con mucha más
 * área total (~4x). Escalar todo por un solo factor (el del ancho) deja un
 * tercio de la imagen en negro abajo; aplicar el factor del ancho a lo
 * horizontal (para que las columnas seguían entrando) y el factor —mayor—
 * del alto a lo vertical (separación entre secciones, alto de filas y
 * tarjetas) es lo que efectivamente usa esa área de más, sin tocar manual
 * cada número.
 */
const ANCHO_A4 = 595.28;
const ALTO_A4 = 841.89;
export const ESCALA_ANCHO = ANCHO_HISTORIA / ANCHO_A4;
export const ESCALA_ALTO = ALTO_HISTORIA / ALTO_A4;

/** Nombres de propiedad que representan una distancia vertical — llevan `ESCALA_ALTO`. */
const PROPIEDADES_ALTO = new Set([
  "paddingTop",
  "paddingBottom",
  "paddingVertical",
  "marginTop",
  "marginBottom",
  "marginVertical",
  "top",
  "bottom",
]);

/**
 * Nombres de propiedad que representan una distancia horizontal, o un
 * tamaño que acompaña al ancho de columna (fuente, radio de borde, ancho de
 * trazo) — llevan `ESCALA_ANCHO`. Deliberadamente no incluye `lineHeight`
 * (es un multiplicador de `fontSize`, no una distancia — ver cómo lo
 * resuelve `@react-pdf/stylesheet`) ni props no espaciales (color, flex,
 * textAlign, etc.), y un valor en porcentaje (string, ej. `"34%"`) no se
 * toca porque solo se multiplican números.
 */
const PROPIEDADES_ANCHO = new Set([
  "fontSize",
  "letterSpacing",
  "padding",
  "paddingLeft",
  "paddingRight",
  "paddingHorizontal",
  "margin",
  "marginLeft",
  "marginRight",
  "marginHorizontal",
  "borderWidth",
  "borderTopWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "borderRightWidth",
  "borderRadius",
  "gap",
  "rowGap",
  "columnGap",
  "width",
  "height",
  "minWidth",
  "minHeight",
  "maxWidth",
  "maxHeight",
  "left",
  "right",
]);

function factorDe(prop: string): number | null {
  if (PROPIEDADES_ALTO.has(prop)) return ESCALA_ALTO;
  if (PROPIEDADES_ANCHO.has(prop)) return ESCALA_ANCHO;
  return null;
}

/** Escala un solo valor numérico suelto (fuera de una hoja de estilos); `factor` por defecto es el del ancho — pasar `ESCALA_ALTO` explícito para una distancia vertical (ej. un `marginTop` inline, o el alto de un gráfico). */
export function escalarValor(valor: number, factor: number = ESCALA_ANCHO): number {
  return valor * factor;
}

/**
 * Escala una hoja de estilos ya pasada por `StyleSheet.create` (no el
 * objeto literal crudo: así conserva el tipo exacto que esa llamada validó,
 * con los literales de cada propiedad — ej. `position: "absolute"` — en vez
 * de un `string` genérico), propiedad por propiedad: `ESCALA_ALTO` para las
 * de `PROPIEDADES_ALTO`, `ESCALA_ANCHO` para las de `PROPIEDADES_ANCHO`, sin
 * tocar el resto. Devuelve el mismo tipo `T`.
 */
export function escalarEstilos<T extends object>(hoja: T): T {
  const resultado = {} as Record<string, unknown>;
  for (const [clave, estilo] of Object.entries(hoja as Record<string, Record<string, unknown>>)) {
    const nuevo: Record<string, unknown> = {};
    for (const [prop, valor] of Object.entries(estilo)) {
      const factor = typeof valor === "number" ? factorDe(prop) : null;
      nuevo[prop] = factor !== null ? (valor as number) * factor : valor;
    }
    resultado[clave] = nuevo;
  }
  return resultado as T;
}
