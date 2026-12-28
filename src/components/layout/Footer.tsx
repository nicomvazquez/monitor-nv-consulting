import Link from "next/link";
import { LinkedinLogo } from "@phosphor-icons/react/dist/ssr";
import { ENLACES_PRINCIPALES, GRUPOS } from "@/lib/nav";
import { BotonCopiarEmail } from "./BotonCopiarEmail";
import { FooterInferior } from "./FooterInferior";
import { Logo } from "./Logo";

function TituloColumna({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{children}</h2>;
}

function EnlaceFooter({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="text-sm text-muted-foreground transition-colors hover:text-accent">
      {label}
    </Link>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-accent/15 bg-background/95">
      <div className="mx-auto flex w-full max-w-[100rem] flex-col gap-8 max-sm:gap-5 px-6 max-sm:px-1 py-10 max-sm:py-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-[1.1fr_0.8fr_1.4fr_0.9fr]">
          <div className="flex flex-col gap-2">
            <Link href="/" className="flex w-fit items-center gap-2">
              <Logo className="h-5 w-auto" />
              <span className="text-sm font-semibold text-foreground">
                Monitor<span className="text-accent">.</span>
              </span>
            </Link>
            <p className="max-w-56 text-sm text-muted-foreground">
              Dashboard de mercados y finanzas de Argentina, en vivo.
            </p>
            <p className="text-xs text-muted-foreground/70">Hecho por Nicolás Vázquez</p>
          </div>

          <div className="flex flex-col gap-2">
            <TituloColumna>Secciones</TituloColumna>
            {ENLACES_PRINCIPALES.map((enlace) => (
              <EnlaceFooter key={enlace.href} href={enlace.href} label={enlace.label} />
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <TituloColumna>Mercados</TituloColumna>
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-3 lg:gap-4">
              {GRUPOS.map((grupo) => (
                <div key={grupo.categoria} className="flex flex-col gap-1.5">
                  <h3 className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground/60 uppercase">
                    {grupo.categoria}
                  </h3>
                  {grupo.enlaces.map((enlace) => (
                    <EnlaceFooter key={enlace.href} href={enlace.href} label={enlace.label} />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <TituloColumna>Contacto</TituloColumna>
            <BotonCopiarEmail email="vazquezpizzinicolas@gmail.com" />
            <a
              href="https://linkedin.com/in/nicolasvazquezpizzi"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-accent"
            >
              <LinkedinLogo size={14} weight="regular" className="text-muted-foreground/50" aria-hidden="true" />
              LinkedIn
            </a>
          </div>
        </div>

        <FooterInferior />
      </div>
    </footer>
  );
}
