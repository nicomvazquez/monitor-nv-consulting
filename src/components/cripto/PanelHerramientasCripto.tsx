"use client";

import { useState } from "react";
import { TabsSimples } from "@/components/ui/TabsSimples";
import { CalculadoraRiesgoPosicionCripto } from "./CalculadoraRiesgoPosicionCripto";
import { BloqueTecnicoCripto, type DatosTecnicosCripto } from "./BloqueTecnicoCripto";

type Vista = "calculadora" | "tecnico";
const OPCIONES: { valor: Vista; etiqueta: string }[] = [
  { valor: "calculadora", etiqueta: "Calculadora" },
  { valor: "tecnico", etiqueta: "Termómetro técnico" },
];

/** Panel lateral junto al gráfico — mismo patrón que `PanelHerramientasAccion`: calculadora de posición/riesgo (con apalancamiento y liquidación, ya existente) y el resumen técnico, como pestañas. */
export function PanelHerramientasCripto({ precioEntradaInicial, tasaArs, tecnicos }: { precioEntradaInicial: number; tasaArs: number | null; tecnicos: DatosTecnicosCripto | null }) {
  const [vista, setVista] = useState<Vista>("calculadora");

  return (
    <div className="flex flex-col gap-3">
      <TabsSimples opciones={OPCIONES} valor={vista} onCambiar={setVista} />
      {vista === "calculadora" ? <CalculadoraRiesgoPosicionCripto precioEntradaInicial={precioEntradaInicial} tasaArs={tasaArs} /> : <BloqueTecnicoCripto tecnicos={tecnicos} />}
    </div>
  );
}
