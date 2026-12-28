import { formatPercent } from "@/lib/format";
import type { EstadoDato } from "@/lib/cripto/estado";
import type { PanelResumen } from "@/lib/resumenDia/datos";
import type { FilaCotizacion } from "@/lib/types";

function BarraBreadth({ subas, bajas, sinCambios, total }: { subas: number; bajas: number; sinCambios: number; total: number }) {
  const porcentaje = (cantidad: number) => (total > 0 ? (cantidad / total) * 100 : 0);
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/5" role="img" aria-label={`${subas} subas, ${sinCambios} sin cambios, ${bajas} bajas de ${total}`}>
      {subas > 0 && <div style={{ width: `${porcentaje(subas)}%` }} className="bg-emerald-400" />}
      {sinCambios > 0 && <div style={{ width: `${porcentaje(sinCambios)}%` }} className="bg-white/20" />}
      {bajas > 0 && <div style={{ width: `${porcentaje(bajas)}%` }} className="bg-red-400" />}
    </div>
  );
}

function ListaMovers({ titulo, items, color, hrefBase }: { titulo: string; items: FilaCotizacion[]; color: string; hrefBase?: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <p className={`text-[0.65rem] font-semibold uppercase tracking-wide ${color}`}>{titulo}</p>
      {items.length === 0 ? (
        <p className="text-[0.7rem] text-muted-foreground/60">-</p>
      ) : (
        items.map((fila) => {
          const contenido = (
            <>
              <span className="truncate font-sans">{fila.simbolo}</span>
              <span className={color}>{formatPercent(fila.variacionPorcentual ?? 0)}</span>
            </>
          );
          const clases = "flex items-center justify-between gap-2 rounded-md px-1 py-0.5 font-mono text-[0.72rem] tabular-nums transition-colors";
          return hrefBase ? (
            <a key={fila.simbolo} href={`${hrefBase}/${fila.simbolo}`} title={fila.descripcion} className={`${clases} hover:bg-accent/10 hover:text-accent`}>
              {contenido}
            </a>
          ) : (
            <div key={fila.simbolo} title={fila.descripcion} className={clases}>
              {contenido}
            </div>
          );
        })
      )}
    </div>
  );
}

function BloquePanel({ titulo, panel, hrefBase }: { titulo: string; panel: EstadoDato<PanelResumen>; hrefBase?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold text-foreground">{titulo}</h4>
      {panel.estado === "ok" ? (
        <>
          <BarraBreadth {...panel.valor.breadth} />
          <div className="flex justify-between font-mono text-[0.65rem] tabular-nums text-muted-foreground/80">
            <span>{panel.valor.breadth.subas} subas</span>
            <span>{panel.valor.breadth.sinCambios} iguales</span>
            <span>{panel.valor.breadth.bajas} bajas</span>
          </div>
          <div className="flex gap-3">
            <ListaMovers titulo="Subas" items={panel.valor.topMovers.subas} color="text-emerald-400" hrefBase={hrefBase} />
            <ListaMovers titulo="Bajas" items={panel.valor.topMovers.bajas} color="text-red-400" hrefBase={hrefBase} />
          </div>
        </>
      ) : (
        <p className="text-xs text-muted-foreground">{panel.detalle}</p>
      )}
    </div>
  );
}

export function MoversResumenDia({
  merval,
  cedears,
  bonos,
}: {
  merval: EstadoDato<PanelResumen>;
  cedears: EstadoDato<PanelResumen>;
  bonos: EstadoDato<PanelResumen>;
}) {
  return (
    <div className="flex flex-col gap-5">
      <BloquePanel titulo="Acciones argentinas (Panel Líder)" panel={merval} hrefBase="/acciones-argentinas" />
      <BloquePanel titulo="CEDEARs" panel={cedears} hrefBase="/acciones-internacionales" />
      <BloquePanel titulo="Bonos soberanos en dólares" panel={bonos} />
    </div>
  );
}
