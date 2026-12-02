import { formatValor } from "@/components/macro/MacroCard";
import type { BcraVariable } from "@/lib/bcra/types";
import type { FilaCotizacion, FilaIndicador } from "@/lib/types";
import type { DatosReporte } from "./datosReporte";
import { getTitulares, type Titular } from "./noticias";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
// Primero el modelo que "piensa" (redacta un análisis bastante mejor, pero tarda 10-25 s); si falla o se pasa del
// tiempo, el liviano (~2 s). Los timeouts suman menos que el maxDuration de 60 s de las rutas que lo usan.
const MODELOS = process.env.GEMINI_MODEL
  ? [{ modelo: process.env.GEMINI_MODEL, timeoutMs: 40_000 }]
  : [
      { modelo: "gemini-3.5-flash", timeoutMs: 30_000 },
      { modelo: "gemini-3.5-flash-lite", timeoutMs: 15_000 },
    ];

export interface ResumenIA {
  texto: string;
  modelo: string;
  /** Cantidad de titulares de prensa que se le dieron al modelo como contexto. */
  titulares: number;
  /** Medios de esos titulares, para citarlos en el PDF. */
  fuentes: string[];
}

function lineas(filas: FilaCotizacion[] | null, max: number): string {
  if (!filas) return "sin datos";
  return filas
    .slice(0, max)
    .map((f) => {
      const precio = f.ultimoPrecio ?? "s/d";
      const variacion = f.variacionPorcentual !== null ? ` (${f.variacionPorcentual}%)` : "";
      return `${f.simbolo}: ${precio}${variacion}`;
    })
    .join("; ");
}

function lineasIndicador(filas: FilaIndicador[] | null, max: number): string {
  if (!filas) return "sin datos";
  return filas
    .slice(0, max)
    .map((f) => `${f.nombre}: ${f.valor}`)
    .join("; ");
}

function lineasBcra(filas: BcraVariable[] | null, max: number): string {
  if (!filas) return "sin datos";
  return filas
    .slice(0, max)
    .map((f) => `${f.descripcion.replace(/\.$/, "")}: ${formatValor(f)}`)
    .join("; ");
}

const formateadorDiaMes = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", timeZone: "America/Argentina/Buenos_Aires" });

/** % de variación a partir del cual una acción/CEDEAR es noticia por sí sola, no solo movimiento de rutina. */
const UMBRAL_MOVIMIENTO_RELEVANTE = 3;

function mayorMovimiento(filas: FilaCotizacion[] | null): FilaCotizacion | null {
  if (!filas) return null;
  return filas.reduce<FilaCotizacion | null>((mayor, fila) => {
    if (fila.variacionPorcentual === null) return mayor;
    if (!mayor || Math.abs(fila.variacionPorcentual) > Math.abs(mayor.variacionPorcentual ?? 0)) return fila;
    return mayor;
  }, null);
}

/**
 * Además de los temas fijos de `getTitulares`, busca puntualmente la acción
 * del Panel Líder y el CEDEAR que más se movieron hoy — ata la "investigación"
 * a lo que de verdad pasó en la rueda, no solo a temas genéricos. Se ignoran
 * movimientos chicos (ruido de todos los días, no amerita una búsqueda aparte).
 */
function temasDinamicos(datos: DatosReporte): string[] {
  return [mayorMovimiento(datos.panelLider.datos), mayorMovimiento(datos.cedears.datos)]
    .filter((f): f is FilaCotizacion => f !== null && Math.abs(f.variacionPorcentual ?? 0) >= UMBRAL_MOVIMIENTO_RELEVANTE)
    .map((f) => `${f.descripcion} noticias`);
}

function lineaTitular(t: Titular): string {
  const cobertura = t.cobertura > 1 ? ` [cubierto por ${t.cobertura} medios]` : "";
  return `${formateadorDiaMes.format(t.fecha)} — ${t.titulo}${t.medio ? ` (${t.medio})` : ""}${cobertura}`;
}

function armarDatos(datos: DatosReporte, titulares: Titular[]): string {
  const fecha = datos.fechaCierre.toISOString().slice(0, 10);
  const dolares = datos.dolares.datos?.map((d) => `${d.nombre}: compra ${d.compra} / venta ${d.venta}`).join("; ") ?? "sin datos";

  return [
    `Fecha del último cierre de mercado: ${fecha}.`,
    `Dólares: ${dolares}`,
    `Riesgo país: ${datos.riesgoPais.datos ? `${datos.riesgoPais.datos.valor} pb` : "sin datos"}. VIX: ${datos.vix.datos?.valor ?? "sin datos"}.`,
    `Panel Líder (cierre): ${lineas(datos.panelLider.datos, 20)}`,
    `Bonos en dólares MEP (cierre): ${lineas(datos.bonosMep.datos, 16)}`,
    `CEDEARs más operados (cierre): ${lineas(datos.cedears.datos, 10)}`,
    `Índices (Merval, Bovespa y EE.UU.): ${lineas(datos.indices.datos, 6)}`,
    `Commodities: ${lineas(datos.commodities.datos, 5)}`,
    `Cripto: ${lineas(datos.criptos.datos, 6)}`,
    `Caución (tasas, cierre): ${lineas(datos.caucion.datos, 6)}`,
    `Letras (cierre): ${lineas(datos.letras.datos, 10)}`,
    `Bonos CER (cierre): ${lineas(datos.bonosCer.datos, 8)}`,
    `Indicadores macro Argentina (BCRA): ${lineasBcra(datos.macroAr.datos, 12)}`,
    `Indicadores macro EE.UU.: ${lineasIndicador(datos.macroUsa.datos, 6)}`,
    "",
    `TITULARES DE PRENSA PUBLICADOS EL ${datos.fechaCierre.toISOString().slice(0, 10)} (dd/mm — titular (medio)):`,
    titulares.length > 0 ? titulares.map(lineaTitular).join("\n") : "(no hay titulares de ese día disponibles)",
  ].join("\n");
}

const SISTEMA_PUBLICO =
  "Sos un analista de mercados argentino y redactás un resumen de cierre de rueda para gente que lo lee rápido, " +
  "muchas veces desde el celular. Español rioplatense, directo, sin jerga innecesaria, sin markdown, sin listas, " +
  "sin tablas, sin subtítulos de sección. Tenés dos fuentes: los DATOS de cierre (números de acciones, bonos, " +
  "letras, caución, dólar, macro) y los TITULARES DE PRENSA publicados el día del cierre. Los titulares vienen " +
  "ordenados por relevancia: los marcados [cubierto por N medios] son los hechos que dominaron la jornada. " +
  "Antes de escribir, pensá en silencio: de todos los datos y titulares, ¿cuáles son los 3 o 4 hechos que de " +
  "verdad explican el resultado de la rueda? Cruzá cada titular candidato con los datos — un hecho solo entra en " +
  "el resumen si se nota en los precios, no alcanza con que haya salido en la prensa. Descartá todo lo que sea " +
  "ruido, relleno o movimiento de rutina. " +
  "Reglas: usá SOLO los titulares del día provistos, nunca inventes cifras ni hechos ni uses conocimiento previo " +
  "tuyo; si un titular contradice a los datos, prevalecen los datos; no atribuyas causalidad más fuerte que la " +
  "que sugieren los titulares (usá 'en un contexto de', 'en línea con', 'presionado por'); no cites medios ni " +
  "copies titulares textualmente; si no hay titulares relevantes, limitate a los datos. " +
  "Escribí exactamente tres párrafos cortos, separados por una línea en blanco, en prosa simple y directa, sin " +
  "introducción ni cierre de relleno: " +
  "(1) Panorama: cómo cerró la rueda — dólar, acciones, bonos y riesgo país, con las cifras más relevantes y qué " +
  "sectores o activos se destacaron (3 a 4 oraciones). " +
  "(2) Los 2 o 3 hechos que explican el día (los que elegiste al pensar antes de escribir): desarrollá cada uno — " +
  "qué pasó, por qué pasó y cómo se notó en los precios (5 a 7 oraciones en total). " +
  "(3) Cierre con lo que tenga más sentido según el día: contexto internacional si influyó en la rueda local, o " +
  "qué conviene mirar en los próximos días (2 a 3 oraciones). " +
  "Entre 200 y 240 palabras en total — desarrollá bien cada idea, pero sin relleno ni frases vacías.";

/**
 * Mismas fuentes y mismas reglas anti-invención que `SISTEMA_PUBLICO` — la
 * diferencia es el destinatario: acá es una nota de trabajo interna para un
 * analista (no para difundir), así que puede ser más técnica, más directa
 * marcando riesgos/oportunidades, y cerrar con una lectura/toma de posición
 * en vez de quedarse solo en "qué pasó".
 */
const SISTEMA_INTERNO =
  "Sos un analista de mercados argentino redactando una nota interna de trabajo (uso propio, no para publicar) " +
  "a partir del cierre de rueda de hoy. Español rioplatense, técnico pero directo — podés dar por sentado que " +
  "quien lee sabe de mercados, así que no hace falta explicar conceptos básicos. Sin markdown, sin listas, sin " +
  "tablas, sin subtítulos de sección. Tenés dos fuentes: los DATOS de cierre (números de acciones, bonos, " +
  "letras, caución, dólar, macro) y los TITULARES DE PRENSA publicados el día del cierre, ordenados por " +
  "relevancia (los marcados [cubierto por N medios] dominaron la jornada). " +
  "Antes de escribir, pensá en silencio: de todos los datos y titulares, ¿cuáles son los 2 o 3 hechos que de " +
  "verdad explican el resultado de la rueda, y qué implican para los próximos días? Cruzá cada titular candidato " +
  "con los datos — un hecho solo entra si se nota en los precios. Descartá ruido y movimiento de rutina. " +
  "Reglas: usá SOLO los titulares del día provistos, nunca inventes cifras ni hechos ni uses conocimiento previo " +
  "tuyo; si un titular contradice a los datos, prevalecen los datos; no atribuyas causalidad más fuerte que la " +
  "que sugieren los titulares; no cites medios ni copies titulares textualmente; si no hay titulares relevantes, " +
  "limitate a los datos. " +
  "Esto va en una nota de una sola página con espacio fijo para el texto — ni se corte de golpe por quedarse " +
  "corto, ni se pase de largo: usá el espacio a pleno, con ideas bien desarrolladas, no de relleno. " +
  "Escribí exactamente tres párrafos cortos, separados por una línea en blanco, en prosa técnica y directa, sin " +
  "introducción ni cierre de relleno: " +
  "(1) Lectura rápida de la rueda — dólar, acciones, bonos y riesgo país, con las cifras más relevantes (3 a 4 " +
  "oraciones). " +
  "(2) Los 2 o 3 hechos que explican el día: qué pasó, por qué, y qué riesgo u oportunidad concreta deja abierto " +
  "para quien sigue estos activos de cerca (4 a 6 oraciones en total). " +
  "(3) Cierre con una lectura hacia adelante: qué variable conviene vigilar en los próximos días y por qué, con " +
  "una posición clara (no ambigua) sobre el sesgo del mercado (2 a 3 oraciones). " +
  "Entre 190 y 220 palabras en total, nunca más de 230 — contalas antes de responder. Cada oración tiene que " +
  "aportar, sin relleno ni frases vacías.";

/**
 * Recorta al límite sin cortar una oración a la mitad — en el último punto
 * adentro del tope, o si no hay uno razonablemente cerca, en la última
 * palabra completa. La usa `reportePrivado.tsx` para que la nota interna
 * entre siempre en una sola página: mide el PDF generado de verdad contra
 * el espacio disponible y, si no entra, va probando acá con topes cada vez
 * más chicos hasta que entre — esto no decide por sí solo cuánto hace falta
 * recortar, solo sabe cortar prolijo una vez que se lo piden.
 */
export function limitarTexto(texto: string, maxCaracteres: number): string {
  if (texto.length <= maxCaracteres) return texto;

  const recortado = texto.slice(0, maxCaracteres);
  const ultimoPunto = recortado.lastIndexOf(". ");
  if (ultimoPunto > maxCaracteres * 0.5) return recortado.slice(0, ultimoPunto + 1);

  const ultimoEspacio = recortado.lastIndexOf(" ");
  return `${(ultimoEspacio > 0 ? recortado.slice(0, ultimoEspacio) : recortado).trimEnd()}…`;
}

function limpiar(texto: string): string {
  // Marcas de cita que dejan los modelos al buscar: 【2†L6-L10】 o [1], [2, 3].
  return texto
    .replace(/【[^】]*】/g, "")
    .replace(/\[\d+(?:\s*,\s*\d+)*\]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

interface GeminiBloque {
  text?: unknown;
  content?: unknown;
}

/** Junta el texto de la respuesta sin depender de una forma exacta: recorre el JSON y toma los `text` del/los pasos de salida del modelo. */
function textoDeGemini(json: unknown): string {
  const partes: string[] = [];

  const recorrer = (nodo: unknown, dentroDeSalida: boolean) => {
    if (Array.isArray(nodo)) return nodo.forEach((n) => recorrer(n, dentroDeSalida));
    if (!nodo || typeof nodo !== "object") return;

    const obj = nodo as Record<string, unknown> & GeminiBloque;
    const tipo = typeof obj.type === "string" ? obj.type : "";
    const esSalida = dentroDeSalida || tipo === "model_output";

    if (esSalida && typeof obj.text === "string") partes.push(obj.text);
    for (const [clave, valor] of Object.entries(obj)) {
      if (clave === "annotations" || clave === "google_search_result") continue;
      recorrer(valor, esSalida);
    }
  };

  recorrer(json, false);

  // Si la forma fuera la clásica de generateContent (candidates[].content.parts[].text):
  if (partes.length === 0) {
    const candidatos = (json as { candidates?: { content?: { parts?: { text?: string }[] } }[] })?.candidates;
    for (const parte of candidatos?.[0]?.content?.parts ?? []) if (parte.text) partes.push(parte.text);
  }

  return partes.join("").trim();
}

async function pedirGemini(
  datos: DatosReporte,
  titulares: Titular[],
  modelo: string,
  timeoutMs: number,
  sistema: string,
): Promise<ResumenIA> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Falta GEMINI_API_KEY");

  const response = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      model: modelo,
      input: `${sistema}

DATOS DE LA RUEDA:
${armarDatos(datos, titulares)}`,
    }),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Gemini respondió ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }

  const texto = limpiar(textoDeGemini(await response.json()));
  if (!texto) throw new Error("Gemini devolvió una respuesta vacía");

  const fuentes = [...new Set(titulares.map((t) => t.medio).filter(Boolean))].slice(0, 8);
  return { texto, modelo, titulares: titulares.length, fuentes };
}

/**
 * Best-effort: nunca tira. Trae titulares de prensa (Google Noticias) y le
 * pide a Gemini un mini informe a partir de los datos de cierre más esas
 * noticias — Gemini no busca por su cuenta: la búsqueda integrada da 429 en
 * el plan gratuito, así que el contexto extra lo trae el servidor. Sin clave
 * o si falla, devuelve null y el PDF se arma sin esta sección.
 */
export async function getResumenIA(datos: DatosReporte, estilo: "publico" | "interno" = "publico"): Promise<ResumenIA | null> {
  if (!process.env.GEMINI_API_KEY) return null;

  const titulares = await getTitulares(datos.fechaCierre, temasDinamicos(datos));
  const sistema = estilo === "interno" ? SISTEMA_INTERNO : SISTEMA_PUBLICO;

  for (const { modelo, timeoutMs } of MODELOS) {
    try {
      return await pedirGemini(datos, titulares, modelo, timeoutMs, sistema);
    } catch (cause) {
      console.error(`[reporte-cierre:resumen-ia] ${modelo} falló:`, cause);
    }
  }

  return null;
}
