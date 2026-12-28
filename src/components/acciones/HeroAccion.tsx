import Link from "next/link";
import { ArrowLeft, Star } from "@phosphor-icons/react/dist/ssr";
import { VariacionBadge } from "@/components/cotizaciones/VariacionBadge";
import { calcularSpread } from "@/lib/iol/equityAnalytics";
import type { AccionCompleta } from "@/lib/iol/types";
import { formatPrice } from "@/lib/format";
import type { CotizacionAdr } from "@/lib/yahoofinance/adrs";

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center rounded-full border border-border/60 bg-card/60 px-2 py-0.5 text-[0.65rem] font-medium text-muted-foreground">{children}</span>;
}

/** Header operativo de la ficha: breadcrumb, identidad, cotización dual (ARS + USD CCL vía ADR) y el toggle de Guía Didáctica que gobierna el resto de la página. */
export function HeroAccion({
  simbolo,
  nombre,
  sector,
  industria,
  panel,
  accion,
  mercadoAbierto,
  favorito,
  onAlternarFavorito,
  adr,
  cclImplicito,
  spreadVsCclReferencia,
  guiaDidactica,
  onGuiaDidacticaChange,
}: {
  simbolo: string;
  nombre: string;
  sector?: string;
  industria?: string;
  panel: "lider" | "general";
  accion: AccionCompleta;
  mercadoAbierto: boolean;
  favorito: boolean;
  onAlternarFavorito: () => void;
  adr: CotizacionAdr | null;
  cclImplicito: number | null;
  spreadVsCclReferencia: number | null;
  guiaDidactica: boolean;
  onGuiaDidacticaChange: (valor: boolean) => void;
}) {
  const spread = calcularSpread(accion.puntas);

  return (
    <div className="flex flex-col gap-3">
      <Link href="/acciones-argentinas" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-accent">
        <ArrowLeft size={16} weight="bold" aria-hidden="true" />
        Acciones argentinas
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
              {simbolo} <span className="font-normal text-muted-foreground">— {nombre}</span>
            </h1>
            <button
              type="button"
              onClick={onAlternarFavorito}
              aria-label={favorito ? "Quitar de favoritas" : "Agregar a favoritas"}
              aria-pressed={favorito}
              className="flex size-7 items-center justify-center rounded-md hover:bg-accent/10"
            >
              <Star size={17} weight={favorito ? "fill" : "regular"} className={favorito ? "text-amber-400" : "text-muted-foreground/50"} />
            </button>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge>{panel === "lider" ? "BYMA · Panel Líder" : "BYMA · Panel General"}</Badge>
            {adr && <Badge>ADR ({adr.ticker})</Badge>}
            {(sector || industria) && (
              <span className="text-xs text-muted-foreground">
                {sector}
                {sector && industria ? " · " : ""}
                {industria}
              </span>
            )}
          </div>
        </div>

        <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card/40 px-2.5 py-1.5 text-xs text-muted-foreground">
          <input type="checkbox" checked={guiaDidactica} onChange={(evento) => onGuiaDidacticaChange(evento.target.checked)} className="size-3.5 accent-accent" />
          Guía didáctica
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-border/60 bg-card/40 px-4 py-3">
        <div>
          <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Precio ARS</p>
          <div className="flex items-baseline gap-2">
            <p className="font-mono text-2xl font-bold tabular-nums text-foreground">{formatPrice(accion.ultimoPrecio)}</p>
            <VariacionBadge variacion={accion.variacionPorcentual} />
          </div>
          <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
            {accion.puntas?.precioCompra != null && accion.puntas.precioVenta != null
              ? `Puntas ${formatPrice(accion.puntas.precioCompra)} / ${formatPrice(accion.puntas.precioVenta)}${spread ? ` (spread ${spread.porcentaje.toFixed(2)}%)` : ""}`
              : "Sin puntas vigentes"}
            {" · "}
            {mercadoAbierto ? "Rueda abierta" : "Mercado cerrado · último cierre"}
          </p>
        </div>

        {adr ? (
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">ADR ({adr.ticker}) / CCL implícito</p>
            <div className="flex items-baseline gap-2">
              <p className="font-mono text-lg font-semibold tabular-nums text-foreground">US$ {formatPrice(adr.precioUsd)}</p>
              <VariacionBadge variacion={adr.variacionPorcentual} />
            </div>
            <p className="mt-0.5 font-mono text-[0.7rem] tabular-nums text-muted-foreground">
              {cclImplicito != null ? `CCL implícito: $${formatPrice(cclImplicito)}` : "CCL implícito: —"}
              {spreadVsCclReferencia != null && (
                <span className={spreadVsCclReferencia >= 0 ? "ml-1 text-amber-400" : "ml-1 text-emerald-400"}>
                  ({spreadVsCclReferencia >= 0 ? "+" : ""}
                  {spreadVsCclReferencia.toFixed(2)}% vs. CCL de referencia)
                </span>
              )}
            </p>
          </div>
        ) : (
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">ADR / CCL implícito</p>
            <p className="text-xs text-muted-foreground">N/D — este papel no tiene ADR en NYSE/NASDAQ.</p>
          </div>
        )}
      </div>
    </div>
  );
}
