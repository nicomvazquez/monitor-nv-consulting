import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Star } from "@phosphor-icons/react/dist/ssr";
import { VariacionBadge } from "@/components/cotizaciones/VariacionBadge";
import { formatPrice } from "@/lib/format";
import type { EstadoDato } from "@/lib/cripto/estado";
import type { KpiDolarCriptoArs } from "@/lib/cripto/kpis";

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center rounded-full border border-border/60 bg-card/60 px-2 py-0.5 text-[0.65rem] font-medium text-muted-foreground">{children}</span>;
}

/**
 * Header de la ficha de cripto — misma estructura que `HeroAccion`/`HeroCedear`
 * (breadcrumb, identidad, cotización dual, guía didáctica), adaptada: acá la
 * "cotización dual" es USD (la moneda nativa del activo) + ARS Cripto (vía el
 * mejor dólar cripto de CriptoYa), con la brecha vs. MEP/CCL cuando el dato
 * macro está disponible — nunca estimada si falta.
 */
export function HeroCripto({
  simbolo,
  nombre,
  imagen,
  categorias,
  precioActual,
  variacion24h,
  maximo24h,
  minimo24h,
  maximoHistorico,
  variacionDesdeMaximo,
  tasaArs,
  dolarCriptoArs,
  favorito,
  onAlternarFavorito,
  guiaDidactica,
  onGuiaDidacticaChange,
}: {
  simbolo: string;
  nombre: string;
  imagen: string;
  categorias: string[];
  precioActual: number;
  variacion24h: number;
  maximo24h: number;
  minimo24h: number;
  maximoHistorico: number;
  variacionDesdeMaximo: number;
  tasaArs: number | null;
  dolarCriptoArs: EstadoDato<KpiDolarCriptoArs>;
  favorito: boolean;
  onAlternarFavorito: () => void;
  guiaDidactica: boolean;
  onGuiaDidacticaChange: (valor: boolean) => void;
}) {
  const precioArs = tasaArs != null ? precioActual * tasaArs : null;

  return (
    <div className="flex flex-col gap-3">
      <Link href="/criptomonedas" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-accent">
        <ArrowLeft size={16} weight="bold" aria-hidden="true" />
        Criptomonedas
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Image src={imagen} alt="" width={28} height={28} className="rounded-full" unoptimized />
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
          {categorias.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {categorias.slice(0, 3).map((categoria) => (
                <Badge key={categoria}>{categoria}</Badge>
              ))}
            </div>
          )}
        </div>

        <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card/40 px-2.5 py-1.5 text-xs text-muted-foreground">
          <input type="checkbox" checked={guiaDidactica} onChange={(evento) => onGuiaDidacticaChange(evento.target.checked)} className="size-3.5 accent-accent" />
          Guía didáctica
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-border/60 bg-card/40 px-4 py-3">
        <div>
          <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Precio (USD)</p>
          <div className="flex items-baseline gap-2">
            <p className="font-mono text-2xl font-bold tabular-nums text-foreground">US$ {formatPrice(precioActual)}</p>
            <VariacionBadge variacion={variacion24h} />
          </div>
          <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
            Rango 24h {formatPrice(minimo24h)} – {formatPrice(maximo24h)}
          </p>
        </div>

        <div>
          <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Precio (ARS Cripto)</p>
          {precioArs != null ? (
            <p className="font-mono text-lg font-semibold tabular-nums text-foreground">AR$ {formatPrice(precioArs)}</p>
          ) : (
            <p className="text-xs text-muted-foreground">N/D — sin cotización de dólar cripto (CriptoYa).</p>
          )}
          {dolarCriptoArs.estado === "ok" && (
            <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
              Brecha vs. MEP {dolarCriptoArs.valor.brechaVsMepPct >= 0 ? "+" : ""}
              {dolarCriptoArs.valor.brechaVsMepPct.toFixed(1)}% · vs. CCL {dolarCriptoArs.valor.brechaVsCclPct >= 0 ? "+" : ""}
              {dolarCriptoArs.valor.brechaVsCclPct.toFixed(1)}%
            </p>
          )}
          {dolarCriptoArs.estado !== "ok" && <p className="mt-0.5 text-[0.7rem] text-muted-foreground/60">Brecha vs. MEP/CCL: N/D ({dolarCriptoArs.detalle})</p>}
        </div>

        <div>
          <p className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Desde el ATH</p>
          <p className={`font-mono text-lg font-semibold tabular-nums ${variacionDesdeMaximo >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {variacionDesdeMaximo >= 0 ? "+" : ""}
            {variacionDesdeMaximo.toFixed(1)}%
          </p>
          <p className="mt-0.5 text-[0.7rem] text-muted-foreground">ATH: US$ {formatPrice(maximoHistorico)}</p>
        </div>
      </div>
    </div>
  );
}
