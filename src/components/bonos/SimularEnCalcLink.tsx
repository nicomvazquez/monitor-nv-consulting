import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

/**
 * Puente a la Calculadora de Bonos (`/calculadora?ticker=...`): esa página ya
 * lee el ticker de la URL y trae su cronograma de pagos real de Docta, con el
 * precio de cierre de IOL como valor sugerido — no hace falta pasar nada más
 * por query param, la Calculadora ya resuelve el precio por su cuenta.
 */
export function SimularEnCalcLink({ ticker, compacto = false }: { ticker: string; compacto?: boolean }) {
  return (
    <Link
      href={`/calculadora?ticker=${encodeURIComponent(ticker)}`}
      className={
        compacto
          ? "inline-flex items-center gap-1 text-[0.7rem] font-medium text-accent transition-colors hover:text-accent/80"
          : "inline-flex items-center justify-center gap-1.5 rounded-xl border border-border/60 px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
      }
    >
      Simular en Calc
      <ArrowRight size={compacto ? 11 : 14} weight="bold" aria-hidden="true" />
    </Link>
  );
}
