"use client";

import { useMemo, useState } from "react";
import { Newspaper, Terminal, BookOpenText } from "@phosphor-icons/react/dist/ssr";
import { TEMAS, type TemaId } from "@/lib/noticias/temas";
import type { FeedNoticias, GrupoNoticia } from "@/lib/noticias/datos";
import type { Titular } from "@/lib/reportes/noticias";
import { HeroPulsoNoticias } from "./HeroPulsoNoticias";
import { TarjetaNoticiaDestacada } from "./TarjetaNoticiaDestacada";
import { TarjetaNoticia } from "./TarjetaNoticia";
import { FilaNoticiaTerminal } from "./FilaNoticiaTerminal";
import { CoverageCompareDrawer } from "./CoverageCompareDrawer";
import { WatchlistNoticias } from "./WatchlistNoticias";
import { MediosActivosNoticias } from "./MediosActivosNoticias";
import { GuiaDidacticaNoticias } from "./GuiaDidacticaNoticias";

const UMBRAL_MUY_CUBIERTA = 3;

const sinAcentos = (texto: string) => texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const formateadorDia = new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Argentina/Buenos_Aires" });
const claveDia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
const formateadorRelativo = new Intl.RelativeTimeFormat("es-AR", { numeric: "auto" });

function fechaRelativa(fecha: Date, ahora: Date): string {
  const diffMs = fecha.getTime() - ahora.getTime();
  if (Math.abs(diffMs) < 60_000) return "hace instantes";
  const diffMin = Math.round(diffMs / 60_000);
  if (Math.abs(diffMin) < 60) return formateadorRelativo.format(diffMin, "minute");
  const diffHoras = Math.round(diffMs / 3_600_000);
  if (Math.abs(diffHoras) < 24) return formateadorRelativo.format(diffHoras, "hour");
  const diffDias = Math.round(diffMs / 86_400_000);
  return formateadorRelativo.format(diffDias, "day");
}

const claseChip = (activo: boolean) =>
  `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors sm:min-h-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
    activo ? "border-accent bg-accent/15 text-accent" : "border-border/60 text-muted-foreground hover:border-accent/50 hover:text-foreground"
  }`;

const claseCampo =
  "min-h-11 w-full rounded-xl border border-border/60 bg-card/40 shadow-sm shadow-black/40 bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-9";

type Vista = "editorial" | "terminal";

export function FeedNoticiasController({ datos }: { datos: FeedNoticias }) {
  const [busqueda, setBusqueda] = useState("");
  const [tema, setTema] = useState<TemaId>("todos");
  const [medio, setMedio] = useState("todos");
  const [soloMuyCubiertas, setSoloMuyCubiertas] = useState(false);
  const [vista, setVista] = useState<Vista>("editorial");
  const [guiaActiva, setGuiaActiva] = useState(true);
  const [drawerGrupo, setDrawerGrupo] = useState<GrupoNoticia | null>(null);

  const { grupos, indiceDestacado, temaDominante, distribucionSentimiento, mediosActivos } = datos;
  const todosLosTitulares: Titular[] = useMemo(() => grupos.flatMap((g) => g.fuentes), [grupos]);

  const mediosDisponibles = useMemo(
    () => [...new Set(grupos.map((g) => g.representante.medio).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")),
    [grupos],
  );

  const conteoPorTema = useMemo(() => {
    const conteo: Partial<Record<TemaId, number>> = {};
    for (const g of grupos) if (g.tema) conteo[g.tema] = (conteo[g.tema] ?? 0) + 1;
    return conteo;
  }, [grupos]);

  const filtradas = useMemo(() => {
    const q = sinAcentos(busqueda.trim());
    return grupos.filter((g) => {
      const r = g.representante;
      const textoTickers = g.tickers.map((t) => t.etiqueta).join(" ");
      return (
        (tema === "todos" || g.tema === tema) &&
        (medio === "todos" || r.medio === medio) &&
        (!soloMuyCubiertas || g.fuentes.length >= UMBRAL_MUY_CUBIERTA) &&
        (q === "" || sinAcentos(`${r.titulo} ${r.medio} ${textoTickers}`).includes(q))
      );
    });
  }, [grupos, busqueda, tema, medio, soloMuyCubiertas]);

  const hayFiltros = busqueda !== "" || tema !== "todos" || medio !== "todos" || soloMuyCubiertas;

  const grupoDestacado = indiceDestacado !== null ? grupos[indiceDestacado] : null;
  const destacadoVisible = grupoDestacado && filtradas.includes(grupoDestacado) ? grupoDestacado : null;
  const stream = destacadoVisible ? filtradas.filter((g) => g !== destacadoVisible) : filtradas;

  const porDia = useMemo(() => {
    const mapa = new Map<string, GrupoNoticia[]>();
    for (const g of stream) {
      const clave = claveDia.format(g.representante.fecha);
      mapa.set(clave, [...(mapa.get(clave) ?? []), g]);
    }
    return [...mapa.entries()];
  }, [stream]);

  const limpiar = () => {
    setBusqueda("");
    setTema("todos");
    setMedio("todos");
    setSoloMuyCubiertas(false);
  };

  // `new Date()` sin argumentos no dispara la regla de pureza de React (a diferencia de `Date.now()`).
  const ahora = new Date();
  const hoyClave = claveDia.format(ahora);
  const ayerClave = claveDia.format(new Date(ahora.getTime() - 86_400_000));
  const tituloDia = (clave: string, fecha: Date) => {
    if (clave === hoyClave) return "Hoy";
    if (clave === ayerClave) return "Ayer";
    return formateadorDia.format(fecha);
  };

  return (
    <div className="flex flex-col gap-4">
      <HeroPulsoNoticias datos={{ grupos, indiceDestacado, temaDominante, distribucionSentimiento, mediosActivos }} />

      {/* Nivel 2: filtros compactos de alta densidad */}
      <div className="flex flex-col gap-3 rounded-xl border border-border/50 bg-card/30 p-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por palabra, medio o ticker (AL30, BTC, YPF…)"
              className={claseCampo}
              aria-label="Buscar noticias"
            />
          </div>
          <select value={medio} onChange={(e) => setMedio(e.target.value)} className={`${claseCampo} sm:w-48`} aria-label="Filtrar por medio">
            <option value="todos">Todos los medios</option>
            {mediosDisponibles.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={tema === "todos"} onClick={() => setTema("todos")} className={claseChip(tema === "todos")}>
            Todos
          </button>
          {TEMAS.map((t) => (
            <button key={t.id} type="button" aria-pressed={tema === t.id} onClick={() => setTema(t.id)} className={claseChip(tema === t.id)}>
              {t.nombre} <span className="text-[0.65rem] opacity-70">{conteoPorTema[t.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/40 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={soloMuyCubiertas} onClick={() => setSoloMuyCubiertas((v) => !v)} className={claseChip(soloMuyCubiertas)}>
              Solo hechos muy cubiertos ({UMBRAL_MUY_CUBIERTA}+ medios)
            </button>
            <span className="text-xs text-muted-foreground">{grupos.length} hechos detectados</span>
            {hayFiltros && (
              <button type="button" onClick={limpiar} className="text-xs font-medium text-accent underline-offset-4 hover:underline">
                Limpiar filtros
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={guiaActiva}
              onClick={() => setGuiaActiva((v) => !v)}
              className={claseChip(guiaActiva)}
              title="Mostrar/ocultar la guía didáctica"
            >
              <BookOpenText size={13} weight="bold" aria-hidden="true" />
              Guía didáctica
            </button>
            <div className="inline-flex gap-1 rounded-full border border-border/60 bg-card/40 p-0.5">
              <button
                type="button"
                aria-pressed={vista === "editorial"}
                onClick={() => setVista("editorial")}
                className={`inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 text-[0.7rem] font-medium transition-colors sm:min-h-7 ${vista === "editorial" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Newspaper size={13} weight="bold" aria-hidden="true" />
                Editorial
              </button>
              <button
                type="button"
                aria-pressed={vista === "terminal"}
                onClick={() => setVista("terminal")}
                className={`inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 text-[0.7rem] font-medium transition-colors sm:min-h-7 ${vista === "terminal" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Terminal size={13} weight="bold" aria-hidden="true" />
                Terminal
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Nivel 3: 72% feed / 28% contexto */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2.6fr_1fr]">
        <div className="flex flex-col gap-4">
          {destacadoVisible && <TarjetaNoticiaDestacada grupo={destacadoVisible} onVerCobertura={() => setDrawerGrupo(destacadoVisible)} />}

          {filtradas.length === 0 ? (
            <div className="flex flex-col items-start gap-2 rounded-xl border border-border/50 bg-card/30 px-4 py-6">
              <p className="text-sm text-muted-foreground">No hay noticias con esos filtros.</p>
              {hayFiltros && (
                <button type="button" onClick={limpiar} className="text-xs font-medium text-accent underline-offset-4 hover:underline">
                  Limpiar filtros
                </button>
              )}
            </div>
          ) : vista === "editorial" ? (
            <div className="flex flex-col gap-5">
              {porDia.map(([dia, items]) => (
                <section key={dia} className="flex flex-col gap-2.5">
                  <h2 className="text-xs font-semibold tracking-wider text-accent uppercase">{tituloDia(dia, items[0].representante.fecha)}</h2>
                  <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {items.map((g) => (
                      <TarjetaNoticia key={g.representante.titulo} grupo={g} fechaRelativa={fechaRelativa(g.representante.fecha, ahora)} onVerCobertura={() => setDrawerGrupo(g)} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {porDia.map(([dia, items]) => (
                <section key={dia} className="flex flex-col gap-1.5">
                  <h2 className="text-xs font-semibold tracking-wider text-accent uppercase">{tituloDia(dia, items[0].representante.fecha)}</h2>
                  <ul className="overflow-hidden rounded-lg border border-border/40">
                    {items.map((g) => (
                      <FilaNoticiaTerminal key={g.representante.titulo} grupo={g} onVerCobertura={() => setDrawerGrupo(g)} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <WatchlistNoticias titulares={todosLosTitulares} />
          <MediosActivosNoticias medios={mediosActivos} />
          {guiaActiva && <GuiaDidacticaNoticias />}
        </div>
      </div>

      <CoverageCompareDrawer grupo={drawerGrupo} onClose={() => setDrawerGrupo(null)} />
    </div>
  );
}
