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
  get indecApiToken() {
    return requireEnv("INDEC_API_TOKEN");
  },
  /**
   * Lista (no un solo mail) a propósito: más de una persona puede necesitar
   * entrar a `/panel-privado`. Separados por coma en una sola variable
   * (`OWNER_EMAIL=nico@gmail.com,info@aratasa.com.ar`) para no sumar una
   * variable de entorno nueva por cada persona que se agregue. Lista vacía
   * (no `requireEnv`) a propósito: a diferencia de las claves de arriba, sin
   * esto no tiene que romperse nada del sitio — simplemente `/panel-privado`
   * queda inaccesible para todos (ver esa página).
   */
  get ownerEmails(): string[] {
    const valor = process.env.OWNER_EMAIL;
    if (!valor) return [];
    return valor
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);
  },
};

/** `true` si `email` es alguno de los `env.ownerEmails` (comparación sin importar mayúsculas). */
export function esPropietario(email: string | null | undefined): boolean {
  return Boolean(email) && env.ownerEmails.includes(email!.toLowerCase());
}
