import { Document, Font, Page, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { Dolar } from "@/lib/dolarapi/types";
import { formatPrice } from "@/lib/format";
import type { DatosReporte, Resultado } from "@/lib/reportes/datosReporte";
import type { Titular } from "@/lib/reportes/noticias";
import type { FilaCotizacion } from "@/lib/types";
import { ESCALA_ALTO, TAMANIO_HISTORIA, escalarEstilos, escalarValor } from "./tamanioHistoria";

/**
 * Variante privada del reporte de cierre (ver `ReporteCierreDocument.tsx`,
 * sin tocarlo): misma fuente de datos que el reporte público, pero con marca
 * propia ("Arata", solo texto, sin logo), paleta propia tipo terminal
 * financiera institucional, otro orden de secciones y, en vez del resumen
 * redactado por IA del reporte público, los titulares de prensa del día en
 * bruto ("Noticias más relevantes", ver `noticias.ts`) — para uso de
 * trabajo, nunca se publica ni se descarga desde una ruta pública (ver
 * `/panel-privado`).
 */
const BG = "#0B1423";
const CARD = "#192A3C";
const CARD_DESTACADA = "#173047";
const TEXT = "#F2F5F8";
const MUTED = "#AAB8C6";
const BORDER = "#38516B";
const ACCENT = "#67BCE8";
/** Azul de títulos de sección — más claro que `ACCENT`, que queda para bordes/badges/acentos. */
const TITULO = "#8FC8E8";
// Interpolado entre BG y CARD (no viene en la paleta de la consigna): mismo
// criterio que la versión anterior, un tono apenas más claro que el fondo
// para las filas pares de las tablas, sin competir con las tarjetas.
const ZEBRA = "#12202F";

// Por defecto react-pdf parte palabras largas con un guion cuando no entran
// en el ancho disponible (ej. "Nasdaq Com-posite" en la tarjeta de índices,
// bien angosta con 6 por fila) — se ve mejor que ajuste de a palabra entera.
Font.registerHyphenationCallback((word) => [word]);

const POSITIVO = "#4DCE9A";
const POSITIVO_SOFT = "#205747";
const NEGATIVO = "#E87579";
const NEGATIVO_SOFT = "#472A36";

interface Categoria {
  color: string;
  soft: string;
}

/**
 * Un solo color para las 3 tablas de "Movimientos destacados" — paleta
 * uniforme en toda la hoja (antes cada tabla tenía su propio color, amarillo
 * y violeta incluidos, pero rompía la consistencia con el resto, todo en
 * tonos de acento celeste). Se distinguen igual, por el título de cada una.
 */
const CATEGORIA_DESTACADOS: Categoria = { color: ACCENT, soft: CARD_DESTACADA };

// Cada valor espacial de esta hoja (fontSize, padding, border, gap, etc. —
// ver `escalarEstilos`) está pensado en la proporción de una hoja A4, el
// tamaño de página original de este reporte antes de pasar a tamaño
// historia de Instagram (ver `tamanioHistoria.ts`): se escala entera abajo,
// una sola vez, en vez de reafinar cada número a mano de nuevo.
const ESTILOS_A4 = StyleSheet.create({
  page: {
    backgroundColor: BG,
    // `paddingBottom` tiene que ser más alto que la altura real del footer
    // (fijo, se repite abajo de cada página) — si queda corto, el contenido
    // puede llegar a pintarse por detrás/debajo del footer en vez de cortar
    // antes. Con margen de sobra a propósito, no ajustado al pixel. Incluye
    // el mismo margen que `header.top` (ver ahí) para que el contenido
    // arranque justo debajo del header ya corrido hacia abajo.
    paddingTop: 202,
    paddingBottom: 46,
    paddingHorizontal: 22,
    fontSize: 10.5,
    fontFamily: "Helvetica",
    color: TEXT,
  },
  // Header tipo "flyer": identificación institucional centrada y compacta,
  // título grande, después las 2 tarjetas hero (riesgo país + Merval) — mucho
  // más presencia que un header angosto, a propósito, para que lo primero
  // que se vea sea lo más importante. `top` no es 0: este reporte también se
  // comparte como historia de Instagram (ver `tamanioHistoria.ts`), e IG
  // superpone ahí arriba su propia barra con el nombre de usuario, la hora y
  // los puntitos de progreso — sin este margen, el badge institucional queda
  // tapado por esa barra.
  header: {
    position: "absolute",
    top: 50,
    left: 0,
    right: 0,
    backgroundColor: BG,
    borderBottomWidth: 2,
    borderBottomColor: ACCENT,
    paddingHorizontal: 22,
    paddingTop: 11,
    paddingBottom: 9,
  },
  headerCentro: { alignItems: "center" },
  // Badge institucional centrado: "● ARATA S.A. · MERCADOS" en una píldora con
  // borde, separador vertical suelto y "CIERRE DIARIO" como etiqueta
  // secundaria al lado (no otra píldora) — así lo pide la referencia visual.
  headerBadgeFila: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 10,
    borderWidth: 0.75,
    borderColor: ACCENT,
    backgroundColor: CARD_DESTACADA,
    paddingHorizontal: 8,
    paddingVertical: 2.75,
  },
  headerBadgePunto: { width: 3.5, height: 3.5, borderRadius: 1.75, backgroundColor: ACCENT },
  headerBadgeTexto: { fontSize: 8, fontFamily: "Helvetica-Bold", color: ACCENT, textTransform: "uppercase", letterSpacing: 1 },
  headerSeparador: { fontSize: 9, color: BORDER },
  headerEtiquetaSecundaria: { fontSize: 8, fontFamily: "Helvetica-Bold", color: MUTED, textTransform: "uppercase", letterSpacing: 1 },
  headerTituloGrande: { fontSize: 26, fontFamily: "Helvetica-Bold", color: TEXT, textTransform: "uppercase", letterSpacing: 0.6, marginTop: 6 },
  headerFechaCentro: { fontSize: 10, color: MUTED, marginTop: 3 },
  headerSubtitulo: { fontSize: 8.75, color: MUTED, marginTop: 2 },
  headerDerecha: { alignItems: "flex-end" },
  heroFila: { flexDirection: "row", gap: 9, marginTop: 10 },
  heroTarjeta: {
    flex: 1,
    minWidth: 0,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: ACCENT,
    backgroundColor: CARD_DESTACADA,
    paddingVertical: 6,
    paddingHorizontal: 13,
  },
  // Fila interna de cada tarjeta hero: label+valor a la izquierda, línea de
  // tendencia decorativa (solo Merval la usa) pegada al extremo derecho.
  heroTarjetaFila: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroTarjetaLabel: { fontSize: 9.25, color: ACCENT, fontFamily: "Helvetica-Bold", textTransform: "uppercase", letterSpacing: 0.5 },
  heroTarjetaValorFila: { flexDirection: "row", alignItems: "baseline", gap: 7, marginTop: 3 },
  heroTarjetaValor: { fontSize: 21, fontFamily: "Helvetica-Bold", color: TEXT },
  heroTarjetaUnidad: { fontSize: 10, color: MUTED },
  // Línea de contexto ("-4 pb hoy (Compresión)", "Sesgo alcista") debajo del valor — dato real derivado, no decorativo.
  heroTarjetaContexto: { fontSize: 7.75, color: MUTED, marginTop: 3 },
  // Footer igual de "destacado" que el header: cierra el flyer con la misma
  // presencia con la que abre, no una línea finita que pasa desapercibida.
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: CARD,
    paddingHorizontal: 22,
    paddingVertical: 8,
    borderTopWidth: 2,
    borderTopColor: ACCENT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerMarca: { fontSize: 11, fontFamily: "Helvetica-Bold", color: TEXT },
  footerDerechaTexto: { fontSize: 8.5, color: MUTED },
  seccion: { marginTop: 13 },
  tituloFila: { flexDirection: "row", alignItems: "center", gap: 5 },
  tituloBarra: { width: 3.5, height: 10, borderRadius: 2, backgroundColor: ACCENT },
  seccionTitulo: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: TITULO,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  seccionSubtitulo: { fontSize: 8.5, color: MUTED, marginTop: 2, marginLeft: 8.5 },
  tabla: { borderWidth: 0.75, borderColor: BORDER, borderRadius: 7, overflow: "hidden" },
  filaEncabezado: { flexDirection: "row", paddingVertical: 3.25, paddingHorizontal: 11, backgroundColor: CARD },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 3.25,
    paddingHorizontal: 11,
    fontSize: 10,
    borderTopWidth: 0.5,
    borderTopColor: BORDER,
  },
  // Título de cada tabla de "Movimientos destacados" fusionado adentro del mismo recuadro con borde
  // (no suelto arriba, como el resto de los títulos de sección).
  tablaTituloInterno: { paddingVertical: 4.5, paddingHorizontal: 11, borderBottomWidth: 1 },
  tablaTituloInternoTexto: { fontSize: 9.5, fontFamily: "Helvetica-Bold", textTransform: "uppercase", letterSpacing: 0.4 },
  encabezadoTexto: { fontSize: 8, fontFamily: "Helvetica-Bold", color: ACCENT, textTransform: "uppercase" },
  celdaSimbolo: { fontFamily: "Helvetica-Bold" },
  celdaDerecha: { textAlign: "right" },
  celdaMuted: { color: MUTED },
  celdaVariacionCont: { alignItems: "flex-end" },
  chip: { fontFamily: "Helvetica-Bold", borderRadius: 7, paddingHorizontal: 5.5, paddingVertical: 2.25 },
  sinDatos: { fontSize: 9.5, color: MUTED, fontStyle: "italic", paddingVertical: 6 },
  grid3: { flexDirection: "row", gap: 10 },
  grid3Col: { flex: 1, minWidth: 0 },
  // Cada noticia es su propia tarjeta (fondo + borde + esquinas redondeadas), no una fila
  // dentro de una caja compartida — separadas por `marginTop` en vez de un divisor interno.
  noticiaTarjeta: {
    borderRadius: 8,
    borderWidth: 0.75,
    borderColor: BORDER,
    backgroundColor: CARD,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  noticiaTarjetaSiguiente: { marginTop: 6 },
  noticiaTitulo: { fontFamily: "Helvetica-Bold", color: TEXT },
  noticiaFuente: { color: MUTED, marginTop: 2 },
  tarjetasFila: { flexDirection: "row", gap: 7 },
  tarjetaDolar: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    borderRadius: 9,
    borderWidth: 0.75,
    borderColor: BORDER,
    borderTopWidth: 2.25,
    borderTopColor: ACCENT,
    backgroundColor: CARD,
    paddingVertical: 7,
    paddingHorizontal: 9,
  },
  tarjetaDolarNombre: { fontSize: 7.75, color: MUTED, textTransform: "uppercase", letterSpacing: 0.3 },
  // La venta es la cotización "destacada" (grande, al centro) — la compra
  // queda abajo, chica y muted, como info secundaria real (no se inventa un
  // estado ni una variación diaria: dolarapi.com no la provee acá, ver
  // `TarjetasDolares`).
  tarjetaDolarVenta: { fontSize: 15, fontFamily: "Helvetica-Bold", color: TEXT, marginTop: 3 },
  tarjetaDolarCompra: { fontSize: 8, color: MUTED, marginTop: 2 },
  tarjetasIndicesFila: { flexDirection: "row", gap: 9 },
  tarjetaIndice: {
    flex: 1,
    minWidth: 0,
    borderRadius: 8,
    borderWidth: 0.75,
    borderColor: BORDER,
    borderTopWidth: 2.75,
    borderTopColor: ACCENT,
    backgroundColor: CARD,
    paddingVertical: 6,
    paddingHorizontal: 11,
  },
  tarjetaIndiceNombre: { fontSize: 9.5, color: MUTED, fontFamily: "Helvetica-Bold" },
  tarjetaIndiceValor: { fontSize: 16.5, fontFamily: "Helvetica-Bold", color: TEXT, marginTop: 3.5 },
  tarjetaIndiceVariacion: { alignSelf: "flex-start", fontSize: 9.5, marginTop: 4 },
});

const styles = escalarEstilos(ESTILOS_A4);

// Corto a propósito (no "30 de noviembre de 2026, 19:32"): el footer tiene que entrar siempre en
// una sola línea sin importar el mes — ver el comentario de `paddingBottom` en los estilos.
const formateadorFechaHora = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

/** `Intl` da el día de la semana en minúscula y seguido de una coma ("jueves, 24 de..."): se arma a mano para que quede "Jueves 24 de..." como pide la referencia. */
function formatFechaCierre(fechaCierre: Date): string {
  const diaSemana = new Intl.DateTimeFormat("es-AR", { weekday: "long", timeZone: "UTC" }).format(fechaCierre);
  const fechaSola = new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeZone: "UTC" }).format(fechaCierre);
  return `${diaSemana.charAt(0).toUpperCase()}${diaSemana.slice(1)} ${fechaSola}`;
}

/** Mismo formato que usa `armarDatos` en `resumenIA.ts` para citar un titular — consistente entre el prompt de la IA (reporte público) y lo que se ve acá (reporte privado). */
const formateadorDiaMes = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", timeZone: "America/Argentina/Buenos_Aires" });

function VariacionChip({ variacion }: { variacion: number | null }) {
  if (variacion === null) return <Text style={styles.celdaMuted}>-</Text>;

  const positivo = variacion > 0;
  const negativo = variacion < 0;
  const estilo = positivo
    ? { color: POSITIVO, backgroundColor: POSITIVO_SOFT }
    : negativo
      ? { color: NEGATIVO, backgroundColor: NEGATIVO_SOFT }
      : { color: MUTED, backgroundColor: CARD };

  return <Text style={[styles.chip, estilo]}>{`${positivo ? "+" : ""}${formatPrice(variacion)}%`}</Text>;
}

/** "Sesgo alcista/bajista/neutro" — una lectura narrativa de la misma `variacionPorcentual` que ya se muestra en el chip, no un dato nuevo. */
function sesgoMerval(variacion: number | null): string {
  if (variacion === null) return "Sin variación disponible";
  if (variacion > 0) return "Sesgo alcista";
  if (variacion < 0) return "Sesgo bajista";
  return "Sesgo neutro";
}

/** "-4 pb hoy (Compresión)" a partir del contexto real que arma `reportePrivado.tsx` (ver `ContextoRiesgoPais` ahí) — `null` cuando no hay serie para comparar. */
function formatContextoRiesgoPais(contexto: { deltaPuntos: number; etiqueta: string } | null): string | null {
  if (!contexto) return null;
  const signo = contexto.deltaPuntos > 0 ? "+" : "";
  return `${signo}${contexto.deltaPuntos} pb hoy (${contexto.etiqueta})`;
}

/**
 * Línea de tendencia chica junto al valor de Merval — puramente decorativa:
 * el reporte no recibe una serie histórica de precios, solo el cierre del
 * día, así que no hay puntos reales para graficar. Lo único que sí es real
 * es la DIRECCIÓN (coincide con el signo de la variación); no se le atribuye
 * precisión estadística, tal como pide la consigna para este caso.
 */
function TendenciaDecorativa({ variacion }: { variacion: number | null }) {
  if (variacion === null) return null;

  // Variación exactamente en 0: una línea plana en gris neutro, no una
  // "suba" verde — mostrar una flecha ascendente acá sería engañoso.
  if (variacion === 0) {
    return (
      <Svg width={38} height={21} viewBox="0 0 38 21">
        <Path d="M1,10.5 L30,10.5" stroke={MUTED} strokeWidth={2} strokeLinecap="round" fill="none" />
        <Path d="M30,7.5 L37,10.5 L30,13.5 Z" fill={MUTED} />
      </Svg>
    );
  }

  const subiendo = variacion > 0;
  const color = subiendo ? POSITIVO : NEGATIVO;
  const linea = subiendo ? "M1,17 L11,13 L19,14 L27,8 L35,4" : "M1,4 L11,8 L19,7 L27,13 L35,17";
  const puntaY = subiendo ? 4 : 17;
  const flecha = subiendo ? `M30,${puntaY + 1} L35,${puntaY - 5} L37,${puntaY + 2} Z` : `M30,${puntaY - 1} L35,${puntaY + 5} L37,${puntaY - 2} Z`;
  return (
    <Svg width={38} height={21} viewBox="0 0 38 21">
      <Path d={linea} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={flecha} fill={color} />
    </Svg>
  );
}

/**
 * Header tipo flyer: badge institucional + "Cierre diario", "Cierre de
 * mercado" grande, fecha (con día de la semana) y subtítulo, todo centrado y
 * compacto arriba; abajo, las 2 tarjetas hero (riesgo país y Merval en
 * dólares) — los dos números que de verdad importan de un vistazo, antes que
 * cualquier otra cosa. La de Merval toma acento verde o rojo según el signo
 * de su variación (sin signo — `null` — se queda con el celeste neutro de
 * Riesgo país) y suma la línea de tendencia decorativa (`TendenciaDecorativa`).
 * Las líneas de contexto ("-4 pb hoy (Compresión)", "Sesgo alcista") sí son
 * datos reales: la de riesgo país viene de `riesgoPaisContexto` (serie
 * histórica real, ver `reportePrivado.tsx`); la de Merval es una lectura en
 * palabras de la misma variación ya mostrada en el chip.
 */
function Encabezado({
  fechaCierre,
  riesgoPais,
  riesgoPaisContexto,
  merval,
}: {
  fechaCierre: Date;
  riesgoPais: { valor: number } | null;
  riesgoPaisContexto: { deltaPuntos: number; etiqueta: string } | null;
  merval: FilaCotizacion | null;
}) {
  const variacionMerval = merval?.variacionPorcentual ?? null;
  const colorMerval = variacionMerval === null ? ACCENT : variacionMerval > 0 ? POSITIVO : variacionMerval < 0 ? NEGATIVO : MUTED;
  const contextoRiesgoPais = formatContextoRiesgoPais(riesgoPaisContexto);

  return (
    <View style={styles.header} fixed>
      <View style={styles.headerCentro}>
        <View style={styles.headerBadgeFila}>
          <View style={styles.headerBadge}>
            <View style={styles.headerBadgePunto} />
            <Text style={styles.headerBadgeTexto}>Arata S.A. · Mercados</Text>
          </View>
          <Text style={styles.headerSeparador}>|</Text>
          <Text style={styles.headerEtiquetaSecundaria}>Cierre diario</Text>
        </View>
        <Text style={styles.headerTituloGrande}>Cierre de mercado</Text>
        <Text style={styles.headerFechaCentro}>{formatFechaCierre(fechaCierre)}</Text>
        <Text style={styles.headerSubtitulo}>Resumen ejecutivo del día · @arata_sa</Text>
      </View>
      <View style={styles.heroFila}>
        <View style={styles.heroTarjeta}>
          <Text style={styles.heroTarjetaLabel}>Riesgo país</Text>
          <View style={styles.heroTarjetaValorFila}>
            <Text style={styles.heroTarjetaValor}>{riesgoPais ? riesgoPais.valor.toLocaleString("es-AR") : "-"}</Text>
            {riesgoPais && <Text style={styles.heroTarjetaUnidad}>pb</Text>}
          </View>
          {contextoRiesgoPais && <Text style={styles.heroTarjetaContexto}>{contextoRiesgoPais}</Text>}
        </View>
        <View style={[styles.heroTarjeta, { borderColor: colorMerval }]}>
          <View style={styles.heroTarjetaFila}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.heroTarjetaLabel, { color: colorMerval }]}>Merval (USD)</Text>
              <View style={styles.heroTarjetaValorFila}>
                <Text style={styles.heroTarjetaValor}>{merval?.ultimoPrecio != null ? formatPrice(merval.ultimoPrecio) : "-"}</Text>
                <VariacionChip variacion={variacionMerval} />
              </View>
              <Text style={styles.heroTarjetaContexto}>{sesgoMerval(variacionMerval)}</Text>
            </View>
            <TendenciaDecorativa variacion={variacionMerval} />
          </View>
        </View>
      </View>
    </View>
  );
}

function Pie({ generadoEn }: { generadoEn: Date }) {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.footerMarca}>Arata S.A. · Reporte Diario Automatizado</Text>
      <View style={styles.headerDerecha}>
        <Text style={styles.footerDerechaTexto}>Generado el {formateadorFechaHora.format(generadoEn)} (Arg.)</Text>
        <Text style={[styles.footerDerechaTexto, { marginTop: escalarValor(1.5, ESCALA_ALTO) }]} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
      </View>
    </View>
  );
}

/**
 * `icono` es deliberadamente chico y en texto plano (ej. "$"), no un emoji
 * (📊💵📈📰, como pide la referencia visual): Helvetica estándar (la única
 * fuente de este PDF, sin dependencias nuevas) no tiene esos glifos de color
 * — se verían como un cuadrado vacío. La barra de acento ya cumple el rol de
 * "marcador visual" de cada sección de forma consistente y seguro.
 */
function TituloSeccion({ titulo, subtitulo, icono }: { titulo: string; subtitulo?: string; icono?: string }) {
  return (
    <View style={{ marginBottom: escalarValor(6, ESCALA_ALTO) }}>
      <View style={styles.tituloFila}>
        <View style={styles.tituloBarra} />
        {icono && <Text style={[styles.seccionTitulo, { marginRight: -2 }]}>{icono}</Text>}
        <Text style={styles.seccionTitulo}>{titulo}</Text>
      </View>
      {subtitulo && <Text style={styles.seccionSubtitulo}>{subtitulo}</Text>}
    </View>
  );
}

/**
 * Cuantas menos noticias haya (días flojos de prensa financiera), más
 * grande la tipografía — mismo criterio que tenía el resumen de IA al que
 * reemplaza esta sección: usar el espacio disponible en vez de dejarlo en
 * blanco. Con muchas noticias se achica, para que sigan entrando todas en
 * una sola página.
 */
function tamañoAdaptativoNoticias(cantidad: number): { titulo: { fontSize: number; lineHeight: number }; fuente: { fontSize: number } } {
  const base = cantidad > 9 ? 11 : cantidad > 6 ? 12.5 : cantidad > 3 ? 14.5 : 17;
  return { titulo: { fontSize: escalarValor(base), lineHeight: 1.3 }, fuente: { fontSize: escalarValor(base * 0.6) } };
}

/**
 * Reemplaza al resumen redactado por IA ("Resumen del día" del reporte
 * público): acá se muestran los titulares de prensa del día tal cual (ver
 * `getTitulares` en `noticias.ts`), ya ordenados por relevancia (más
 * cobertura de medios primero) — sin pasar por Gemini. Lo que varía para
 * entrar en una sola página es la CANTIDAD de noticias, no el tamaño de un
 * texto: esa cantidad la decide `reportePrivado.tsx` (mismo criterio que
 * antes, midiendo el PDF real, no estimando).
 */
function NoticiasDestacadas({ noticias }: { noticias: Titular[] }) {
  if (noticias.length === 0) {
    return (
      <View style={styles.seccion} wrap={false}>
        <TituloSeccion titulo="Noticias más relevantes" />
        <SinDatos error="No se encontraron noticias financieras relevantes del día." />
      </View>
    );
  }

  const tamaño = tamañoAdaptativoNoticias(noticias.length);

  return (
    // `wrap={false}` en toda la sección (título + caja juntos): si por algún
    // motivo no entrara en lo que queda de la página, pasa entera a la
    // siguiente en vez de partirse a la mitad o dejar el título huérfano.
    <View style={styles.seccion} wrap={false}>
      <TituloSeccion titulo="Noticias más relevantes" />
      {noticias.map((noticia, i) => (
        <View key={`${i}-${noticia.titulo}`} style={[styles.noticiaTarjeta, i > 0 ? styles.noticiaTarjetaSiguiente : undefined]}>
          <Text style={[styles.noticiaTitulo, tamaño.titulo]}>{noticia.titulo}</Text>
          <Text style={[styles.noticiaFuente, tamaño.fuente]}>
            {[noticia.medio, formateadorDiaMes.format(noticia.fecha)].filter(Boolean).join(" · ")}
            {noticia.cobertura > 1 ? ` · cubierta por ${noticia.cobertura} medios` : ""}
          </Text>
        </View>
      ))}
    </View>
  );
}

function SinDatos({ error }: { error: string | null }) {
  return <Text style={styles.sinDatos}>{error ?? "Sin datos disponibles."}</Text>;
}

/** Encabezado de columnas + filas de datos, sin el recuadro con borde propio — lo pone el que la contiene (`TablaOperadas`), con el título fusionado adentro. */
function FilasCotizacion({ filas }: { filas: FilaCotizacion[] }) {
  return (
    <>
      <View style={styles.filaEncabezado}>
        <Text style={[styles.encabezadoTexto, { width: "34%" }]}>Símbolo</Text>
        <Text style={[styles.encabezadoTexto, styles.celdaDerecha, { width: "33%" }]}>Cierre</Text>
        <Text style={[styles.encabezadoTexto, styles.celdaDerecha, { width: "33%" }]}>Var.</Text>
      </View>
      {filas.map((item, i) => (
        <View key={item.simbolo} style={[styles.fila, i % 2 === 1 ? { backgroundColor: ZEBRA } : undefined]} wrap={false}>
          <Text style={[styles.celdaSimbolo, { width: "34%" }]}>{item.simbolo}</Text>
          <Text style={[styles.celdaDerecha, styles.celdaMuted, { width: "33%" }]}>{item.ultimoPrecio !== null ? formatPrice(item.ultimoPrecio) : "-"}</Text>
          <View style={[styles.celdaVariacionCont, { width: "33%" }]}>
            <VariacionChip variacion={item.variacionPorcentual} />
          </View>
        </View>
      ))}
    </>
  );
}

/**
 * Las 5 con más operaciones del día (no las de mayor variación): a esto se
 * refiere "movimientos destacados" acá — lo que de verdad movió el volumen
 * de la rueda, no un papel ilíquido que saltó 8% con cuatro operaciones.
 */
function top5PorOperaciones(datos: FilaCotizacion[] | null): FilaCotizacion[] | null {
  if (!datos) return null;
  return [...datos].sort((a, b) => (b.cantidadOperaciones ?? 0) - (a.cantidadOperaciones ?? 0)).slice(0, 5);
}

const NOMBRE_DOLAR_CORTO: Record<string, string> = {
  bolsa: "Dólar MEP",
  blue: "Dólar blue",
  oficial: "Dólar oficial",
  contadoconliqui: "CCL",
};

/** MEP, blue y oficial — las 3 "clave" de la referencia, en ese orden; el resto (CCL, mayorista, cripto, tarjeta) ya tienen su lugar en otras partes del sitio y no entran acá a propósito. */
const CASAS_DOLAR_CLAVE = ["bolsa", "blue", "oficial"] as const;

function dolaresClave(datos: Dolar[]): Dolar[] {
  return CASAS_DOLAR_CLAVE.map((casa) => datos.find((d) => d.casa === casa)).filter((d): d is Dolar => d != null);
}

/**
 * La venta es la cotización "destacada" (grande, al centro); la compra queda
 * como dato secundario abajo. No hay chip de variación ni una leyenda tipo
 * "Estable": dolarapi.com no da un cambio día a día por casa en este sistema
 * — mostrar un número inventado o una palabra que insinúe "no se movió" sin
 * poder verificarlo sería peor que no mostrar nada.
 */
function TarjetasDolares({ resultado }: { resultado: Resultado<Dolar[]> }) {
  const { datos, error } = resultado;

  if (!datos || datos.length === 0) return <SinDatos error={error} />;

  const claves = dolaresClave(datos);
  if (claves.length === 0) return <SinDatos error={error} />;

  return (
    <View style={styles.tarjetasFila}>
      {claves.map((dolar) => (
        <View key={dolar.casa} style={styles.tarjetaDolar}>
          <Text style={styles.tarjetaDolarNombre}>{NOMBRE_DOLAR_CORTO[dolar.casa] ?? dolar.nombre}</Text>
          <Text style={styles.tarjetaDolarVenta}>${formatPrice(dolar.venta)}</Text>
          <Text style={styles.tarjetaDolarCompra}>Compra ${formatPrice(dolar.compra)}</Text>
        </View>
      ))}
    </View>
  );
}

/** Comparación insensible a mayúsculas/acentos en "Merval (USD)" — más robusto que un `===` contra el nombre exacto. */
function esMerval(simbolo: string): boolean {
  return simbolo.toLowerCase().startsWith("merval");
}

/** Índices sin el Merval (ya tiene su propia tarjeta hero en el header, no hace falta repetirlo acá). */
function TarjetasCotizacion({ resultado }: { resultado: Resultado<FilaCotizacion[]> }) {
  const { datos, error } = resultado;

  if (!datos || datos.length === 0) return <SinDatos error={error} />;

  return (
    <View style={styles.tarjetasIndicesFila}>
      {datos.map((item) => (
        <View key={item.simbolo} style={styles.tarjetaIndice}>
          <Text style={styles.tarjetaIndiceNombre}>{item.simbolo}</Text>
          <Text style={styles.tarjetaIndiceValor}>{item.ultimoPrecio !== null ? formatPrice(item.ultimoPrecio) : "-"}</Text>
          <View style={styles.tarjetaIndiceVariacion}>
            <VariacionChip variacion={item.variacionPorcentual} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Las 3 tablas de "Movimientos destacados" — acciones, bonos y CEDEARs más
 * operados de la rueda, una al lado de la otra, con el título fusionado
 * adentro del mismo recuadro con borde (no suelto arriba). Los CEDEARs ya
 * vienen pre-ordenados por operaciones y recortados a los principales desde
 * `getCedearsPrincipales`, así que acá alcanza con el `top5PorOperaciones`.
 *
 * La SELECCIÓN de esos 5 sigue siendo por volumen operado (sin tocar, ver
 * `top5PorOperaciones`); lo que cambia acá es solo el ORDEN en que se
 * muestran, de mayor a menor variación — para que, dentro de cada tabla, se
 * lea de arriba para abajo como "mayores alzas primero, mayores bajas al
 * final", que es como está pensado el título de esta sección.
 */
function ordenarPorVariacion(filas: FilaCotizacion[]): FilaCotizacion[] {
  return [...filas].sort((a, b) => (b.variacionPorcentual ?? -Infinity) - (a.variacionPorcentual ?? -Infinity));
}

function TablaOperadas({ titulo, datos, error }: { titulo: string; datos: FilaCotizacion[] | null; error: string | null }) {
  const seleccionadas = top5PorOperaciones(datos);
  const filas = seleccionadas ? ordenarPorVariacion(seleccionadas) : null;

  return (
    <View style={styles.grid3Col}>
      <View style={styles.tabla}>
        <View style={[styles.tablaTituloInterno, { backgroundColor: CATEGORIA_DESTACADOS.soft, borderBottomColor: CATEGORIA_DESTACADOS.color }]}>
          <Text style={[styles.tablaTituloInternoTexto, { color: CATEGORIA_DESTACADOS.color }]}>{titulo}</Text>
        </View>
        {filas && filas.length > 0 ? (
          <FilasCotizacion filas={filas} />
        ) : (
          <View style={{ paddingHorizontal: escalarValor(9.5) }}>
            <SinDatos error={error} />
          </View>
        )}
      </View>
    </View>
  );
}

/**
 * Orden: header tipo flyer con riesgo país y Merval como tarjetas hero
 * (ver `Encabezado`), después el resto de los índices (sin repetir el
 * Merval), después dólares, después "Mayores alzas y bajas" (las 5 más
 * operadas de acciones/bonos/CEDEARs — selección sin cambios, ver
 * `top5PorOperaciones` — mostradas de mayor a menor variación, ver
 * `ordenarPorVariacion`) y los titulares de prensa del día ("Noticias más
 * relevantes", ver `NoticiasDestacadas`) al final. Sin cripto ni commodities
 * a propósito — no entran en el enfoque de este reporte.
 */
export function ReportePrivadoDocument({
  datos,
  noticias,
  riesgoPaisContexto,
}: {
  datos: DatosReporte;
  noticias: Titular[];
  riesgoPaisContexto: { deltaPuntos: number; etiqueta: string } | null;
}) {
  const merval = datos.indices.datos?.find((item) => esMerval(item.simbolo)) ?? null;
  const otrosIndices: Resultado<FilaCotizacion[]> = {
    datos: datos.indices.datos ? datos.indices.datos.filter((item) => !esMerval(item.simbolo)) : null,
    error: datos.indices.error,
  };

  return (
    <Document title={`Nota interna - ${datos.generadoEn.toLocaleDateString("es-AR")}`} author="Arata">
      <Page size={TAMANIO_HISTORIA} style={styles.page}>
        <Encabezado fechaCierre={datos.fechaCierre} riesgoPais={datos.riesgoPais.datos} riesgoPaisContexto={riesgoPaisContexto} merval={merval} />
        <Pie generadoEn={datos.generadoEn} />

        <View style={styles.seccion}>
          <TituloSeccion titulo="Índices de referencia" />
          <TarjetasCotizacion resultado={otrosIndices} />
        </View>

        <View style={styles.seccion}>
          <TituloSeccion titulo="Cotizaciones del dólar" icono="$" />
          <TarjetasDolares resultado={datos.dolares} />
        </View>

        <View style={styles.seccion}>
          <TituloSeccion titulo="Mayores alzas y bajas" subtitulo="Top variaciones del día en BYMA" />
          <View style={styles.grid3}>
            <TablaOperadas titulo="Acciones" datos={datos.panelLider.datos} error={datos.panelLider.error} />
            <TablaOperadas titulo="Bonos" datos={datos.bonosMep.datos} error={datos.bonosMep.error} />
            <TablaOperadas titulo="Cedears" datos={datos.cedears.datos} error={datos.cedears.error} />
          </View>
        </View>

        <NoticiasDestacadas noticias={noticias} />
      </Page>
    </Document>
  );
}
