import { agruparPorHecho, type Titular } from "@/lib/reportes/noticias";
import { getNoticiasSemana } from "@/lib/noticias/googleNews";
import { detectarTickers, type TickerDetectado } from "@/lib/noticias/newsParser";
import { clasificarSentimiento, calcularDistribucionSentimiento, type Sentimiento, type DistribucionSentimiento } from "@/lib/noticias/sentimiento";
import { temaDe, type TemaId } from "@/lib/noticias/temas";

type TemaReal = Exclude<TemaId, "todos">;

export interface GrupoNoticia {
  representante: Titular;
  /** Todos los titulares que componen el hecho, representante incluido — lo que ve el drawer de cobertura comparada. */
  fuentes: Titular[];
  tema: TemaReal | null;
  tickers: TickerDetectado[];
  sentimiento: Sentimiento;
}

export interface FeedNoticias {
  /** Todos los hechos, orden cronológico (más nuevo primero) — incluye el destacado. */
  grupos: GrupoNoticia[];
  /** Índice en `grupos` del hecho con más medios — se muestra aparte como "Hecho Destacado", no se repite en el stream. */
  indiceDestacado: number | null;
  distribucionSentimiento: DistribucionSentimiento;
  temaDominante: { tema: TemaReal; cantidad: number; segundo: { tema: TemaReal; cantidad: number } | null } | null;
  mediosActivos: { medio: string; cantidad: number }[];
}

function construirGrupo(titulares: Titular[]): GrupoNoticia {
  const [representante] = titulares;
  const texto = titulares.map((t) => t.titulo).join(" ");
  return {
    representante,
    fuentes: titulares,
    tema: temaDe(representante.titulo),
    tickers: detectarTickers(texto),
    sentimiento: clasificarSentimiento(representante.titulo),
  };
}

function calcularTemaDominante(grupos: GrupoNoticia[]): FeedNoticias["temaDominante"] {
  const conteo = new Map<TemaReal, number>();
  for (const grupo of grupos) {
    if (!grupo.tema) continue;
    conteo.set(grupo.tema, (conteo.get(grupo.tema) ?? 0) + 1);
  }
  const ordenados = [...conteo.entries()].sort((a, b) => b[1] - a[1]);
  if (ordenados.length === 0) return null;
  const [tema, cantidad] = ordenados[0];
  const segundo = ordenados[1] ? { tema: ordenados[1][0], cantidad: ordenados[1][1] } : null;
  return { tema, cantidad, segundo };
}

function calcularMediosActivos(titulares: Titular[]): { medio: string; cantidad: number }[] {
  const conteo = new Map<string, number>();
  for (const titular of titulares) {
    if (!titular.medio) continue;
    conteo.set(titular.medio, (conteo.get(titular.medio) ?? 0) + 1);
  }
  return [...conteo.entries()]
    .map(([medio, cantidad]) => ({ medio, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 6);
}

export async function getFeedNoticias(): Promise<FeedNoticias> {
  const titulares = await getNoticiasSemana();

  const gruposCrudos = agruparPorHecho(titulares);
  const grupos = gruposCrudos
    .map(construirGrupo)
    .sort((a, b) => b.representante.fecha.getTime() - a.representante.fecha.getTime());

  let indiceDestacado: number | null = null;
  grupos.forEach((grupo, i) => {
    if (indiceDestacado === null || grupo.fuentes.length > grupos[indiceDestacado].fuentes.length) indiceDestacado = i;
  });

  return {
    grupos,
    indiceDestacado,
    distribucionSentimiento: calcularDistribucionSentimiento(grupos.map((g) => g.representante.titulo)),
    temaDominante: calcularTemaDominante(grupos),
    mediosActivos: calcularMediosActivos(titulares),
  };
}
