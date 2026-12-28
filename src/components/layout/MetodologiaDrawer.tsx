import { X } from "@phosphor-icons/react/dist/ssr";
import type { FuenteConfig, EstadoFuente } from "@/lib/estadoFuentes";

const ETIQUETA_ESTADO: Record<EstadoFuente | "cargando", string> = {
  ok: "OK",
  error: "Error",
  cargando: "N/D",
};

const COLOR_ESTADO: Record<EstadoFuente | "cargando", string> = {
  ok: "bg-emerald-400",
  error: "bg-red-400",
  cargando: "bg-muted-foreground/40",
};

/** Mismo shell de drawer lateral que el resto de la app (acciones/cripto/bonos/noticias): overlay + `<aside>` que desliza desde la derecha. */
export function MetodologiaDrawer({
  abierto,
  fuentes,
  estados,
  onClose,
}: {
  abierto: boolean;
  fuentes: FuenteConfig[];
  estados: Record<string, EstadoFuente | "cargando">;
  onClose: () => void;
}) {
  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity ${abierto ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Metodología y fuentes de datos"
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col overflow-y-auto border-l border-border bg-background shadow-2xl shadow-black/60 transition-transform duration-200 ${
          abierto ? "translate-x-0" : "pointer-events-none translate-x-full"
        }`}
      >
        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Metodología y fuentes</h2>
              <p className="text-xs text-muted-foreground">De dónde sale cada dato y cada cuánto se actualiza.</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="flex size-8 flex-none items-center justify-center rounded-lg hover:bg-accent/10">
              <X size={18} weight="bold" />
            </button>
          </div>

          <ul className="flex flex-col gap-2">
            {fuentes.map((fuente) => {
              const estado = estados[fuente.nombre] ?? "cargando";
              return (
                <li key={fuente.nombre} className="rounded-lg border border-border/50 bg-card/40 p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <a href={fuente.href} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-foreground hover:text-accent">
                      {fuente.nombre}
                    </a>
                    <span className="flex items-center gap-1.5 text-[0.65rem] text-muted-foreground">
                      <span className={`size-1.5 rounded-full ${COLOR_ESTADO[estado]}`} aria-hidden="true" />
                      {ETIQUETA_ESTADO[estado]}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{fuente.nota}</p>
                </li>
              );
            })}
          </ul>

          <p className="border-t border-border/40 pt-3 text-[0.7rem] text-muted-foreground">
            El estado se chequea pegándole al endpoint real que usa la app (no a la home del proveedor), cada 5 minutos. Un &quot;Error&quot; acá no significa que un dato de la app esté mal: esta app nunca muestra un valor viejo disfrazado de actual — si una fuente falla, el dato correspondiente se marca &quot;N/D&quot; con el motivo, nunca se inventa ni se deja un valor desactualizado sin avisar.
          </p>
        </div>
      </aside>
    </>
  );
}
