"use client";

import { useEffect, useMemo, useState } from "react";
import { ScreenerToolbarCripto } from "@/components/cryptos/ScreenerToolbarCripto";
import { TablaScreenerCripto } from "@/components/cryptos/TablaScreenerCripto";
import { PanelTokenomicsDidactico } from "@/components/cryptos/PanelTokenomicsDidactico";
import { DrawerCripto } from "@/components/cripto/DrawerCripto";
import { BINANCE_WS_URL, CRYPTOS_SIMBOLOS } from "@/lib/binance/config";
import type { BinanceTickerStreamMessage } from "@/lib/binance/types";
import { useFavoritos } from "@/lib/useFavoritos";
import {
  filasPorBusqueda,
  filasPorCategoria,
  generarCsvCripto,
  ordenarFilasCripto,
  type ColumnaOrdenCripto,
  type ConfigOrdenCripto,
  type FiltroCategoriaScreener,
  type FilaScreenerCripto,
  type VistaScreenerCripto,
} from "@/lib/cripto/screenerAnalytics";

const RECONEXION_MS = 3000;
const streams = CRYPTOS_SIMBOLOS.map((simbolo) => `${simbolo.toLowerCase()}usdt@ticker`).join("/");
const wsUrl = `${BINANCE_WS_URL}?streams=${streams}`;

/** Nivel 3+4 del screener de `/criptomonedas`: estado de vista/búsqueda/filtro/orden/favoritas + merge de precio en vivo (WebSocket) sobre las filas que ya trae el servidor con todo lo demás (TVL/fees/técnicos/etc., que no cambian segundo a segundo). */
export function ScreenerCriptoController({ filasIniciales }: { filasIniciales: FilaScreenerCripto[] }) {
  const [filas, setFilas] = useState(filasIniciales);
  const [vista, setVista] = useState<VistaScreenerCripto>("onchain");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<FiltroCategoriaScreener>("Top100");
  const [soloFavoritas, setSoloFavoritas] = useState(false);
  const [config, setConfig] = useState<ConfigOrdenCripto>({ columna: "marketCap", direccion: "desc" });
  const [simboloSeleccionado, setSimboloSeleccionado] = useState<string | null>(null);
  const { favoritos, alternar } = useFavoritos("cripto");

  useEffect(() => {
    let socket: WebSocket | null = null;
    let reintento: ReturnType<typeof setTimeout> | null = null;
    let desmontado = false;

    function conectar() {
      socket = new WebSocket(wsUrl);
      socket.onmessage = (event) => {
        const { data } = JSON.parse(event.data) as BinanceTickerStreamMessage;
        const simbolo = data.s.replace("USDT", "");
        setFilas((prev) => prev.map((fila) => (fila.simbolo === simbolo ? { ...fila, precioUsd: Number(data.c), variacion24hPct: Number(data.P), volumen24hUsd: Number(data.q) } : fila)));
      };
      socket.onerror = () => socket?.close();
      socket.onclose = () => {
        if (!desmontado) reintento = setTimeout(conectar, RECONEXION_MS);
      };
    }

    conectar();
    return () => {
      desmontado = true;
      if (reintento) clearTimeout(reintento);
      socket?.close();
    };
  }, []);

  const filasFiltradas = useMemo(() => {
    const porCategoria = filasPorCategoria(filas, filtro, favoritos);
    const porFavoritas = soloFavoritas ? porCategoria.filter((f) => favoritos.has(f.simbolo)) : porCategoria;
    return filasPorBusqueda(porFavoritas, busqueda);
  }, [filas, filtro, soloFavoritas, favoritos, busqueda]);

  const filasOrdenadas = useMemo(() => ordenarFilasCripto(filasFiltradas, config), [filasFiltradas, config]);

  // Se deriva de `filas` (no se congela la fila al hacer click) para que el precio en vivo del WebSocket siga actualizando el drawer mientras está abierto.
  const filaSeleccionada = useMemo(() => filas.find((f) => f.simbolo === simboloSeleccionado) ?? null, [filas, simboloSeleccionado]);

  function ordenarPor(columna: ColumnaOrdenCripto) {
    setConfig((actual) => (actual.columna === columna ? { columna, direccion: actual.direccion === "asc" ? "desc" : "asc" } : { columna, direccion: "desc" }));
  }

  function exportarCsv() {
    const csv = generarCsvCripto(filasOrdenadas, vista);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `screener-cripto-${vista}-${new Date().toISOString().slice(0, 10)}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-4">
      <ScreenerToolbarCripto
        vista={vista}
        onCambiarVista={setVista}
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        filtro={filtro}
        onCambiarFiltro={setFiltro}
        soloFavoritas={soloFavoritas}
        onAlternarSoloFavoritas={() => setSoloFavoritas((actual) => !actual)}
        onExportarCsv={exportarCsv}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <TablaScreenerCripto
          filas={filasOrdenadas}
          vista={vista}
          config={config}
          onOrdenar={ordenarPor}
          favoritos={favoritos}
          onAlternarFavorito={alternar}
          onAbrirDetalle={(fila) => setSimboloSeleccionado(fila.simbolo)}
        />
        <PanelTokenomicsDidactico filas={filasOrdenadas} />
      </div>

      <DrawerCripto
        fila={filaSeleccionada}
        onClose={() => setSimboloSeleccionado(null)}
        favorito={filaSeleccionada ? favoritos.has(filaSeleccionada.simbolo) : false}
        onAlternarFavorito={alternar}
      />
    </div>
  );
}
