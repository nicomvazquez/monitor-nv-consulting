interface HeaderPulsoCriptoProps {
  unidad: "usd" | "ars";
  onUnidadChange: (unidad: "usd" | "ars") => void;
  guiaDidactica: boolean;
  onGuiaDidacticaChange: (valor: boolean) => void;
  alerta: string | null;
  horaActualizacion: string | null;
  estado: { ok: boolean; detalle: string };
}

export function HeaderPulsoCripto({ unidad, onUnidadChange, guiaDidactica, onGuiaDidacticaChange, alerta, horaActualizacion, estado }: HeaderPulsoCriptoProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-lg sm:text-xl font-semibold text-foreground">Radar Macro Cripto &amp; Contexto AR</h1>
        <p className="mt-0.5 text-xs text-muted-foreground">Liquidez global, derivados, rotación de narrativas y brecha cambiaria local.</p>
        <p className="mt-1 text-xs text-muted-foreground">
          24/7 Abierto · Última actualización {horaActualizacion ?? "—"} ·{" "}
          <span title={estado.detalle} className={estado.ok ? "text-emerald-400" : "text-amber-400"}>
            {estado.ok ? "Todas las fuentes al día" : estado.detalle}
          </span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {alerta && (
          <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-medium text-accent" role="status">
            {alerta}
          </span>
        )}

        <label className="flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1 text-xs text-muted-foreground">
          <input type="checkbox" checked={guiaDidactica} onChange={(e) => onGuiaDidacticaChange(e.target.checked)} className="accent-accent" />
          Guía didáctica
        </label>

        <div className="flex rounded-full border border-border/60 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => onUnidadChange("usd")}
            aria-pressed={unidad === "usd"}
            className={`rounded-full px-3 py-1 font-medium transition-colors ${unidad === "usd" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
          >
            USD/USDT
          </button>
          <button
            type="button"
            onClick={() => onUnidadChange("ars")}
            aria-pressed={unidad === "ars"}
            className={`rounded-full px-3 py-1 font-medium transition-colors ${unidad === "ars" ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"}`}
          >
            ARS cripto
          </button>
        </div>
      </div>
    </div>
  );
}
