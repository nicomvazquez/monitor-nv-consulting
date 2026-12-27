import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { Logo } from "@/components/layout/Logo";
import { GoogleIcon } from "@/components/ui/GoogleIcon";

export const metadata: Metadata = {
  title: "Iniciar sesión",
  description: "Iniciá sesión con tu cuenta de Google para acceder a Noticias, la Calculadora de bonos y el reporte diario.",
};

/**
 * A dónde volver después de loguearse — lo arma `proxy.ts` al redirigir acá;
 * sin eso, vuelve a la home. Rechaza no solo lo que no empiece con "/" sino
 * también "//lo-que-sea" (una URL protocol-relative: el navegador la resuelve
 * contra OTRO host, aunque "empiece con /") — si no, alguien podría mandar un
 * link a `/login?callbackUrl=//sitio-trucho.com` y, después de un login
 * legítimo con Google en el dominio real, terminar mandando a la víctima
 * (ya logueada) a un sitio externo.
 */
function callbackUrlDesde(searchParams: Record<string, string | string[] | undefined>): string {
  const valor = searchParams.callbackUrl;
  const url = Array.isArray(valor) ? valor[0] : valor;
  return url && url.startsWith("/") && !url.startsWith("//") ? url : "/";
}

/** Mensajes en español para los códigos de error que puede mandar Auth.js por `?error=` al fallar el login — ver https://authjs.dev/reference/core/types#errorpagecallback. */
const ERRORES_LOGIN: Record<string, string> = {
  AccessDenied: "Cancelaste el acceso con Google o tu cuenta no tiene permiso para entrar.",
  OAuthAccountNotLinked: "Ese email ya está asociado a otra forma de inicio de sesión.",
  Verification: "El link de verificación venció o ya se usó.",
  Configuration: "Hay un problema de configuración del servidor. Probá de nuevo en un rato.",
};

function mensajeError(searchParams: Record<string, string | string[] | undefined>): string | null {
  const valor = searchParams.error;
  const codigo = Array.isArray(valor) ? valor[0] : valor;
  if (!codigo) return null;
  return ERRORES_LOGIN[codigo] ?? "No se pudo iniciar sesión. Probá de nuevo.";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sesion = await auth();
  const params = await searchParams;
  const callbackUrl = callbackUrlDesde(params);
  const error = mensajeError(params);
  if (sesion) redirect(callbackUrl);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-3 py-10 sm:px-6 sm:py-16">
      <div className="w-full rounded-2xl border border-border bg-card/60 p-5 text-center shadow-lg shadow-black/40 sm:p-8">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent/10">
          <Logo className="h-7 w-auto" priority />
        </div>

        <h1 className="mt-5 text-xl font-semibold text-foreground">Iniciá sesión para seguir</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Noticias, la calculadora de bonos y el reporte diario requieren una cuenta. La home queda siempre disponible sin loguearte.
        </p>

        {error && (
          <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>
        )}

        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: callbackUrl });
          }}
          className="mt-6"
        >
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-background px-5 py-3 text-sm font-medium text-foreground transition-colors hover:border-accent/40 hover:text-accent"
          >
            <GoogleIcon />
            Continuar con Google
          </button>
        </form>
      </div>
    </main>
  );
}
