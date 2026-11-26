function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Falta la variable de entorno ${name}. Definila en .env.local (ver .env.local.example).`,
    );
  }
  return value;
}

export const env = {
  get iolUsername() {
    return requireEnv("IOL_USERNAME");
  },
  get iolPassword() {
    return requireEnv("IOL_PASSWORD");
  },
  get fredApiKey() {
    return requireEnv("FRED_API_KEY");
  },
  get doctaClientId() {
    return requireEnv("DOCTA_CLIENT_ID");
  },
  get doctaClientSecret() {
    return requireEnv("DOCTA_CLIENT_SECRET");
  },
  get coingeckoApiKey() {
    return requireEnv("COINGECKO_API_KEY");
  },
  /**
   * `null` (no `requireEnv`) a propósito: a diferencia de las claves de
   * arriba, sin esto no tiene que romperse nada del sitio — simplemente
   * `/panel-privado` queda inaccesible para todos (ver esa página).
   */
  get ownerEmail() {
    return process.env.OWNER_EMAIL ?? null;
  },
};
