"use client";

import { useState } from "react";
import { TabsSimples } from "@/components/ui/TabsSimples";
import { CalculadoraRiesgoPosicion } from "./CalculadoraRiesgoPosicion";
import { BloqueTecnicoAccion } from "./BloqueTecnicoAccion";
import type { IndicadoresTecnicos } from "@/lib/iol/equityAnalytics";

type Vista = "calculadora" | "tecnico";
const OPCIONES: { valor: Vista; etiqueta: string }[] = [
  { valor: "calculadora", etiqueta: "Calculadora" },
  { valor: "tecnico", etiqueta: "Termómetro técnico" },
];

/** Panel lateral de herramientas junto al gráfico principal: calculadora de riesgo/posición (existente) y el resumen rápido de indicadores técnicos, como pestañas para no competir por espacio vertical. */
export function PanelHerramientasAccion({ precioEntradaInicial, tecnicos }: { precioEntradaInicial: number; tecnicos: IndicadoresTecnicos | null }) {
  const [vista, setVista] = useState<Vista>("calculadora");

  return (
    <div className="flex flex-col gap-3">
      <TabsSimples opciones={OPCIONES} valor={vista} onCambiar={setVista} />
      {vista === "calculadora" ? <CalculadoraRiesgoPosicion precioEntradaInicial={precioEntradaInicial} /> : <BloqueTecnicoAccion tecnicos={tecnicos} />}
    </div>
  );
}
