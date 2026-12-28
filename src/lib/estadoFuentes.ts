import { BONOS_SHEET_CSV_URL } from "@/lib/googlesheets/config";

/**
 * Fuentes de datos del dashboard, con la URL real que la app efectivamente consume (no la home
 * pública de cada proveedor) para el chequeo de salud, y la cadencia real con la que esta app las
 * vuelve a pedir — tomada de las constantes `REVALIDATE_SECONDS_*` de cada módulo en `src/lib`,
 * no inventada. Es la fuente única que consume tanto el endpoint de estado como el drawer de
 * metodología del footer.
 */
export type EstadoFuente = "ok" | "error";

export interface FuenteConfig {
  nombre: string;
  /** Sitio público del proveedor, para el link "saber más". */
  href: string;
  /** Endpoint real que usa esta app — lo que efectivamente se chequea. */
  pingUrl: string;
  nota: string;
}

export const FUENTES: FuenteConfig[] = [
  {
    nombre: "IOL",
    href: "https://www.invertironline.com",
    pingUrl: "https://api.invertironline.com",
    nota: "Cotizaciones de acciones, bonos y CEDEARs: cada 1 min con la rueda abierta, cada 30 min con el mercado cerrado.",
  },
  {
    nombre: "dolarapi.com",
    href: "https://dolarapi.com",
    pingUrl: "https://dolarapi.com/v1/dolares",
    nota: "Cotizaciones de los distintos dólares: cada 1 min.",
  },
  {
    nombre: "BCRA",
    href: "https://www.bcra.gob.ar",
    pingUrl: "https://api.bcra.gob.ar/estadisticas/v4.0",
    nota: "Tasas e indicadores monetarios: cada 30 min.",
  },
  {
    nombre: "ArgentinaDatos",
    href: "https://argentinadatos.com",
    pingUrl: "https://api.argentinadatos.com/v1",
    nota: "Riesgo país y otros indicadores: se revisa cada 30 min, aunque la fuente oficial solo publica un valor nuevo por día hábil.",
  },
  {
    nombre: "Binance",
    href: "https://www.binance.com",
    pingUrl: "https://api.binance.com/api/v3/ping",
    nota: "Precios de criptomonedas: cada 30 s.",
  },
  {
    nombre: "Yahoo Finance",
    href: "https://finance.yahoo.com",
    pingUrl: "https://query1.finance.yahoo.com",
    nota: "Cotizaciones de acciones internacionales: cada 5 min.",
  },
  {
    nombre: "FRED",
    href: "https://fred.stlouisfed.org",
    pingUrl: "https://api.stlouisfed.org/fred/series/observations",
    nota: "Indicadores macro de Estados Unidos: cada 30 min.",
  },
  {
    nombre: "Docta Capital",
    href: "https://doctacapital.com.ar",
    pingUrl: "https://api.doctacapital.com.ar",
    nota: "Flujos de fondos del mercado argentino: 1 vez por día.",
  },
  {
    nombre: "Google Sheets",
    href: "https://docs.google.com/spreadsheets",
    pingUrl: BONOS_SHEET_CSV_URL,
    nota: "Métricas de bonos (TIR, duration) que el autor carga a mano: cada 30 min.",
  },
  {
    nombre: "Google Noticias",
    href: "https://news.google.com",
    pingUrl: "https://news.google.com/rss",
    nota: "Titulares de mercado agregados por palabra clave: cada 30 min.",
  },
];
