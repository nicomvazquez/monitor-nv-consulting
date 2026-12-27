import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { formatPrice } from "@/lib/format";
import { formatFechaDiaMes, formatFechaMensual } from "@/lib/macro/formato";
import { recortarPorRango, type RangoTiempo } from "@/lib/macro/rango";
import { configInternacionalDe } from "@/lib/macro/seriesConfigInternacional";
import { TarjetaAncla } from "./TarjetaAncla";

interface PuntoFechaValor {
  fecha: string;
  valor: number;
}

interface AnclaDefinicion {
  label: string;
  value: string;
  fecha: string;
  frecuencia: string;
  puntos: PuntoFechaValor[];
  tipoVariacion: "porcentual" | "puntos";
  descripcionCorta?: string;
}

function calcularDelta(puntos: PuntoFechaValor[], tipoVariacion: "porcentual" | "puntos"): number | null {
  if (puntos.length < 2) return null;
  const primero = puntos[0].valor;
  const ultimo = puntos[puntos.length - 1].valor;
  return tipoVariacion === "puntos" ? ultimo - primero : ((ultimo - primero) / primero) * 100;
}

/**
 * Las 6 anclas del panel Internacional — mismo rol que `FranjaKpis` en el
 * Local, con series de FRED (diarias/mensuales) y Yahoo Finance (diarias)
 * en vez de BCRA/INDEC.
 */
export function FranjaKpisInternacional({
  vix,
  historicoVix,
  sp500,
  historicoSp500,
  dxy,
  historicoDxy,
  ust10y,
  historicoUst10y,
  fedFunds,
  historicoFedFunds,
  cpi,
  historicoCpi,
  rango,
  guiaDidactica,
}: {
  vix: number | null;
  historicoVix: PuntoHistoricoBcra[];
  sp500: number | null;
  historicoSp500: PuntoHistoricoBcra[];
  dxy: number | null;
  historicoDxy: PuntoHistoricoBcra[];
  ust10y: number | null;
  historicoUst10y: PuntoHistoricoBcra[];
  fedFunds: number | null;
  historicoFedFunds: PuntoHistoricoBcra[];
  cpi: number | null;
  historicoCpi: PuntoHistoricoBcra[];
  rango: RangoTiempo;
  guiaDidactica: boolean;
}) {
  const anclas: AnclaDefinicion[] = [];

  if (vix !== null && historicoVix.length > 0) {
    anclas.push({
      label: "VIX",
      value: formatPrice(vix),
      fecha: formatFechaDiaMes(historicoVix[historicoVix.length - 1].fecha),
      frecuencia: "Diaria",
      puntos: recortarPorRango(historicoVix, rango),
      tipoVariacion: "porcentual",
      descripcionCorta: configInternacionalDe("VIX")?.descripcionCorta,
    });
  }

  if (sp500 !== null && historicoSp500.length > 0) {
    anclas.push({
      label: "S&P 500",
      value: formatPrice(sp500),
      fecha: formatFechaDiaMes(historicoSp500[historicoSp500.length - 1].fecha),
      frecuencia: "Diaria",
      puntos: recortarPorRango(historicoSp500, rango),
      tipoVariacion: "porcentual",
      descripcionCorta: configInternacionalDe("SP500")?.descripcionCorta,
    });
  }

  if (dxy !== null && historicoDxy.length > 0) {
    anclas.push({
      label: "Dólar índice (DXY)",
      value: formatPrice(dxy),
      fecha: formatFechaDiaMes(historicoDxy[historicoDxy.length - 1].fecha),
      frecuencia: "Diaria",
      puntos: recortarPorRango(historicoDxy, rango),
      tipoVariacion: "porcentual",
      descripcionCorta: configInternacionalDe("DXY")?.descripcionCorta,
    });
  }

  if (ust10y !== null && historicoUst10y.length > 0) {
    anclas.push({
      label: "UST 10Y",
      value: `${formatPrice(ust10y)}%`,
      fecha: formatFechaDiaMes(historicoUst10y[historicoUst10y.length - 1].fecha),
      frecuencia: "Diaria",
      puntos: recortarPorRango(historicoUst10y, rango),
      tipoVariacion: "puntos",
      descripcionCorta: configInternacionalDe("UST10Y")?.descripcionCorta,
    });
  }

  if (fedFunds !== null && historicoFedFunds.length > 0) {
    anclas.push({
      label: "Tasa de la Fed",
      value: `${formatPrice(fedFunds)}%`,
      fecha: formatFechaMensual(historicoFedFunds[historicoFedFunds.length - 1].fecha),
      frecuencia: "Mensual",
      puntos: recortarPorRango(historicoFedFunds, rango),
      tipoVariacion: "puntos",
      descripcionCorta: configInternacionalDe("FEDFUNDS")?.descripcionCorta,
    });
  }

  if (cpi !== null && historicoCpi.length > 0) {
    anclas.push({
      label: "Inflación CPI (i.a.)",
      value: `${formatPrice(cpi)}%`,
      fecha: formatFechaMensual(historicoCpi[historicoCpi.length - 1].fecha),
      frecuencia: "Mensual",
      puntos: recortarPorRango(historicoCpi, rango),
      tipoVariacion: "puntos",
      descripcionCorta: configInternacionalDe("CPI")?.descripcionCorta,
    });
  }

  if (anclas.length === 0) return null;

  return (
    <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      {anclas.map((ancla) => (
        <TarjetaAncla
          key={ancla.label}
          label={ancla.label}
          value={ancla.value}
          fecha={ancla.fecha}
          frecuencia={ancla.frecuencia}
          delta={calcularDelta(ancla.puntos, ancla.tipoVariacion)}
          sufijoDelta={ancla.tipoVariacion === "puntos" ? " p.p." : "%"}
          sparklinePuntos={ancla.puntos.map((p) => p.valor)}
          descripcionCorta={ancla.descripcionCorta}
          mostrarGuia={guiaDidactica}
        />
      ))}
    </section>
  );
}
