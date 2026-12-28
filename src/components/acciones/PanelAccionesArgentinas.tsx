"use client";

import { useMemo, useState } from "react";
import { Star } from "@phosphor-icons/react/dist/ssr";
import { useFavoritos } from "@/lib/useFavoritos";
import { calcularProxyPanelLider } from "@/lib/iol/equityAnalytics";
import { sectorDe, SECTORES_BYMA } from "@/lib/iol/sectoresByma";
import type { Moneda } from "@/lib/iol/moneda";
import type { AccionCompleta } from "@/lib/iol/types";
import type { FilaCotizacion } from "@/lib/types";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { MarketPulseFranja } from "./MarketPulseFranja";
import { ScreenerAcciones } from "./ScreenerAcciones";
import { DrawerAccion } from "./DrawerAccion";
import type { TabUniverso } from "./ScreenerToolbar";

type Universo = "lider" | "general" | "favoritas" | "adr";

const NOMBRE_UNIVERSO: Record<Universo, string> = {
  lider: "Panel Líder",
  general: "Panel General",
  favoritas: "Favoritas",
  adr: "ADRs",
};

/**
 * Orquestador de los 4 niveles de `/acciones-argentinas`: header operativo,
 * franja de pulso de mercado, screener (toolbar + tabla) y drawer de
 * detalle. Vive como un único componente de cliente porque la moneda
 * elegida, el panel activo (`universo`) y los favoritos son estado
 * compartido entre la franja de pulso y el screener — si cada uno viviera
 * en su propio componente, ese estado se duplicaría o habría que subirlo
 * igual hasta acá.
 */
export function PanelAccionesArgentinas({
  lider,
  general,
  mercadoAbierto,
  ccl,
  merval,
  historicoMerval,
  fallidos,
}: {
  lider: AccionCompleta[];
  general: AccionCompleta[];
  mercadoAbierto: boolean;
  ccl: number | null;
  merval: FilaCotizacion | null;
  historicoMerval: PuntoHistoricoBcra[];
  fallidos: string[];
}) {
  const [universo, setUniverso] = useState<Universo>("lider");
  const [moneda, setMoneda] = useState<Moneda>("ARS");
  const [simboloSeleccionado, setSimboloSeleccionado] = useState<string | null>(null);
  const { favoritos, esFavorito, alternar } = useFavoritos("acciones-argentinas");

  const todas = useMemo(() => [...lider, ...general], [lider, general]);

  const datosUniverso = useMemo(() => {
    if (universo === "lider") return lider;
    if (universo === "general") return general;
    if (universo === "favoritas") return todas.filter((accion) => favoritos.has(accion.simbolo));
    return [];
  }, [universo, lider, general, todas, favoritos]);

  const proxyPanelLider = useMemo(() => calcularProxyPanelLider(lider), [lider]);

  const tabs: TabUniverso[] = useMemo(
    () => [
      { id: "lider", etiqueta: "Panel Líder", cantidad: lider.length },
      { id: "general", etiqueta: "Panel General", cantidad: general.length },
      { id: "favoritas", etiqueta: "★ Favoritas", cantidad: favoritos.size },
      {
        id: "adr",
        etiqueta: "ADRs / Arbitraje",
        deshabilitado: true,
        titulo: "Todavía no hay un feed de ADRs conectado en la app — queda preparado para cuando se agregue",
      },
    ],
    [lider.length, general.length, favoritos.size],
  );

  const accionSeleccionada = useMemo(
    () => (simboloSeleccionado ? (todas.find((accion) => accion.simbolo === simboloSeleccionado) ?? null) : null),
    [simboloSeleccionado, todas],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground sm:text-2xl">Acciones argentinas</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Panel Líder y Panel General de BYMA: pulso de mercado, screener con filtros y el detalle técnico de cada papel.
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
          {fallidos.length < 2 ? " — el otro panel sí se cargó bien" : ""}.
        </p>
      )}

      <MarketPulseFranja
        universo={datosUniverso}
        nombreUniverso={NOMBRE_UNIVERSO[universo]}
        nombreIndice="S&P Merval"
        monedaNativaIndice="ARS"
        indice={merval}
        historicoIndice={historicoMerval}
        etiquetaProxy="Panel Líder (prom. ponderado)"
        proxy={proxyPanelLider}
        moneda={moneda}
        ccl={ccl}
        onSeleccionarSimbolo={setSimboloSeleccionado}
      />

      <ScreenerAcciones
        tabs={tabs}
        universo={universo}
        onCambiarUniverso={(id) => setUniverso(id as Universo)}
        datosUniverso={datosUniverso}
        sectores={SECTORES_BYMA}
        sectorDe={sectorDe}
        universoInformativo={{
          id: "adr",
          contenido: (
            <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border/60 px-3 py-10 text-center">
              <p className="text-sm font-medium text-foreground">ADRs / Arbitraje CCL implícito</p>
              <p className="max-w-md text-xs text-muted-foreground">
                Todavía no hay un feed de ADRs conectado en la app. Cuando se agregue, esta pestaña va a mostrar cada ADR junto a su acción local y
                el CCL implícito entre ambos — la lógica de conversión ya está lista en <code className="font-mono">lib/iol/moneda.ts</code>.
              </p>
            </div>
          ),
        }}
        nombreArchivoCsv="acciones-argentinas"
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
        rutaHistorico="/api/acciones-argentinas/historico"
        rutaFundamentals="/acciones-argentinas"
      />
    </div>
  );
}
