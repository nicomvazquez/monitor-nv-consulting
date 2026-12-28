"use client";

import { useMemo, useState } from "react";
import { Star } from "@phosphor-icons/react/dist/ssr";
import { useFavoritos } from "@/lib/useFavoritos";
import { calcularProxyPanelLider } from "@/lib/iol/equityAnalytics";
import { sectorDe, SECTORES_CEDEARS } from "@/lib/iol/sectoresCedears";
import type { Moneda } from "@/lib/iol/moneda";
import type { AccionCompleta } from "@/lib/iol/types";
import type { FilaCotizacion } from "@/lib/types";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { MarketPulseFranja } from "./MarketPulseFranja";
import { ScreenerAcciones } from "./ScreenerAcciones";
import { DrawerAccion } from "./DrawerAccion";
import type { TabUniverso } from "./ScreenerToolbar";

type Universo = "top20" | "general" | "favoritas";

const NOMBRE_UNIVERSO: Record<Universo, string> = {
  top20: "20 más operados",
  general: "General",
  favoritas: "Favoritas",
};

/**
 * Orquestador de los 4 niveles de `/acciones-internacionales`, paralelo a
 * `PanelAccionesArgentinas` pero sobre el universo de CEDEARs: mismos
 * componentes de screener/drawer, solo cambian las etiquetas, el diccionario
 * de sectores (empresas de EE.UU., no BYMA local) y el índice de referencia
 * (S&amp;P 500 en vez de Merval). No hay pestaña de "ADRs/Arbitraje" acá —
 * este panel ya ES el universo de instrumentos que arbitran contra el
 * exterior, a diferencia de `/acciones-argentinas`.
 */
export function PanelAccionesInternacionales({
  top20,
  general,
  mercadoAbierto,
  ccl,
  indice,
  historicoIndice,
  fallidos,
}: {
  top20: AccionCompleta[];
  general: AccionCompleta[];
  mercadoAbierto: boolean;
  ccl: number | null;
  indice: FilaCotizacion | null;
  historicoIndice: PuntoHistoricoBcra[];
  fallidos: string[];
}) {
  const [universo, setUniverso] = useState<Universo>("top20");
  const [moneda, setMoneda] = useState<Moneda>("ARS");
  const [simboloSeleccionado, setSimboloSeleccionado] = useState<string | null>(null);
  const { favoritos, esFavorito, alternar } = useFavoritos("acciones-internacionales");

  const todas = useMemo(() => [...top20, ...general], [top20, general]);

  const datosUniverso = useMemo(() => {
    if (universo === "top20") return top20;
    if (universo === "general") return general;
    return todas.filter((accion) => favoritos.has(accion.simbolo));
  }, [universo, top20, general, todas, favoritos]);

  const proxyTop20 = useMemo(() => calcularProxyPanelLider(top20), [top20]);

  const tabs: TabUniverso[] = useMemo(
    () => [
      { id: "top20", etiqueta: "20 más operados", cantidad: top20.length },
      { id: "general", etiqueta: "General", cantidad: general.length },
      { id: "favoritas", etiqueta: "★ Favoritas", cantidad: favoritos.size },
    ],
    [top20.length, general.length, favoritos.size],
  );

  const accionSeleccionada = useMemo(
    () => (simboloSeleccionado ? (todas.find((accion) => accion.simbolo === simboloSeleccionado) ?? null) : null),
    [simboloSeleccionado, todas],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground sm:text-2xl">Acciones internacionales</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            CEDEARs operados en BYMA: pulso de mercado, screener con filtros y el detalle técnico de cada papel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
              mercadoAbierto ? "border-emerald-400/25 bg-emerald-400/15 text-emerald-400" : "border-border bg-white/5 text-muted-foreground"
            }`}
          >
            <span className={`size-1.5 rounded-full ${mercadoAbierto ? "bg-emerald-400" : "bg-muted-foreground"}`} aria-hidden="true" />
            {mercadoAbierto ? "Rueda abierta" : "Mercado cerrado · último cierre"}
          </span>

          <div className="inline-flex rounded-lg border border-border bg-card/40 p-1">
            <button
              type="button"
              onClick={() => setMoneda("ARS")}
              className={`min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors ${moneda === "ARS" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
            >
              ARS
            </button>
            <button
              type="button"
              onClick={() => setMoneda("USD_CCL")}
              disabled={!ccl}
              title={!ccl ? "No hay cotización de dólar CCL disponible en este momento" : "Convertido al dólar contado con liquidación"}
              className={`min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors ${
                !ccl ? "cursor-not-allowed text-muted-foreground/30" : moneda === "USD_CCL" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              USD CCL
            </button>
          </div>

          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" title="Papeles en tu watchlist">
            <Star size={14} weight="fill" className="text-amber-400" aria-hidden="true" />
            {favoritos.size}
          </span>
        </div>
      </div>

      {fallidos.length > 0 && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300 max-sm:px-2.5 max-sm:py-2">
          No se pudo cargar {fallidos.join(" ni el ")}. Probá recargar la página en unos minutos
          {fallidos.length < 2 ? " — el otro dato sí se cargó bien" : ""}.
        </p>
      )}

      <MarketPulseFranja
        universo={datosUniverso}
        nombreUniverso={NOMBRE_UNIVERSO[universo]}
        nombreIndice="S&P 500"
        monedaNativaIndice="USD"
        indice={indice}
        historicoIndice={historicoIndice}
        etiquetaProxy="20 más operados (prom. ponderado)"
        proxy={proxyTop20}
        moneda={moneda}
        ccl={ccl}
        onSeleccionarSimbolo={setSimboloSeleccionado}
      />

      <ScreenerAcciones
        tabs={tabs}
        universo={universo}
        onCambiarUniverso={(id) => setUniverso(id as Universo)}
        datosUniverso={datosUniverso}
        sectores={SECTORES_CEDEARS}
        sectorDe={sectorDe}
        nombreArchivoCsv="acciones-internacionales"
        moneda={moneda}
        ccl={ccl}
        favoritos={favoritos}
        onAlternarFavorito={alternar}
        onAbrirDetalle={(accion) => setSimboloSeleccionado(accion.simbolo)}
      />

      <DrawerAccion
        accion={accionSeleccionada}
        onClose={() => setSimboloSeleccionado(null)}
        favorito={accionSeleccionada ? esFavorito(accionSeleccionada.simbolo) : false}
        onAlternarFavorito={alternar}
        moneda={moneda}
        ccl={ccl}
        mercadoAbierto={mercadoAbierto}
        sectorDe={sectorDe}
        rutaHistorico="/api/acciones-internacionales/historico"
        rutaFundamentals="/acciones-internacionales"
      />
    </div>
  );
}
