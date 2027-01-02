export const AMBITO_BASE_URL = "https://mercados.ambito.com";

/**
 * Endpoint no documentado (Ámbito no publica una API oficial), pero es el mismo
 * que usan numerosas apps financieras argentinas — y a diferencia de
 * ArgentinaDatos, sí refleja el valor del día en curso apenas Ámbito lo
 * actualiza, sin esperar a que el scraper de ArgentinaDatos corra (a veces con
 * un día o más de demora). Se pide seguido porque, aun así, el dato de fondo
 * (riesgo país) solo cambia una vez por rueda — ver nota en
 * `lib/argentinadatos/config.ts`.
 */
export const REVALIDATE_SECONDS_RIESGO_PAIS_AMBITO = 5 * 60;
