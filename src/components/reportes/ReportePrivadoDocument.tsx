import { Document, Font, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Dolar } from "@/lib/dolarapi/types";
import { formatPrice } from "@/lib/format";
import type { DatosReporte, Resultado } from "@/lib/reportes/datosReporte";
import type { Titular } from "@/lib/reportes/noticias";
import type { FilaCotizacion } from "@/lib/types";
import { ESCALA_ALTO, TAMANIO_HISTORIA, escalarEstilos, escalarValor } from "./tamanioHistoria";

/**
 * Variante privada del reporte de cierre (ver `ReporteCierreDocument.tsx`,
 * sin tocarlo): misma fuente de datos y misma paleta de colores que el
 * reporte público, pero con marca ("Arata", solo texto, sin logo), otro
 * orden de secciones y, en vez del resumen redactado por IA del reporte
 * público, los titulares de prensa del día en bruto ("Noticias más
 * relevantes", ver `noticias.ts`) — para uso de trabajo, nunca se publica ni
 * se descarga desde una ruta pública (ver `/panel-privado`).
 */
const BG = "#020617";
const CARD = "#0E1424";
const TEXT = "#F8FAFC";
const MUTED = "#94A3B8";
const BORDER = "#243049";
const ACCENT = "#7DD3FC";
const ZEBRA = "#19273A";

// Por defecto react-pdf parte palabras largas con un guion cuando no entran
// en el ancho disponible (ej. "Nasdaq Com-posite" en la tarjeta de índices,
// bien angosta con 6 por fila) — se ve mejor que ajuste de a palabra entera.
Font.registerHyphenationCallback((word) => [word]);

const POSITIVO = "#34D399";
const POSITIVO_SOFT = "#1A2A24";
const NEGATIVO = "#F87171";
const NEGATIVO_SOFT = "#2E2020";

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
const CATEGORIA_DESTACADOS: Categoria = { color: ACCENT, soft: "#13293D" };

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
    // antes. Con margen de sobra a propósito, no ajustado al pixel.
    paddingTop: 114,
    paddingBottom: 46,
    paddingHorizontal: 22,
    fontSize: 10.5,
    fontFamily: "Helvetica",
    color: TEXT,
  },
  // Header tipo "flyer": marca y título arriba, después las 2 tarjetas hero
  // (riesgo país + Merval) — mucho más presencia que el header angosto de
  // antes, a propósito, para que lo primero que se vea sea lo más importante.
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: BG,
    borderBottomWidth: 2,
    borderBottomColor: ACCENT,
    paddingHorizontal: 22,
    paddingTop: 11,
    paddingBottom: 9,
  },
  headerTopFila: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  marca: { fontSize: 20, fontFamily: "Helvetica-Bold", color: TEXT, letterSpacing: 0.4 },
  headerDerecha: { alignItems: "flex-end" },
  headerTitulo: { fontSize: 12.5, fontFamily: "Helvetica-Bold", color: ACCENT, textTransform: "uppercase", letterSpacing: 0.5 },
  headerFecha: { fontSize: 9.5, color: MUTED, marginTop: 2 },
  heroFila: { flexDirection: "row", gap: 9, marginTop: 8 },
  heroTarjeta: {
    flex: 1,
    minWidth: 0,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: ACCENT,
    backgroundColor: "#102032",
    paddingVertical: 6,
    paddingHorizontal: 13,
  },
  heroTarjetaLabel: { fontSize: 9.25, color: ACCENT, fontFamily: "Helvetica-Bold", textTransform: "uppercase", letterSpacing: 0.5 },
  heroTarjetaValorFila: { flexDirection: "row", alignItems: "baseline", gap: 7, marginTop: 3 },
  heroTarjetaValor: { fontSize: 21, fontFamily: "Helvetica-Bold", color: TEXT },
  heroTarjetaUnidad: { fontSize: 10, color: MUTED },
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
    color: ACCENT,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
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
  noticiasCaja: {
    borderRadius: 8,
    borderLeftWidth: 3.5,
    borderLeftColor: ACCENT,
    backgroundColor: CARD,
    paddingVertical: 2,
    paddingHorizontal: 14,
  },
  noticiaFila: { paddingVertical: 7 },
  noticiaFilaSiguiente: { borderTopWidth: 0.6, borderTopColor: BORDER },
  noticiaTitulo: { fontFamily: "Helvetica-Bold", color: TEXT },
  noticiaFuente: { color: MUTED, marginTop: 2 },
  tarjetasFila: { flexDirection: "row", gap: 7 },
  tarjetaDolar: {
    flex: 1,
    minWidth: 0,
    borderRadius: 7,
    borderWidth: 0.75,
    borderColor: BORDER,
    borderTopWidth: 2.25,
    borderTopColor: ACCENT,
    backgroundColor: CARD,
    paddingVertical: 4,
    paddingHorizontal: 9,
  },
  tarjetaDolarNombre: { fontSize: 7.75, color: MUTED, textTransform: "uppercase", letterSpacing: 0.3 },
  tarjetaDolarCompra: { fontSize: 9, color: MUTED, marginTop: 2 },
  tarjetaDolarVenta: { fontSize: 11.5, fontFamily: "Helvetica-Bold", color: ACCENT, marginTop: 1.5 },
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

function formatFechaCierre(fechaCierre: Date): string {
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeZone: "UTC" }).format(fechaCierre);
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

/**
 * Header tipo flyer: marca + "Cierre de mercado" y la fecha arriba, y abajo
 * las 2 tarjetas hero (riesgo país y Merval en dólares) — los dos números
 * que de verdad importan de un vistazo, antes que cualquier otra cosa.
 */
function Encabezado({ fechaCierre, riesgoPais, merval }: { fechaCierre: Date; riesgoPais: { valor: number } | null; merval: FilaCotizacion | null }) {
  return (
    <View style={styles.header} fixed>
      <View style={styles.headerTopFila}>
        <Text style={styles.marca}>Arata S.A.</Text>
        <View style={styles.headerDerecha}>
          <Text style={styles.headerTitulo}>Cierre de mercado</Text>
          <Text style={styles.headerFecha}>{formatFechaCierre(fechaCierre)}</Text>
        </View>
      </View>
      <View style={styles.heroFila}>
        <View style={styles.heroTarjeta}>
          <Text style={styles.heroTarjetaLabel}>Riesgo país</Text>
          <View style={styles.heroTarjetaValorFila}>
            <Text style={styles.heroTarjetaValor}>{riesgoPais ? riesgoPais.valor.toLocaleString("es-AR") : "-"}</Text>
            {riesgoPais && <Text style={styles.heroTarjetaUnidad}>pb</Text>}
          </View>
        </View>
        <View style={styles.heroTarjeta}>
          <Text style={styles.heroTarjetaLabel}>Merval (USD)</Text>
          <View style={styles.heroTarjetaValorFila}>
            <Text style={styles.heroTarjetaValor}>{merval?.ultimoPrecio != null ? formatPrice(merval.ultimoPrecio) : "-"}</Text>
            <VariacionChip variacion={merval?.variacionPorcentual ?? null} />
          </View>
        </View>
      </View>
    </View>
  );
}

function Pie({ generadoEn }: { generadoEn: Date }) {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.footerMarca}>Arata S.A.</Text>
      <View style={styles.headerDerecha}>
        <Text style={styles.footerDerechaTexto}>Generado el {formateadorFechaHora.format(generadoEn)} (Arg.)</Text>
        <Text style={[styles.footerDerechaTexto, { marginTop: escalarValor(1.5, ESCALA_ALTO) }]} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
      </View>
    </View>
  );
}

function TituloSeccion({ titulo }: { titulo: string }) {
  return (
    <View style={{ marginBottom: escalarValor(6, ESCALA_ALTO) }}>
      <View style={styles.tituloFila}>
        <View style={styles.tituloBarra} />
        <Text style={styles.seccionTitulo}>{titulo}</Text>
      </View>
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
      <View style={styles.noticiasCaja}>
        {noticias.map((noticia, i) => (
          <View key={`${i}-${noticia.titulo}`} style={[styles.noticiaFila, i > 0 ? styles.noticiaFilaSiguiente : undefined]}>
            <Text style={[styles.noticiaTitulo, tamaño.titulo]}>{noticia.titulo}</Text>
            <Text style={[styles.noticiaFuente, tamaño.fuente]}>
              {[noticia.medio, formateadorDiaMes.format(noticia.fecha)].filter(Boolean).join(" · ")}
              {noticia.cobertura > 1 ? ` · cubierta por ${noticia.cobertura} medios` : ""}
            </Text>
          </View>
        ))}
      </View>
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
          <Text style={[styles.celdaDerecha, { width: "33%" }]}>{item.ultimoPrecio !== null ? formatPrice(item.ultimoPrecio) : "-"}</Text>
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
  bolsa: "MEP",
  contadoconliqui: "CCL",
};

function TarjetasDolares({ resultado }: { resultado: Resultado<Dolar[]> }) {
  const { datos, error } = resultado;

  if (!datos || datos.length === 0) return <SinDatos error={error} />;

  return (
    <View style={styles.tarjetasFila}>
      {datos.map((dolar) => (
        <View key={dolar.casa} style={styles.tarjetaDolar}>
          <Text style={styles.tarjetaDolarNombre}>{NOMBRE_DOLAR_CORTO[dolar.casa] ?? dolar.nombre}</Text>
          <Text style={styles.tarjetaDolarCompra}>${formatPrice(dolar.compra)}</Text>
          <Text style={styles.tarjetaDolarVenta}>${formatPrice(dolar.venta)}</Text>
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
 */
function TablaOperadas({ titulo, datos, error }: { titulo: string; datos: FilaCotizacion[] | null; error: string | null }) {
  const filas = top5PorOperaciones(datos);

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
 * Merval), después dólares, después "Movimientos destacados" (las 5 más
 * operadas de acciones/bonos/CEDEARs, una tabla al lado de la otra, cada
 * una con su color) y los titulares de prensa del día ("Noticias más
 * relevantes", ver `NoticiasDestacadas`) al final. Sin cripto ni commodities
 * a propósito — no entran en el enfoque de este reporte.
 */
export function ReportePrivadoDocument({ datos, noticias }: { datos: DatosReporte; noticias: Titular[] }) {
  const merval = datos.indices.datos?.find((item) => esMerval(item.simbolo)) ?? null;
  const otrosIndices: Resultado<FilaCotizacion[]> = {
    datos: datos.indices.datos ? datos.indices.datos.filter((item) => !esMerval(item.simbolo)) : null,
    error: datos.indices.error,
  };

  return (
    <Document title={`Nota interna - ${datos.generadoEn.toLocaleDateString("es-AR")}`} author="Arata">
      <Page size={TAMANIO_HISTORIA} style={styles.page}>
        <Encabezado fechaCierre={datos.fechaCierre} riesgoPais={datos.riesgoPais.datos} merval={merval} />
        <Pie generadoEn={datos.generadoEn} />

        <View style={styles.seccion}>
          <TituloSeccion titulo="Índices" />
          <TarjetasCotizacion resultado={otrosIndices} />
        </View>

        <View style={styles.seccion}>
          <TituloSeccion titulo="Dólares" />
          <TarjetasDolares resultado={datos.dolares} />
        </View>

        <View style={styles.seccion}>
          <TituloSeccion titulo="Movimientos destacados" />
          <View style={styles.grid3}>
            <TablaOperadas titulo="Acciones más operadas" datos={datos.panelLider.datos} error={datos.panelLider.error} />
            <TablaOperadas titulo="Bonos más operados" datos={datos.bonosMep.datos} error={datos.bonosMep.error} />
            <TablaOperadas titulo="CEDEARs más operados" datos={datos.cedears.datos} error={datos.cedears.error} />
          </View>
        </View>

        <NoticiasDestacadas noticias={noticias} />
      </Page>
    </Document>
  );
}
