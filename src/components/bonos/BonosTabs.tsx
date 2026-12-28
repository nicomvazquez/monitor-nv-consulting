"use client";

import { Calculator } from "@phosphor-icons/react/dist/ssr";
import { useState } from "react";
import type { RiesgoPais } from "@/lib/argentinadatos/types";
import {
  construirKpiDolarImplicito,
  construirKpiHardDollar,
  construirKpiTasaCortaPesos,
  construirProximosVencimientos,
} from "@/lib/bonos/kpis";
import type { EstadoDato } from "@/lib/bonos/estado";
import type { BonoFila, LecapFila } from "@/lib/googlesheets/types";
import type { FilaCaucion } from "@/lib/iol/caucion";
import type { FilaCotizacion } from "@/lib/types";
import { Modulo } from "@/components/ui/Modulo";
import { BonosCurvaSection } from "./BonosCurvaSection";
import { BonosSheetSection } from "./BonosSheetSection";
import { CarryTradeSection } from "./CarryTradeSection";
import { CerSection } from "./CerSection";
import { DolarLinkedSection } from "./DolarLinkedSection";
import { DrawerSensibilidadBono } from "./DrawerSensibilidadBono";
import { KpiStripBonos } from "./KpiStripBonos";
import { LecapsCurvaSection } from "./LecapsCurvaSection";
import { LecapsSection } from "./LecapsSection";

type Segmento = "resumen" | "pesos" | "cer" | "harddollar" | "dolarlinked";

const SEGMENTOS: { id: Segmento; etiqueta: string }[] = [
  { id: "resumen", etiqueta: "Resumen y curvas" },
  { id: "pesos", etiqueta: "Pesos tasa fija" },
  { id: "cer", etiqueta: "CER" },
  { id: "harddollar", etiqueta: "Hard dollar" },
  { id: "dolarlinked", etiqueta: "Dólar linked" },
];

const claseTab = (activo: boolean) =>
  `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors sm:min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
    activo
      ? "border-accent bg-accent/15 text-accent"
      : "border-border/60 text-muted-foreground hover:border-accent/50 hover:text-foreground"
  }`;

interface BonosTabsProps {
  bonos: { filas: BonoFila[] | null; error: string | null };
  lecaps: { filas: LecapFila[] | null; error: string | null };
  dolarMep: { compra: number; venta: number } | null;
  dolarCcl: number | null;
  cauciones: { filas: FilaCaucion[] | null; error: string | null };
  riesgoPais: EstadoDato<RiesgoPais>;
  cer: { cotizaciones: FilaCotizacion[] | null; error: string | null };
  dolarLinked: { filas: FilaCotizacion[] | null; error: string | null };
}

/** Navegación entre los 5 segmentos del panel de deuda soberana — ver auditoría del panel de bonos para qué dato real respalda a cada uno. */
export function BonosTabs({ bonos, lecaps, dolarMep, dolarCcl, cauciones, riesgoPais, cer, dolarLinked }: BonosTabsProps) {
  const [segmento, setSegmento] = useState<Segmento>("resumen");
  const [sensibilidad, setSensibilidad] = useState<{ ticker: string; precioSucio: number; monedaIndexada?: boolean } | null>(null);

  const kpiHardDollar = construirKpiHardDollar(bonos.filas);
  const kpiTasaCorta = construirKpiTasaCortaPesos(lecaps.filas, cauciones.filas);
  const kpiDolarImplicito = construirKpiDolarImplicito(dolarMep?.venta ?? null, dolarCcl);
  const kpiProximosVencimientos = construirProximosVencimientos(bonos.filas, lecaps.filas);

  return (
    <div className="flex flex-col gap-5 max-sm:gap-4">
      <nav aria-label="Segmento de deuda soberana" className="flex flex-wrap gap-2">
        {SEGMENTOS.map(({ id, etiqueta }) => (
          <button key={id} type="button" aria-pressed={segmento === id} onClick={() => setSegmento(id)} className={claseTab(segmento === id)}>
            {etiqueta}
          </button>
        ))}
      </nav>

      {segmento === "resumen" && (
        <Modulo titulo="Resumen y curvas" descripcion="Pulso del día de la deuda soberana argentina" Icono={Calculator}>
          <div className="flex flex-col gap-6">
            <KpiStripBonos
              riesgoPais={riesgoPais}
              hardDollar={kpiHardDollar}
              tasaCortaPesos={kpiTasaCorta}
              dolarImplicito={kpiDolarImplicito}
              proximosVencimientos={kpiProximosVencimientos}
            />
            <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
              <BonosCurvaSection {...bonos} seccion="ley local" titulo="Curva hard dollar — Ley local" />
              <BonosCurvaSection {...bonos} seccion="ley new york" titulo="Curva hard dollar — Ley extranjera" />
            </div>
          </div>
        </Modulo>
      )}

      {segmento === "pesos" && (
        <Modulo titulo="Pesos tasa fija — LECAPs/BONCAPs" descripcion="Precio, TEM/TNA y carry trade en pesos" Icono={Calculator}>
          <div className="flex flex-col gap-6">
            <LecapsSection {...lecaps} />
            <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
              <LecapsCurvaSection {...lecaps} />
              <CarryTradeSection {...lecaps} dolarMep={dolarMep} />
            </div>
          </div>
        </Modulo>
      )}

      {segmento === "cer" && (
        <Modulo
          titulo="CER — BONCER/LECER/DICP/PARP/TZX"
          descripcion="Cotización en vivo de IOL + cronograma oficial donde está verificado"
          Icono={Calculator}
        >
          <CerSection cotizaciones={cer.cotizaciones} error={cer.error} />
        </Modulo>
      )}

      {segmento === "harddollar" && (
        <Modulo titulo="Hard dollar — AL/GD/BOPREAL" descripcion="Precio, TIR, duration y convexidad en dólares" Icono={Calculator}>
          <BonosSheetSection
            filas={bonos.filas}
            error={bonos.error}
            onVerSensibilidad={(ticker, precioSucio) => setSensibilidad({ ticker, precioSucio })}
          />
        </Modulo>
      )}

      {segmento === "dolarlinked" && (
        <Modulo titulo="Dólar linked" descripcion="Cotización en vivo de IOL — universo acotado a lo que reconoce Docta" Icono={Calculator}>
          <DolarLinkedSection
            filas={dolarLinked.filas}
            error={dolarLinked.error}
            onVerSensibilidad={(ticker, precioSucio) => setSensibilidad({ ticker, precioSucio, monedaIndexada: true })}
          />
        </Modulo>
      )}

      <DrawerSensibilidadBono seleccion={sensibilidad} onClose={() => setSensibilidad(null)} />
    </div>
  );
}
