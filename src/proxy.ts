export { auth as proxy } from "@/auth";

/**
 * Solo la home (`/`) queda pública — todo el resto de las secciones pide
 * login (ver el callback `authorized` en `auth.ts`). Afuera de esta lista a
 * propósito, igual sin login:
 * - `/login` (no puede pedirse a sí misma) y `/api/auth/*` (NextAuth).
 * - `/privacidad` y `/terminos`: son las páginas legales, tienen que poder
 *   leerse sin haber iniciado sesión.
 * - Las rutas de los reportes (`/api/reporte-cierre`, `/api/panel-privado/reporte`,
 *   `/api/cron/reporte-cierre`) se protegen aparte, en la propia ruta — ahí un
 *   redirect no tiene sentido (una descarga de archivo, o el cron de Vercel,
 *   que no tiene sesión de usuario).
 */
export const config = {
  matcher: [
    "/noticias/:path*",
    "/bonos/:path*",
    "/calculadora/:path*",
    "/analisis-acciones/:path*",
    "/acciones-argentinas/:path*",
    "/acciones-internacionales/:path*",
    "/cripto/:path*",
    "/criptomonedas/:path*",
    "/macro/:path*",
    "/panel-privado/:path*",
  ],
};
