"use client";

import { useEffect, useState } from "react";
import type { DatosPulsoCripto } from "@/lib/cripto/pulso";
import type { EstadoDato } from "@/lib/cripto/estado";
import { CalculadoraArbitrajeCripto } from "./CalculadoraArbitrajeCripto";
import { ContextoArgentinaSection } from "./ContextoArgentinaSection";
import { HeaderPulsoCripto } from "./HeaderPulsoCripto";
import { KpiStripPulso } from "./KpiStripPulso";
import { LiquidacionesSection } from "./LiquidacionesSection";
import { OiFundingChart } from "./OiFundingChart";
import { RotacionNarrativasSection } from "./RotacionNarrativasSection";
import { StablecoinsCorrelacionSection } from "./StablecoinsCorrelacionSection";

function construirAlerta(datos: DatosPulsoCripto): string | null {
  if (datos.derivados.estado !== "missing" && datos.derivados.estado !== "error") {
    const funding = datos.derivados.valor.fundingPromedioOiWeightedPct;
    if (Math.abs(funding) > 0.02) {
      return `Funding ${funding >= 0 ? "muy positivo" : "muy negativo"} (${funding >= 0 ? "+" : ""}${funding.toFixed(3)}%)`;
    }
  }
  if (datos.narrativas.estado === "ok" && datos.narrativas.valor.length > 0) {
    const lider = datos.narrativas.valor[0];
    if (lider.variacion24hPct > 3) return `${lider.etiqueta} lidera el día (${lider.variacion24hPct >= 0 ? "+" : ""}${lider.variacion24hPct.toFixed(1)}%)`;
  }
  return null;
}

/** No cuenta `liquidaciones24h` (siempre "missing" a propósito, ver `lib/cripto/pulso.ts`) ni campos derivados puros (`basisAnualizadaPct`, `crowdedTrades`, correlaciones) — esos no tienen una fuente propia que pueda fallar. */
function resumenEstado(datos: DatosPulsoCripto): { ok: boolean; detalle: string } {
  const fuentes: EstadoDato<unknown>[] = [
    datos.mercadoGlobal,
    datos.fearGreed,
    datos.dolarCriptoArs,
    datos.derivados,
    datos.longShortRatio,
    datos.topLongShortRatio,
    datos.narrativas,
    datos.exchangesArs,
    datos.stablecoins,
  ];
  const problemas = fuentes.filter((f) => f.estado !== "ok").length;
  return problemas === 0
    ? { ok: true, detalle: "Todas las fuentes respondieron." }
    : { ok: false, detalle: `${problemas} de ${fuentes.length} fuentes con demora, dato parcial o error.` };
}

export function PulsoGlobalSection({ datos }: { datos: DatosPulsoCripto }) {
  const [unidad, setUnidad] = useState<"usd" | "ars">("usd");
  const [guiaDidactica, setGuiaDidactica] = useState(false);
  const [horaActualizacion, setHoraActualizacion] = useState<string | null>(null);

  useEffect(() => {
    // El servidor no conoce la hora local del navegador: se pinta recién tras el montaje en el cliente,
    // para no desalinear el HTML server-rendered con el primer render del cliente.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- valor de solo-cliente (reloj del navegador), no hay "último estado" que sincronizar
    setHoraActualizacion(new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }));
  }, []);

  const tasaArs = datos.dolarCriptoArs.estado === "ok" ? datos.dolarCriptoArs.valor.mejorReferencia.venta : null;

  return (
    <div className="flex flex-col gap-5 max-sm:gap-4">
      <HeaderPulsoCripto
        unidad={unidad}
        onUnidadChange={setUnidad}
        guiaDidactica={guiaDidactica}
        onGuiaDidacticaChange={setGuiaDidactica}
        alerta={construirAlerta(datos)}
        horaActualizacion={horaActualizacion}
        estado={resumenEstado(datos)}
      />
      <KpiStripPulso datos={datos} unidad={unidad} tasaArs={tasaArs} guiaDidactica={guiaDidactica} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <div className="flex flex-col gap-5 rounded-xl border border-border/50 p-3 sm:p-4">
          <div>
            <h3 className="mb-1.5 text-sm font-semibold text-foreground">Open interest vs. funding — 30 días</h3>
            <OiFundingChart historiales={datos.historialOiFunding} unidad={unidad} tasaArs={tasaArs} guiaDidactica={guiaDidactica} />
          </div>
          <LiquidacionesSection
            longShortRatio={datos.longShortRatio}
            topLongShortRatio={datos.topLongShortRatio}
            crowdedTrades={datos.crowdedTrades}
            motivoLiquidaciones={datos.liquidaciones24h.estado === "missing" ? (datos.liquidaciones24h.detalle ?? "") : ""}
            guiaDidactica={guiaDidactica}
          />
          <RotacionNarrativasSection narrativas={datos.narrativas} guiaDidactica={guiaDidactica} />
        </div>

        <div className="flex flex-col gap-5 rounded-xl border border-border/50 p-3 sm:p-4">
          <ContextoArgentinaSection
            dolarCriptoArs={datos.dolarCriptoArs}
            exchangesArs={datos.exchangesArs}
            mep={datos.mep}
            ccl={datos.ccl}
            guiaDidactica={guiaDidactica}
          />
          <CalculadoraArbitrajeCripto exchangesArs={datos.exchangesArs} mep={datos.mep} guiaDidactica={guiaDidactica} />
          <StablecoinsCorrelacionSection
            stablecoins={datos.stablecoins}
            correlacionBtcNasdaq={datos.correlacionBtcNasdaq}
            correlacionBtcOro={datos.correlacionBtcOro}
            guiaDidactica={guiaDidactica}
          />
        </div>
      </div>
    </div>
  );
}
