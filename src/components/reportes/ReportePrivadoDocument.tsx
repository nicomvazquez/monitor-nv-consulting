import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Dolar } from "@/lib/dolarapi/types";
import { formatPrice } from "@/lib/format";
import type { DatosReporte, Resultado } from "@/lib/reportes/datosReporte";
import type { ResumenIA } from "@/lib/reportes/resumenIA";
import type { FilaCotizacion } from "@/lib/types";

/**
 * Variante privada del reporte de cierre (ver `ReporteCierreDocument.tsx`,
 * sin tocarlo): misma fuente de datos y misma paleta de colores que el
 * reporte público, pero con marca ("Arata", solo texto, sin logo), otro
 * orden de secciones y resumen propio ("tono interno", ver `resumenIA.ts`)
 * para uso de trabajo — nunca se publica ni se descarga desde una ruta
 * pública (ver `/panel-privado`).
 */
const BG = "#020617";
const CARD = "#0E1424";
const TEXT = "#F8FAFC";
const MUTED = "#94A3B8";
const BORDER = "#243049";
const ACCENT = "#7DD3FC";
const ZEBRA = "#19273A";

const POSITIVO = "#34D399";
const POSITIVO_SOFT = "#1A2A24";
const NEGATIVO = "#F87171";
const NEGATIVO_SOFT = "#2E2020";

const styles = StyleSheet.create({
  page: {
    backgroundColor: BG,
    paddingTop: 46,
    paddingBottom: 22,
    paddingHorizontal: 22,
    fontSize: 9.75,
    fontFamily: "Helvetica",
    color: TEXT,
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: BG,
    borderBottomWidth: 1.5,
    borderBottomColor: ACCENT,
    paddingHorizontal: 22,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  marca: { fontSize: 15, fontFamily: "Helvetica-Bold", color: TEXT, letterSpacing: 0.5 },
  marcaPunto: { color: ACCENT },
  subMarca: { fontSize: 7, color: MUTED, marginTop: 1.5 },
  headerCentro: { alignItems: "center" },
  headerRiesgoLabel: { fontSize: 7, color: MUTED, textTransform: "uppercase", letterSpacing: 0.5 },
  headerRiesgoValor: { fontSize: 13, fontFamily: "Helvetica-Bold", color: ACCENT, marginTop: 1.5 },
  headerDerecha: { alignItems: "flex-end" },
  headerTitulo: { fontSize: 9.5, fontFamily: "Helvetica-Bold", color: TEXT },
  headerFecha: { fontSize: 7, color: MUTED, marginTop: 1.5 },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 22,
    paddingTop: 4,
    paddingBottom: 9,
    borderTopWidth: 0.75,
    borderTopColor: BORDER,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerTexto: { fontSize: 6.5, color: MUTED, maxWidth: 420 },
  seccion: { marginTop: 4 },
  tituloFila: { flexDirection: "row", alignItems: "center", gap: 4 },
  tituloBarra: { width: 3, height: 8.5, borderRadius: 1, backgroundColor: ACCENT },
  seccionTitulo: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: ACCENT,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  tabla: { borderWidth: 0.75, borderColor: BORDER, borderRadius: 3, overflow: "hidden" },
  filaEncabezado: { flexDirection: "row", paddingVertical: 3.25, paddingHorizontal: 9.5, backgroundColor: CARD },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 3.25,
    paddingHorizontal: 9.5,
    fontSize: 9,
    borderTopWidth: 0.5,
    borderTopColor: BORDER,
  },
  encabezadoTexto: { fontSize: 7.25, fontFamily: "Helvetica-Bold", color: ACCENT, textTransform: "uppercase" },
  celdaSimbolo: { fontFamily: "Helvetica-Bold" },
  celdaDerecha: { textAlign: "right" },
  celdaMuted: { color: MUTED },
  celdaVariacionCont: { alignItems: "flex-end" },
  chip: { fontFamily: "Helvetica-Bold", borderRadius: 6, paddingHorizontal: 4.75, paddingVertical: 1.85 },
  sinDatos: { fontSize: 8.25, color: MUTED, fontStyle: "italic", paddingVertical: 4 },
  grid2: { flexDirection: "row", gap: 9.5 },
  grid2Col: { flex: 1, minWidth: 0 },
  resumenCaja: {
    borderRadius: 4,
    borderLeftWidth: 3,
    borderLeftColor: ACCENT,
    backgroundColor: CARD,
    paddingVertical: 6.5,
    paddingHorizontal: 10,
    lineHeight: 1.35,
  },
  resumenParrafoSiguiente: { marginTop: 5.5 },
  tarjetasFila: { flexDirection: "row", gap: 5.5 },
  tarjetaDolar: {
    flex: 1,
    minWidth: 0,
    borderRadius: 3,
    borderWidth: 0.75,
    borderColor: BORDER,
    borderTopWidth: 2,
    borderTopColor: ACCENT,
    backgroundColor: CARD,
    paddingVertical: 4,
    paddingHorizontal: 6.5,
  },
  tarjetaDolarNombre: { fontSize: 6.75, color: MUTED, textTransform: "uppercase", letterSpacing: 0.3 },
  tarjetaDolarCompra: { fontSize: 7.75, color: MUTED, marginTop: 2 },
  tarjetaDolarVenta: { fontSize: 10, fontFamily: "Helvetica-Bold", color: ACCENT, marginTop: 1 },
  tarjetaIndice: {
    flex: 1,
    minWidth: 0,
    borderRadius: 3,
    borderWidth: 0.75,
    borderColor: BORDER,
    borderTopWidth: 2,
    borderTopColor: ACCENT,
    backgroundColor: CARD,
    paddingVertical: 4.5,
    paddingHorizontal: 7.5,
  },
  tarjetaIndiceNombre: { fontSize: 7.75, color: MUTED, fontFamily: "Helvetica-Bold" },
  tarjetaIndiceValor: { fontSize: 11, fontFamily: "Helvetica-Bold", color: TEXT, marginTop: 2 },
  tarjetaIndiceVariacion: { alignSelf: "flex-start", fontSize: 7.75, marginTop: 3 },
});

const formateadorFechaHora = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

function formatFechaCierre(fechaCierre: Date): string {
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeZone: "UTC" }).format(fechaCierre);
}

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

function Encabezado({ generadoEn, fechaCierre, riesgoPais }: { generadoEn: Date; fechaCierre: Date; riesgoPais: { valor: number } | null }) {
  return (
    <View style={styles.header} fixed>
      <View>
        <Text style={styles.marca}>
          Arata<Text style={styles.marcaPunto}>.</Text>
        </Text>
        <Text style={styles.subMarca}>Cierre del {formatFechaCierre(fechaCierre)}</Text>
      </View>
      {riesgoPais && (
        <View style={styles.headerCentro}>
          <Text style={styles.headerRiesgoLabel}>Riesgo país</Text>
          <Text style={styles.headerRiesgoValor}>
            {riesgoPais.valor.toLocaleString("es-AR")} <Text style={styles.headerFecha}>pb</Text>
          </Text>
        </View>
      )}
      <View style={styles.headerDerecha}>
        <Text style={styles.headerTitulo}>Nota interna de mercado</Text>
        <Text style={styles.headerFecha}>Generado el {formateadorFechaHora.format(generadoEn)} (Arg.)</Text>
      </View>
    </View>
  );
}

function Pie() {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.footerTexto}>Uso interno — no distribuir. Valores de cierre, no en vivo.</Text>
      <Text style={styles.footerTexto} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
    </View>
  );
}

function TituloSeccion({ titulo }: { titulo: string }) {
  return (
    <View style={{ marginBottom: 4 }}>
      <View style={styles.tituloFila}>
        <View style={styles.tituloBarra} />
        <Text style={styles.seccionTitulo}>{titulo}</Text>
      </View>
    </View>
  );
}

function tamañoAdaptativo(longitud: number): { fontSize: number; lineHeight: number } {
  if (longitud > 2200) return { fontSize: 8.25, lineHeight: 1.31 };
  if (longitud > 1700) return { fontSize: 9, lineHeight: 1.33 };
  if (longitud > 1200) return { fontSize: 10, lineHeight: 1.36 };
  return { fontSize: 10.75, lineHeight: 1.41 };
}

function ResumenDia({ resumen }: { resumen: ResumenIA }) {
  const parrafos = resumen.texto.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const tamaño = tamañoAdaptativo(resumen.texto.length);

  return (
    <View style={styles.seccion}>
      <TituloSeccion titulo="Lectura interna" />
      <View style={[styles.resumenCaja, tamaño]}>
        {parrafos.map((parrafo, i) => (
          <Text key={i} style={i > 0 ? styles.resumenParrafoSiguiente : undefined}>
            {parrafo.trim()}
          </Text>
        ))}
      </View>
    </View>
  );
}

function SinDatos({ error }: { error: string | null }) {
  return <Text style={styles.sinDatos}>{error ?? "Sin datos disponibles."}</Text>;
}

function TablaCotizaciones({ resultado }: { resultado: Resultado<FilaCotizacion[]> }) {
  const { datos, error } = resultado;

  if (!datos || datos.length === 0) return <SinDatos error={error} />;

  return (
    <View style={styles.tabla}>
      <View style={styles.filaEncabezado}>
        <Text style={[styles.encabezadoTexto, { width: "34%" }]}>Símbolo</Text>
        <Text style={[styles.encabezadoTexto, styles.celdaDerecha, { width: "33%" }]}>Cierre</Text>
        <Text style={[styles.encabezadoTexto, styles.celdaDerecha, { width: "33%" }]}>Var.</Text>
      </View>
      {datos.map((item, i) => (
        <View key={item.simbolo} style={[styles.fila, i % 2 === 1 ? { backgroundColor: ZEBRA } : undefined]} wrap={false}>
          <Text style={[styles.celdaSimbolo, { width: "34%" }]}>{item.simbolo}</Text>
          <Text style={[styles.celdaDerecha, { width: "33%" }]}>{item.ultimoPrecio !== null ? formatPrice(item.ultimoPrecio) : "-"}</Text>
          <View style={[styles.celdaVariacionCont, { width: "33%" }]}>
            <VariacionChip variacion={item.variacionPorcentual} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Mayor variación positiva/negativa del día — "top 5" acá es por movimiento de precio. */
function top5Mejores(datos: FilaCotizacion[] | null): FilaCotizacion[] | null {
  if (!datos) return null;
  return [...datos]
    .filter((item) => item.variacionPorcentual !== null && item.variacionPorcentual !== undefined)
    .sort((a, b) => (b.variacionPorcentual as number) - (a.variacionPorcentual as number))
    .slice(0, 5);
}

function top5Peores(datos: FilaCotizacion[] | null): FilaCotizacion[] | null {
  if (!datos) return null;
  return [...datos]
    .filter((item) => item.variacionPorcentual !== null && item.variacionPorcentual !== undefined)
    .sort((a, b) => (a.variacionPorcentual as number) - (b.variacionPorcentual as number))
    .slice(0, 5);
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

function TarjetasCotizacion({ resultado }: { resultado: Resultado<FilaCotizacion[]> }) {
  const { datos, error } = resultado;

  if (!datos || datos.length === 0) return <SinDatos error={error} />;

  return (
    <View style={styles.tarjetasFila}>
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

/** Una fila "mejores | peores" por clase de activo — mismo armado para acciones, CEDEARs y bonos, solo cambia la fuente de datos y el título. */
function FilaMejoresPeores({ titulo, datos, error }: { titulo: string; datos: FilaCotizacion[] | null; error: string | null }) {
  return (
    <View style={styles.seccion}>
      <View style={styles.grid2}>
        <View style={styles.grid2Col}>
          <TituloSeccion titulo={`Top 5 mejores — ${titulo}`} />
          <TablaCotizaciones resultado={{ datos: top5Mejores(datos), error }} />
        </View>
        <View style={styles.grid2Col}>
          <TituloSeccion titulo={`Top 5 peores — ${titulo}`} />
          <TablaCotizaciones resultado={{ datos: top5Peores(datos), error }} />
        </View>
      </View>
    </View>
  );
}

/**
 * Orden: dólares primero, después mejores/peores de acciones argentinas,
 * CEDEARs y bonos (una fila por clase de activo, ver `FilaMejoresPeores`),
 * después índices, y la lectura con IA ("Lectura interna", tono analítico —
 * ver `resumenIA.ts`) al final del todo, no arriba. Sin cripto ni
 * commodities a propósito — no entran en el enfoque de este reporte.
 */
export function ReportePrivadoDocument({ datos, resumen }: { datos: DatosReporte; resumen: ResumenIA | null }) {
  return (
    <Document title={`Nota interna - ${datos.generadoEn.toLocaleDateString("es-AR")}`} author="Arata">
      <Page size="A4" style={styles.page}>
        <Encabezado generadoEn={datos.generadoEn} fechaCierre={datos.fechaCierre} riesgoPais={datos.riesgoPais.datos} />
        <Pie />

        <View style={styles.seccion}>
          <TituloSeccion titulo="Dólares" />
          <TarjetasDolares resultado={datos.dolares} />
        </View>

        <FilaMejoresPeores titulo="Acciones argentinas" datos={datos.panelLider.datos} error={datos.panelLider.error} />
        <FilaMejoresPeores titulo="CEDEARs" datos={datos.cedears.datos} error={datos.cedears.error} />
        <FilaMejoresPeores titulo="Bonos" datos={datos.bonosMep.datos} error={datos.bonosMep.error} />

        <View style={styles.seccion}>
          <TituloSeccion titulo="Índices" />
          <TarjetasCotizacion resultado={datos.indices} />
        </View>

        {resumen && <ResumenDia resumen={resumen} />}
      </Page>
    </Document>
  );
}
