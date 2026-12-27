export const INDEC_BASE_URL = "https://api.indec.gob.ar/v1";

/** EPH es trimestral/semestral y el resto mensual con su propio rezago de publicación — no hace falta revalidar seguido. */
export const REVALIDATE_SECONDS_INDEC = 6 * 60 * 60;
