import { X } from "@phosphor-icons/react/dist/ssr";
import { FaviconMedio } from "./FaviconMedio";
import type { GrupoNoticia } from "@/lib/noticias/datos";

const formateadorHoraCompleta = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
});

/** Drawer de cobertura comparada: la lista real de titulares que componen el hecho (mismo shell que los drawers de acciones/cripto/bonos de la app), no un modal nuevo. */
export function CoverageCompareDrawer({ grupo, onClose }: { grupo: GrupoNoticia | null; onClose: () => void }) {
  const abierto = grupo != null;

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
        aria-label="Cobertura comparada del hecho"
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col overflow-y-auto border-l border-border bg-background shadow-2xl shadow-black/60 transition-transform duration-200 ${
          abierto ? "translate-x-0" : "pointer-events-none translate-x-full"
        }`}
      >
        {grupo && (
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Cobertura comparada</h2>
                <p className="text-xs text-muted-foreground">{grupo.fuentes.length} medios publicaron este hecho</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Cerrar" className="flex size-8 flex-none items-center justify-center rounded-lg hover:bg-accent/10">
                <X size={18} weight="bold" />
              </button>
            </div>

            <ul className="flex flex-col gap-2">
              {grupo.fuentes.map((f) => (
                <li key={`${f.medio}-${f.titulo}`} className="rounded-lg border border-border/50 bg-card/40 p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
                    <FaviconMedio dominio={f.dominio} />
                    <span className="font-medium text-foreground">{f.medio || "Medio"}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formateadorHoraCompleta.format(f.fecha)}</span>
                  </div>
                  {f.url ? (
                    <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-sm text-foreground hover:text-accent">
                      {f.titulo}
                    </a>
                  ) : (
                    <p className="text-sm text-foreground">{f.titulo}</p>
                  )}
                </li>
              ))}
            </ul>

            <p className="border-t border-border/40 pt-3 text-[0.7rem] text-muted-foreground">
              La agrupación es heurística (compara palabras clave entre títulos): puede no ser perfecta, pero es la misma lógica que arma la cifra de &quot;N medios&quot;.
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
