import { formatTasa, formatVolumen } from "@/lib/format";

function fecha(valorIso: string | null): string {
  if (!valorIso) return "N/D";
  const d = new Date(valorIso);
  if (Number.isNaN(d.getTime())) return "N/D";
  return d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
}

/** Pestaña "Visión general": descripción del proyecto (CoinGecko, en inglés — sin traducción automática, misma aclaración que ya hacía la ficha vieja), info básica y, si está activada la guía, un glosario de los términos cripto que aparecen en el resto de la ficha. */
export function TabVisionGeneralCripto({
  descripcion,
  sitioWeb,
  categorias,
  fechaGenesis,
  algoritmo,
  rankingMarketCap,
  sentimientoPositivo,
  usuariosEnWatchlist,
  guiaDidactica,
}: {
  descripcion: string;
  sitioWeb: string | null;
  categorias: string[];
  fechaGenesis: string | null;
  algoritmo: string | null;
  rankingMarketCap: number | null;
  sentimientoPositivo: number | null;
  usuariosEnWatchlist: number | null;
  guiaDidactica: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <div>
        {descripcion ? (
          <p className="text-xs leading-relaxed text-muted-foreground">{descripcion}</p>
        ) : (
          <p className="text-xs text-muted-foreground">Sin descripción disponible.</p>
        )}
        {sitioWeb && (
          <a href={sitioWeb} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-block text-xs text-accent transition-colors hover:text-accent/80">
            {sitioWeb}
          </a>
        )}
        {descripcion && <p className="mt-2 text-[0.65rem] text-muted-foreground/60">Nota: la descripción viene tal cual de CoinGecko, en su idioma original (sin traducción automática).</p>}
      </div>

      <div className="flex flex-col gap-3">
        <div className="rounded-xl border border-border/60 bg-card/40 p-3">
          <h3 className="mb-2 text-sm font-semibold text-foreground">Info del proyecto</h3>
          <div className="flex flex-col gap-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Ranking por market cap</span>
              <span className="font-mono tabular-nums text-foreground">{rankingMarketCap ? `#${rankingMarketCap}` : "N/D"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Fecha de lanzamiento</span>
              <span className="font-mono tabular-nums text-foreground">{fecha(fechaGenesis)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Algoritmo</span>
              <span className="font-mono tabular-nums text-foreground">{algoritmo ?? "N/D"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Sentimiento positivo (encuesta)</span>
              <span className="font-mono tabular-nums text-foreground">{sentimientoPositivo != null ? formatTasa(sentimientoPositivo) : "N/D"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">En watchlists de CoinGecko</span>
              <span className="font-mono tabular-nums text-foreground">{usuariosEnWatchlist != null ? formatVolumen(usuariosEnWatchlist) : "N/D"}</span>
            </div>
          </div>
          {categorias.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {categorias.map((categoria) => (
                <span key={categoria} className="rounded-full border border-border/60 bg-card/60 px-2 py-0.5 text-[0.65rem] text-muted-foreground">
                  {categoria}
                </span>
              ))}
            </div>
          )}
        </div>

        {guiaDidactica && (
          <div className="rounded-xl border border-border/60 bg-card/40 p-3">
            <h3 className="mb-2 text-sm font-semibold text-foreground">Glosario rápido</h3>
            <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
              <li>
                <span className="font-medium text-foreground">FDV (Fully Diluted Valuation):</span> cuánto valdría el proyecto si circulara todo el suministro máximo, no solo el actual.
              </li>
              <li>
                <span className="font-medium text-foreground">TVL (Total Value Locked):</span> valor bloqueado en los contratos del protocolo — solo aplica a proyectos DeFi/L1 con contratos propios.
              </li>
              <li>
                <span className="font-medium text-foreground">Open Interest:</span> valor nocional de todos los contratos de futuros abiertos sobre el activo.
              </li>
              <li>
                <span className="font-medium text-foreground">Funding rate:</span> tasa que se pagan entre sí los long y los short cada 8hs en los futuros perpetuos, para mantener el precio del futuro cerca del spot.
              </li>
              <li>
                <span className="font-medium text-foreground">RSI (14):</span> oscilador de momentum 0-100 — sobre 70 sugiere sobrecompra, bajo 30 sobreventa.
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
