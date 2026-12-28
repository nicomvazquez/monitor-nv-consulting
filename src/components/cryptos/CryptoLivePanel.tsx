"use client";

import { useEffect, useState } from "react";
import { CotizacionesTable } from "@/components/cotizaciones/CotizacionesTable";
import { BINANCE_WS_URL, CRYPTOS_SIMBOLOS } from "@/lib/binance/config";
import type { BinanceTickerStreamMessage } from "@/lib/binance/types";
import type { FilaCotizacion } from "@/lib/types";

const RECONEXION_MS = 3000;

const streams = CRYPTOS_SIMBOLOS.map((simbolo) => `${simbolo.toLowerCase()}usdt@ticker`).join("/");
const wsUrl = `${BINANCE_WS_URL}?streams=${streams}`;

/** Panel chico de la home: mismo formato que los demás paneles del muro (Panel Líder, CEDEARs, ...) — para la tabla completa con todas las columnas, ver `CriptoCompletaLivePanel` en `/criptomonedas`. */
export function CryptoLivePanel({ inicial }: { inicial: FilaCotizacion[] }) {
  const [items, setItems] = useState(inicial);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let reintento: ReturnType<typeof setTimeout> | null = null;
    let desmontado = false;

    function conectar() {
      socket = new WebSocket(wsUrl);

      socket.onmessage = (event) => {
        const { data } = JSON.parse(event.data) as BinanceTickerStreamMessage;
        const simbolo = data.s.replace("USDT", "");

        setItems((prev) =>
          prev.map((item) =>
            item.simbolo === simbolo
              ? {
                  ...item,
                  ultimoPrecio: Number(data.c),
                  variacionPorcentual: Number(data.P),
                  volumen: Number(data.q),
                }
              : item,
          ),
        );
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

  return <CotizacionesTable titulo="Criptomonedas" items={items} mostrarVolumen rutaBase="/tokenomics" />;
}
