import Link from "next/link";
import { ArrowLeft, Star } from "@phosphor-icons/react/dist/ssr";
import { VariacionBadge } from "@/components/cotizaciones/VariacionBadge";
import { calcularSpread } from "@/lib/iol/equityAnalytics";
import type { AccionCompleta } from "@/lib/iol/types";
import { formatPrice } from "@/lib/format";

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center rounded-full border border-border/60 bg-card/60 px-2 py-0.5 text-[0.65rem] font-medium text-muted-foreground">{children}</span>;
}

/**
 * Header operativo de la ficha de un CEDEAR — misma estructura que
 * `HeroAccion` (breadcrumb, identidad, cotización dual, guía didáctica),
 * pero sin bloque de ADR/CCL implícito: acá no hay un ratio de conversión
 * CEDEAR↔acción real cargado en la app (no está publicado por ningún bróker
 * de forma completa para los ~900 CEDEARs del panel), así que en vez de
 * inventar un ratio se muestra el precio real de la empresa en su mercado de
 * origen, aclarado como tal, sin convertir a CCL implícito.
 */
export function HeroCedear({
  simbolo,
  nombre,
  sector,
  industria,
  enTop20,
  accion,
  mercadoAbierto,
  favorito,
  onAlternarFavorito,
  exchangeSubyacente,
  precioSubyacenteUsd,
  variacionSubyacentePct,
  guiaDidactica,
  onGuiaDidacticaChange,
}: {
  simbolo: string;
  nombre: string;
  sector?: string;
  industria?: string;
  enTop20: boolean;
  accion: AccionCompleta;
  mercadoAbierto: boolean;
  favorito: boolean;
  onAlternarFavorito: () => void;
  exchangeSubyacente?: string;
  precioSubyacenteUsd: number | null;
  variacionSubyacentePct: number | null;
  guiaDidactica: boolean;
  onGuiaDidacticaChange: (valor: boolean) => void;
}) {
  const spread = calcularSpread(accion.puntas);

  return (
    <div className="flex flex-col gap-3">
      <Link href="/acciones-internacionales" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-accent">
        <ArrowLeft size={16} weight="bold" aria-hidden="true" />
        Acciones internacionales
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
            <Badge>CEDEAR{exchangeSubyacente ? ` · ${exchangeSubyacente}` : ""}</Badge>
            {enTop20 && <Badge>Top 20 más operado hoy</Badge>}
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
          <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Precio CEDEAR (ARS)</p>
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

        {precioSubyacenteUsd != null ? (
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Precio real (en {exchangeSubyacente ?? "su mercado de origen"})</p>
            <div className="flex items-baseline gap-2">
              <p className="font-mono text-lg font-semibold tabular-nums text-foreground">US$ {formatPrice(precioSubyacenteUsd)}</p>
              <VariacionBadge variacion={variacionSubyacentePct} />
            </div>
            <p
              className="mt-0.5 text-[0.7rem] text-muted-foreground"
              title="El ratio de conversión CEDEAR-acción real no está cargado para este símbolo, así que no se puede calcular el CCL implícito de este papel puntual."
            >
              CCL implícito: N/D (sin ratio de conversión cargado)
            </p>
          </div>
        ) : (
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Precio real (origen)</p>
            <p className="text-xs text-muted-foreground">N/D — Yahoo Finance no devolvió precio para la empresa real.</p>
          </div>
        )}
      </div>
    </div>
  );
}
