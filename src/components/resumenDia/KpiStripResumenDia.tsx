import { CeldaEstadoDato } from "@/components/cripto/CeldaEstadoDato";
import { formatPercent, formatPrice } from "@/lib/format";
import type { DatosResumenDia } from "@/lib/resumenDia/datos";

function Tarjeta({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[112px] flex-col gap-1.5 rounded-xl border border-border bg-card/40 px-3 py-2.5 transition-colors hover:border-accent/25">
      {children}
    </div>
  );
}
function Etiqueta({ children }: { children: React.ReactNode }) {
  return <p className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">{children}</p>;
}
function Valor({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-lg font-bold tabular-nums text-foreground">{children}</p>;
}
function Detalle({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <p className="text-[0.7rem] text-muted-foreground/80" title={title}>
      {children}
    </p>
  );
}

function colorVariacion(v: number | null): string {
  if (v === null) return "";
  return v > 0 ? "text-emerald-400" : v < 0 ? "text-red-400" : "";
}

export function KpiStripResumenDia({ datos }: { datos: DatosResumenDia }) {
  const { dolares, merval, cedears, bonos, riesgoPais, cripto } = datos;

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      <Tarjeta>
        <Etiqueta>Dólar blue</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={dolares} formatear={(v) => formatPrice(v.blue.venta)} />
        </Valor>
        {dolares.estado === "ok" ? (
          <Detalle title="Precios de venta. Brecha = blue vs. oficial.">
            Oficial {formatPrice(dolares.valor.oficial.venta)} · MEP {formatPrice(dolares.valor.mep.venta)} · CCL{" "}
            {formatPrice(dolares.valor.ccl.venta)} · Brecha {formatPercent(dolares.valor.brechaBlueOficialPct)}
          </Detalle>
        ) : (
          <Detalle>{dolares.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Panel Líder</Etiqueta>
        <Valor>
          <span className={colorVariacion(merval.estado === "ok" ? merval.valor.proxyPonderado : null)}>
            <CeldaEstadoDato dato={merval} formatear={(v) => (v.proxyPonderado !== null ? formatPercent(v.proxyPonderado) : "N/D")} />
          </span>
        </Valor>
        {merval.estado === "ok" ? (
          <Detalle title="Promedio de variaciones ponderado por operaciones del día (proxy, no el índice real).">
            {merval.valor.breadth.subas} subas · {merval.valor.breadth.bajas} bajas
          </Detalle>
        ) : (
          <Detalle>{merval.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>CEDEARs</Etiqueta>
        <Valor>
          <span className={colorVariacion(cedears.estado === "ok" ? cedears.valor.proxyPonderado : null)}>
            <CeldaEstadoDato dato={cedears} formatear={(v) => (v.proxyPonderado !== null ? formatPercent(v.proxyPonderado) : "N/D")} />
          </span>
        </Valor>
        {cedears.estado === "ok" ? (
          <Detalle title="Promedio de variaciones ponderado por operaciones del día (proxy).">
            {cedears.valor.breadth.subas} subas · {cedears.valor.breadth.bajas} bajas
          </Detalle>
        ) : (
          <Detalle>{cedears.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Bonos soberanos USD</Etiqueta>
        <Valor>
          <span className={colorVariacion(bonos.estado === "ok" ? bonos.valor.proxyPonderado : null)}>
            <CeldaEstadoDato dato={bonos} formatear={(v) => (v.proxyPonderado !== null ? formatPercent(v.proxyPonderado) : "N/D")} />
          </span>
        </Valor>
        {bonos.estado === "ok" ? (
          <Detalle title="Promedio de variaciones ponderado por operaciones del día (proxy).">
            {bonos.valor.breadth.subas} subas · {bonos.valor.breadth.bajas} bajas
          </Detalle>
        ) : (
          <Detalle>{bonos.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Riesgo país</Etiqueta>
        <Valor>
          <CeldaEstadoDato dato={riesgoPais} formatear={(v) => `${v.valor}`} />
        </Valor>
        {riesgoPais.estado === "ok" ? (
          <Detalle title="Dato diario de ArgentinaDatos/JP Morgan — no se actualiza intradía.">
            {riesgoPais.valor.deltaPct !== null ? (
              <span className={colorVariacion(-riesgoPais.valor.deltaPct)}>vs. dato anterior {formatPercent(riesgoPais.valor.deltaPct)}</span>
            ) : (
              "Sin dato anterior para comparar"
            )}
          </Detalle>
        ) : (
          <Detalle>{riesgoPais.detalle}</Detalle>
        )}
      </Tarjeta>

      <Tarjeta>
        <Etiqueta>Cripto (BTC)</Etiqueta>
        <Valor>
          <span className={colorVariacion(cripto.btcVariacion24hPct)}>
            {cripto.btcVariacion24hPct !== null ? formatPercent(cripto.btcVariacion24hPct) : <span className="text-muted-foreground/50">N/D</span>}
          </span>
        </Valor>
        <Detalle title="Fear & Greed: alternative.me. Brecha: dólar cripto (CriptoYa) vs. MEP.">
          {cripto.fearGreed ? `F&G ${cripto.fearGreed.puntaje} (${cripto.fearGreed.clasificacion})` : "F&G N/D"}
          {cripto.dolarCripto.estado === "ok" && <> · vs. MEP {formatPercent(cripto.dolarCripto.valor.brechaVsMepPct)}</>}
        </Detalle>
      </Tarjeta>
    </div>
  );
}
