import { ChartLineUp, Clock, Minus, TrendDown, TrendUp } from "@phosphor-icons/react/dist/ssr";
import { AccionesReporteResumenDia } from "./AccionesReporteResumenDia";
import type { SentimientoDia } from "@/lib/resumenDia/sentimiento";

const ESTILO_TONO: Record<SentimientoDia["tono"], { clase: string; Icono: typeof TrendUp }> = {
  alcista: { clase: "border-emerald-400/25 bg-emerald-400/10 text-emerald-400", Icono: TrendUp },
  bajista: { clase: "border-red-400/25 bg-red-400/10 text-red-400", Icono: TrendDown },
  mixto: { clase: "border-amber-400/25 bg-amber-400/10 text-amber-400", Icono: Minus },
};

export function HeroResumenDia({
  horaConsulta,
  mercadoAbierto,
  sentimiento,
  estaLogueado,
  titulo = "Resumen del día",
  subtitulo = "Cómo viene el día: dólares, acciones, bonos y cripto, en un vistazo.",
  apiPathReporte,
  nombreArchivoReporte,
  etiquetaReporte,
  fechaReporteDisponible,
}: {
  horaConsulta: string;
  mercadoAbierto: boolean;
  sentimiento: SentimientoDia | null;
  estaLogueado: boolean;
  titulo?: string;
  subtitulo?: string;
  apiPathReporte?: string;
  nombreArchivoReporte?: string;
  etiquetaReporte?: string;
  fechaReporteDisponible?: Date | null;
}) {
  const estilo = sentimiento ? ESTILO_TONO[sentimiento.tono] : null;
  const Icono = estilo?.Icono;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/40 p-4 shadow-sm shadow-black/40 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 flex-none items-center justify-center rounded-lg bg-accent/10 text-accent">
            <ChartLineUp size={19} weight="bold" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-lg font-semibold text-foreground sm:text-xl">{titulo}</h1>
            <p className="text-xs text-muted-foreground sm:text-sm">{subtitulo}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
              mercadoAbierto ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-400" : "border-border bg-white/5 text-muted-foreground"
            }`}
          >
            <span className={`size-1.5 rounded-full ${mercadoAbierto ? "bg-emerald-400" : "bg-muted-foreground/50"}`} aria-hidden="true" />
            {mercadoAbierto ? "Rueda en curso" : "Mercado cerrado"}
          </span>
          <span className="inline-flex items-center gap-1 text-[0.7rem] text-muted-foreground/70">
            <Clock size={12} aria-hidden="true" />
            Datos al cargar — {horaConsulta} hs (Buenos Aires)
          </span>
          <AccionesReporteResumenDia
            estaLogueado={estaLogueado}
            apiPath={apiPathReporte}
            nombreArchivo={nombreArchivoReporte}
            etiqueta={etiquetaReporte}
            fechaDisponible={fechaReporteDisponible}
          />
        </div>
      </div>

      {sentimiento && estilo && Icono ? (
        <div className={`flex flex-col gap-1.5 rounded-xl border px-3 py-2.5 ${estilo.clase}`}>
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <Icono size={15} weight="bold" aria-hidden="true" />
            {sentimiento.etiqueta}
          </p>
          <p className="text-xs leading-relaxed opacity-90">{sentimiento.detalle.join(" · ")}</p>
        </div>
      ) : (
        <p className="rounded-xl border border-border/60 bg-white/5 px-3 py-2.5 text-xs text-muted-foreground">
          N/D — no hay suficientes señales con dato real hoy para sintetizar una lectura del día.
        </p>
      )}
    </div>
  );
}
