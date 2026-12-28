function BarraComposicion({ etiqueta, pct, clase }: { etiqueta: string; pct: number | null; clase: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{etiqueta}</span>
        <span className="font-mono tabular-nums text-foreground">{pct != null ? `${pct.toFixed(1)}%` : "-"}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/40">
        <div className={`h-full rounded-full ${clase}`} style={{ width: `${pct ?? 0}%` }} />
      </div>
    </div>
  );
}

const GLOSARIO: { termino: string; definicion: string }[] = [
  { termino: "Free float", definicion: "Porción de las acciones que efectivamente circula en el mercado (no en manos de insiders/control)." },
  { termino: "ROE", definicion: "Ganancia neta sobre el patrimonio — cuánto rinde cada peso que pusieron los dueños de la empresa." },
  { termino: "EV/EBITDA", definicion: "Valor total de la empresa (deuda incluida) sobre su ganancia operativa antes de intereses/impuestos/amortizaciones." },
  { termino: "CCL implícito", definicion: "Tipo de cambio que surge de comparar el precio local de un papel con su ADR en Wall Street." },
];

/** Pestaña "Visión general y perfil": resumen de la empresa (texto de Yahoo, en inglés salvo que el proveedor lo traduzca) + composición accionaria + glosario, solo si está activa la Guía Didáctica. */
export function TabVisionGeneral({
  descripcion,
  sitioWeb,
  empleados,
  insidersPct,
  institucionesPct,
  floatPct,
  guiaDidactica,
}: {
  descripcion?: string;
  sitioWeb?: string;
  empleados?: number;
  insidersPct: number | null;
  institucionesPct: number | null;
  floatPct: number | null;
  guiaDidactica: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-foreground">Sobre la empresa</h3>
        {descripcion ? (
          <p className="text-xs leading-relaxed text-muted-foreground">{descripcion}</p>
        ) : (
          <p className="text-xs text-muted-foreground">Sin descripción disponible en Yahoo Finance para este papel.</p>
        )}
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[0.7rem] text-muted-foreground">
          {empleados != null && <span>{empleados.toLocaleString("es-AR")} empleados</span>}
          {sitioWeb && (
            <a href={sitioWeb} target="_blank" rel="noopener noreferrer nofollow" className="text-accent transition-colors hover:text-accent/80">
              {sitioWeb}
            </a>
          )}
        </div>
        <p className="mt-1 text-[0.65rem] text-muted-foreground/60">Nota: la descripción viene tal cual de Yahoo Finance, en su idioma original (sin traducción automática).</p>
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">Composición accionaria</h3>
          <div className="flex flex-col gap-2">
            <BarraComposicion etiqueta="Insiders" pct={insidersPct} clase="bg-amber-400" />
            <BarraComposicion etiqueta="Institucionales" pct={institucionesPct} clase="bg-sky-400" />
            <BarraComposicion etiqueta="Free float" pct={floatPct} clase="bg-accent" />
          </div>
        </div>

        {guiaDidactica && (
          <div>
            <h3 className="mb-2 text-sm font-semibold text-foreground">Glosario</h3>
            <dl className="flex flex-col gap-1.5">
              {GLOSARIO.map((item) => (
                <div key={item.termino} className="text-[0.72rem] leading-snug">
                  <dt className="inline font-semibold text-foreground">{item.termino}: </dt>
                  <dd className="inline text-muted-foreground">{item.definicion}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
