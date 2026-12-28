import { SeccionFundamentals, type Seccion } from "./SeccionesFundamentals";

/**
 * Pestaña "Fundamentales y valuación": las mismas 8 secciones que antes
 * vivían como tarjetas sueltas, menos "Tenencia" (se movió a la pestaña
 * "Visión general", junto a la composición accionaria) — agrupadas acá
 * adentro de un único bloque en vez de 8 tarjetas repetidas.
 */
export function TabFundamentalesValuacion({ secciones, moneda }: { secciones: Seccion[]; moneda?: string }) {
  const visibles = secciones.filter((seccion) => seccion.titulo !== "Tenencia");

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
        {visibles.map((seccion) => (
          <div key={seccion.titulo}>
            <h3 className="mb-1.5 text-sm font-semibold text-foreground">{seccion.titulo}</h3>
            <SeccionFundamentals seccion={seccion} />
          </div>
        ))}
      </div>
      <p className="text-[0.65rem] text-muted-foreground/60">
        Los montos están expresados en {moneda ?? "la moneda del balance de la empresa"}, tal como los reporta Yahoo Finance — no están convertidos a ARS/USD CCL.
      </p>
    </div>
  );
}
