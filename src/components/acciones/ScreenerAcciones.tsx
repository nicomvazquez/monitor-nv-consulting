"use client";

import { useMemo, useState } from "react";
import { calcularGapApertura, calcularPosicionEnRango, generarCsvAcciones, ordenarAcciones, type ColumnaOrdenAccion, type ConfigOrdenAccion } from "@/lib/iol/equityAnalytics";
import type { Moneda } from "@/lib/iol/moneda";
import type { AccionCompleta } from "@/lib/iol/types";
import { ScreenerToolbar, type FiltroRapido, type TabUniverso, type VistaTabla } from "./ScreenerToolbar";
import { TablaScreenerAcciones } from "./TablaScreenerAcciones";

/** Percentil 75 de una lista de números — usado por el pill "Mayor actividad" (top cuartil de operaciones del universo activo). */
function percentil75(valores: number[]): number {
  if (valores.length === 0) return 0;
  const ordenado = [...valores].sort((a, b) => a - b);
  return ordenado[Math.min(Math.floor(ordenado.length * 0.75), ordenado.length - 1)];
}

function aplicarFiltrosRapidos(acciones: AccionCompleta[], filtros: Set<FiltroRapido>, umbralActividad: number): AccionCompleta[] {
  if (filtros.size === 0) return acciones;
  return acciones.filter((accion) => {
    if (filtros.has("con_puntas") && (!accion.puntas || accion.puntas.precioCompra == null || accion.puntas.precioVenta == null)) return false;
    if (filtros.has("con_actividad") && !accion.cantidadOperaciones) return false;
    if (filtros.has("gap_alcista")) {
      const gap = calcularGapApertura(accion.apertura, accion.ultimoCierre);
      if (gap == null || gap <= 0) return false;
    }
    if (filtros.has("cerca_maximo")) {
      const posicion = calcularPosicionEnRango(accion.ultimoPrecio, accion.minimo, accion.maximo);
      if (posicion == null || posicion < 0.9) return false;
    }
    if (filtros.has("mayor_actividad") && (accion.cantidadOperaciones || 0) < umbralActividad) return false;
    return true;
  });
}

/**
 * Niveles 3 y 4 juntos: la barra de herramientas y la tabla comparten el
 * mismo estado de filtrado/orden (y la exportación a CSV necesita
 * exactamente lo mismo que se ve en pantalla), así que viven en un único
 * componente en vez de duplicar ese estado en dos.
 */
export function ScreenerAcciones({
  tabs,
  universo,
  onCambiarUniverso,
  datosUniverso,
  sectores,
  sectorDe,
  universoInformativo,
  nombreArchivoCsv,
  moneda,
  ccl,
  favoritos,
  onAlternarFavorito,
  onAbrirDetalle,
}: {
  tabs: TabUniverso[];
  universo: string;
  onCambiarUniverso: (universo: string) => void;
  datosUniverso: AccionCompleta[];
  sectores: readonly string[];
  sectorDe: (simbolo: string) => string;
  /** Si `universo` coincide con un id acá, se muestra este contenido en vez de la tabla (ver la pestaña "adr" de `/acciones-argentinas`). */
  universoInformativo?: { id: string; contenido: React.ReactNode };
  nombreArchivoCsv: string;
  moneda: Moneda;
  ccl: number | null;
  favoritos: Set<string>;
  onAlternarFavorito: (simbolo: string) => void;
  onAbrirDetalle: (accion: AccionCompleta) => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [sector, setSector] = useState<string>("todos");
  const [filtrosActivos, setFiltrosActivos] = useState<Set<FiltroRapido>>(new Set());
  const [vista, setVista] = useState<VistaTabla>("operativa");
  const [configOrden, setConfigOrden] = useState<ConfigOrdenAccion>({ columna: "variacion", direccion: "desc" });

  function alternarFiltro(filtro: FiltroRapido) {
    setFiltrosActivos((previo) => {
      const siguiente = new Set(previo);
      if (siguiente.has(filtro)) siguiente.delete(filtro);
      else siguiente.add(filtro);
      return siguiente;
    });
  }

  function cambiarOrden(columna: ColumnaOrdenAccion) {
    setConfigOrden((previo) => (previo.columna === columna ? { columna, direccion: previo.direccion === "asc" ? "desc" : "asc" } : { columna, direccion: "desc" }));
  }

  const filasFiltradas = useMemo(() => {
    let resultado = datosUniverso;
    if (sector !== "todos") resultado = resultado.filter((accion) => sectorDe(accion.simbolo) === sector);
    if (busqueda.trim() !== "") {
      const termino = busqueda.trim().toLowerCase();
      resultado = resultado.filter((accion) => accion.simbolo.toLowerCase().includes(termino) || accion.descripcion.toLowerCase().includes(termino));
    }
    const umbralActividad = percentil75(datosUniverso.map((accion) => accion.cantidadOperaciones || 0));
    return aplicarFiltrosRapidos(resultado, filtrosActivos, umbralActividad);
  }, [datosUniverso, sector, sectorDe, busqueda, filtrosActivos]);

  const filasOrdenadas = useMemo(() => ordenarAcciones(filasFiltradas, configOrden), [filasFiltradas, configOrden]);

  function exportarCsv() {
    const csv = generarCsvAcciones(filasOrdenadas);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `${nombreArchivoCsv}-${universo}-${new Date().toISOString().slice(0, 10)}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-3">
      <ScreenerToolbar
        tabs={tabs}
        universo={universo}
        onCambiarUniverso={onCambiarUniverso}
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        sectores={sectores}
        sector={sector}
        onCambiarSector={setSector}
        filtrosActivos={filtrosActivos}
        onAlternarFiltro={alternarFiltro}
        vista={vista}
        onCambiarVista={setVista}
        onExportarCsv={exportarCsv}
      />

      {universoInformativo && universo === universoInformativo.id ? (
        universoInformativo.contenido
      ) : (
        <TablaScreenerAcciones
          filas={filasOrdenadas}
          configOrden={configOrden}
          onCambiarOrden={cambiarOrden}
          vista={vista}
          moneda={moneda}
          ccl={ccl}
          favoritos={favoritos}
          onAlternarFavorito={onAlternarFavorito}
          onAbrirDetalle={onAbrirDetalle}
        />
      )}
    </div>
  );
}
