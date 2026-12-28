export const CRIPTOYA_BASE_URL = "https://criptoya.com/api";

export const REVALIDATE_SECONDS_CRIPTOYA = 2 * 60;

/**
 * Exchanges/P2P que de verdad devuelve la API hoy (verificado a mano contra
 * `/api/usdt/ars`) — "Buenbit" quedó afuera porque la API ya no lo expone
 * bajo ninguna clave reconocible, no se inventa una fila para él.
 */
export const EXCHANGES_ARS_CURADOS: { clave: string; etiqueta: string }[] = [
  { clave: "binancep2p", etiqueta: "Binance P2P" },
  { clave: "lemoncash", etiqueta: "Lemon" },
  { clave: "ripio", etiqueta: "Ripio" },
  { clave: "fiwind", etiqueta: "Fiwind" },
];
