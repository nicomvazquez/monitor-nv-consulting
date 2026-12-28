import { TrendUp, Newspaper, SmileyMeh } from "@phosphor-icons/react/dist/ssr";
import { TEMAS } from "@/lib/noticias/temas";
import type { FeedNoticias } from "@/lib/noticias/datos";

function nombreTema(id: string): string {
  return TEMAS.find((t) => t.id === id)?.nombre ?? id;
}

function Tarjeta({ icono, titulo, children }: { icono: React.ReactNode; titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border/50 bg-card/40 p-3">
      <div className="flex items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
        {icono}
        {titulo}
      </div>
      {children}
    </div>
  );
}

/** Franja de pulso informativo: 3 lecturas rápidas del día, todas derivadas de los titulares reales ya agrupados — nada inventado. */
export function HeroPulsoNoticias({ datos }: { datos: FeedNoticias }) {
  const { temaDominante, distribucionSentimiento, grupos, indiceDestacado } = datos;
  const destacado = indiceDestacado !== null ? grupos[indiceDestacado] : null;

  const total = distribucionSentimiento.total || 1;
  const pctPositivo = (distribucionSentimiento.positivo / total) * 100;
  const pctNeutro = (distribucionSentimiento.neutro / total) * 100;
  const pctCauteloso = (distribucionSentimiento.cauteloso / total) * 100;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Tarjeta icono={<TrendUp size={14} weight="bold" aria-hidden="true" />} titulo="Tema dominante">
        {temaDominante ? (
          <>
            <p className="text-sm font-semibold text-foreground">
              {nombreTema(temaDominante.tema)} <span className="font-mono text-xs tabular-nums text-muted-foreground">({temaDominante.cantidad})</span>
            </p>
            <p className="text-[0.7rem] text-muted-foreground">
              {temaDominante.segundo ? `2do: ${nombreTema(temaDominante.segundo.tema)} (${temaDominante.segundo.cantidad})` : "Sin un segundo tema claro hoy"}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">N/D — ningún titular matcheó un tema reconocido hoy</p>
        )}
      </Tarjeta>

      <Tarjeta icono={<Newspaper size={14} weight="bold" aria-hidden="true" />} titulo="Hecho más cubierto">
        {destacado ? (
          <>
            <p className="line-clamp-2 text-sm font-semibold text-foreground">{destacado.representante.titulo}</p>
            <p className="font-mono text-[0.7rem] tabular-nums text-accent">{destacado.fuentes.length} medios cubriendo</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">N/D — sin noticias hoy</p>
        )}
      </Tarjeta>

      <Tarjeta icono={<SmileyMeh size={14} weight="bold" aria-hidden="true" />} titulo="Sentimiento de titulares">
        {distribucionSentimiento.total > 0 ? (
          <>
            <div className="flex h-2 overflow-hidden rounded-full bg-border/40">
              {pctPositivo > 0 && <div className="bg-emerald-500" style={{ width: `${pctPositivo}%` }} />}
              {pctNeutro > 0 && <div className="bg-muted-foreground/40" style={{ width: `${pctNeutro}%` }} />}
              {pctCauteloso > 0 && <div className="bg-amber-500" style={{ width: `${pctCauteloso}%` }} />}
            </div>
            <p className="text-[0.7rem] text-muted-foreground">
              Positivo {Math.round(pctPositivo)}% · Neutro {Math.round(pctNeutro)}% · Cauteloso {Math.round(pctCauteloso)}%
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">N/D — sin noticias hoy</p>
        )}
      </Tarjeta>
    </div>
  );
}
