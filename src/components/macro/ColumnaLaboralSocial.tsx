import { Users } from "@phosphor-icons/react/dist/ssr";
import {
  ID_CBA_SINTETICO,
  ID_CBT_SINTETICO,
  ID_LINEA_INDIGENCIA_SINTETICO,
  ID_LINEA_POBREZA_SINTETICO,
  ID_SALARIO_MINIMO_SINTETICO,
  ID_TASA_ACTIVIDAD_SINTETICO,
  ID_TASA_DESOCUPACION_SINTETICO,
  ID_TASA_EMPLEO_SINTETICO,
  ID_TASA_INDIGENCIA_PERSONAS_SINTETICO,
  ID_TASA_POBREZA_PERSONAS_SINTETICO,
} from "@/lib/bcra/config";
import type { BcraVariable } from "@/lib/bcra/types";
import { Modulo } from "@/components/ui/Modulo";
import { formatPrice } from "@/lib/format";
import { configDe } from "@/lib/macro/seriesConfig";
import type { BaseValuacion } from "./PanelMacroHeader";
import { AnilloIndicador } from "./AnilloIndicador";
import { BarraComparativa, type ItemComparativo } from "./BarraComparativa";
import { GlosarioTecnico, type FilaGlosario } from "./GlosarioTecnico";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";

/**
 * Columna derecha: ingresos vs. canastas (SMVM/CBA/CBT/líneas de
 * pobreza-indigencia) con base ARS Nominales o USD, anillos de EPH y el
 * glosario. "ARS Constantes" (deflactado por IPC) no está acá: requeriría
 * una serie histórica de IPC mensual encadenada mes a mes que hoy no se
 * trae para este cálculo — queda documentado como pendiente, no inventado.
 */
export function ColumnaLaboralSocial({
  porId,
  indicadores,
  valuacion,
}: {
  porId: Map<number, BcraVariable>;
  indicadores: BcraVariable[];
  valuacion: BaseValuacion;
}) {
  const tcMayorista = porId.get(5)?.ultValorInformado;

  const itemsIngresos: { id: number; label: string; destacado?: boolean }[] = [
    { id: ID_SALARIO_MINIMO_SINTETICO, label: "SMVM", destacado: true },
    { id: ID_LINEA_INDIGENCIA_SINTETICO, label: "Línea de indigencia" },
    { id: ID_CBA_SINTETICO, label: "CBA" },
    { id: ID_LINEA_POBREZA_SINTETICO, label: "Línea de pobreza" },
    { id: ID_CBT_SINTETICO, label: "CBT" },
  ];

  const puedeConvertirAUsd = valuacion === "usd" && !!tcMayorista;
  const items: ItemComparativo[] = itemsIngresos
    .map(({ id, label, destacado }): ItemComparativo | null => {
      const variable = porId.get(id);
      if (!variable) return null;
      const valor = puedeConvertirAUsd ? variable.ultValorInformado / tcMayorista! : variable.ultValorInformado;
      return { label, valor, destacado };
    })
    .filter((item): item is ItemComparativo => item !== null);

  const actividad = porId.get(ID_TASA_ACTIVIDAD_SINTETICO)?.ultValorInformado;
  const empleo = porId.get(ID_TASA_EMPLEO_SINTETICO)?.ultValorInformado;
  const desocupacion = porId.get(ID_TASA_DESOCUPACION_SINTETICO)?.ultValorInformado;
  const pobreza = porId.get(ID_TASA_POBREZA_PERSONAS_SINTETICO)?.ultValorInformado;
  const indigencia = porId.get(ID_TASA_INDIGENCIA_PERSONAS_SINTETICO)?.ultValorInformado;

  const filasGlosario: FilaGlosario[] = indicadores
    .map((variable): FilaGlosario | null => {
      const config = configDe(variable.idVariable);
      if (!config) return null;
      return {
        label: variable.descripcion.replace(/\.$/, ""),
        fuente: config.fuente,
        descripcionCorta: config.descripcionCorta,
        reglaInterpretacion: config.reglaInterpretacion,
      };
    })
    .filter((fila): fila is FilaGlosario => fila !== null);

  return (
    <div className="flex flex-col gap-3">
      <WidgetErrorBoundary nombre="Ingresos vs. canastas">
        <Modulo titulo="Ingresos vs. canastas" descripcion={valuacion === "usd" ? "En dólares (TC mayorista)" : "En pesos corrientes"} Icono={Users}>
          {items.length > 0 ? (
            <BarraComparativa
              items={items}
              formatearValor={(v) => (puedeConvertirAUsd ? `US$ ${formatPrice(v)}` : `$ ${formatPrice(v)}`)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">No hay datos para mostrar.</p>
          )}
        </Modulo>
      </WidgetErrorBoundary>

      <WidgetErrorBoundary nombre="Mercado de trabajo y pobreza (EPH)">
        <Modulo titulo="Mercado de trabajo y pobreza" descripcion="EPH, INDEC" Icono={Users}>
          <div className="flex flex-wrap justify-around gap-3">
            {actividad !== undefined && <AnilloIndicador valor={actividad} etiqueta="Actividad" />}
            {empleo !== undefined && <AnilloIndicador valor={empleo} etiqueta="Empleo" />}
            {desocupacion !== undefined && (
              <AnilloIndicador valor={desocupacion} etiqueta="Desocupación" colorClassName="stroke-red-400" />
            )}
            {pobreza !== undefined && <AnilloIndicador valor={pobreza} etiqueta="Pobreza" colorClassName="stroke-amber-400" />}
            {indigencia !== undefined && (
              <AnilloIndicador valor={indigencia} etiqueta="Indigencia" colorClassName="stroke-red-400" />
            )}
          </div>
        </Modulo>
      </WidgetErrorBoundary>

      <GlosarioTecnico
        filas={filasGlosario}
        notaPendiente="Pendiente de fuente gratuita verificada: resultado fiscal, deuda pública, reservas netas y balance cambiario del BCRA (no se muestran para no inventar un número)."
      />
    </div>
  );
}
