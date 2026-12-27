import type { RiesgoPais } from "@/lib/argentinadatos/types";
import type { PuntoHistoricoBcra } from "@/lib/bcra/historico";
import { formatPrice, formatTasa } from "@/lib/format";
import { formatFechaDiaMes, formatFechaMensual } from "@/lib/macro/formato";
import { configDe } from "@/lib/macro/seriesConfig";
import { recortarPorRango, type RangoTiempo } from "@/lib/macro/rango";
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
 * Las 6 anclas pedidas explícitamente (Riesgo país, IPC mensual, IPC
 * interanual, TC mayorista, TC minorista, Reservas): se arman acá en vez de
 * reusar `MACRO_GRUPOS_LOCAL`, porque mezclan dos formas de dato distintas
 * (BCRA/INDEC vía `BcraVariable` + riesgo país vía su propio tipo), cosa que
 * el resto del panel no necesita.
 */
export function FranjaKpis({
  riesgoPais,
  historicoRiesgoPais,
  tcMinorista,
  historicoTcMinorista,
  tcMayorista,
  historicoTcMayorista,
  reservas,
  historicoReservas,
  ipcMensual,
  historicoIpcMensual,
  ipcInteranual,
  historicoIpcInteranual,
  rango,
  guiaDidactica,
}: {
  riesgoPais: RiesgoPais | null;
  historicoRiesgoPais: PuntoFechaValor[];
  tcMinorista: number | null;
  historicoTcMinorista: PuntoHistoricoBcra[];
  tcMayorista: number | null;
  historicoTcMayorista: PuntoHistoricoBcra[];
  reservas: number | null;
  historicoReservas: PuntoHistoricoBcra[];
  ipcMensual: number | null;
  historicoIpcMensual: PuntoHistoricoBcra[];
  ipcInteranual: number | null;
  historicoIpcInteranual: PuntoHistoricoBcra[];
  rango: RangoTiempo;
  guiaDidactica: boolean;
}) {
  const anclas: AnclaDefinicion[] = [];

  if (riesgoPais) {
    anclas.push({
      label: "Riesgo país",
      value: `${riesgoPais.valor.toLocaleString("es-AR")} pb`,
      fecha: formatFechaDiaMes(riesgoPais.fecha),
      frecuencia: "Diaria",
      puntos: recortarPorRango(historicoRiesgoPais, rango),
      tipoVariacion: "porcentual",
      descripcionCorta: "Sobretasa que pagaría Argentina por endeudarse en dólares frente al Tesoro de EE.UU. — en puntos básicos (pb), cada 100 son 1 punto porcentual.",
    });
  }

  if (ipcMensual !== null && historicoIpcMensual.length > 0) {
    anclas.push({
      label: "IPC mensual",
      value: formatTasa(ipcMensual),
      fecha: formatFechaMensual(historicoIpcMensual[historicoIpcMensual.length - 1].fecha),
      frecuencia: "Mensual",
      puntos: recortarPorRango(historicoIpcMensual, rango),
      tipoVariacion: "puntos",
      descripcionCorta: configDe(27)?.descripcionCorta,
    });
  }

  if (ipcInteranual !== null && historicoIpcInteranual.length > 0) {
    anclas.push({
      label: "IPC interanual",
      value: formatTasa(ipcInteranual),
      fecha: formatFechaMensual(historicoIpcInteranual[historicoIpcInteranual.length - 1].fecha),
      frecuencia: "Mensual",
      puntos: recortarPorRango(historicoIpcInteranual, rango),
      tipoVariacion: "puntos",
      descripcionCorta: configDe(28)?.descripcionCorta,
    });
  }

  if (tcMayorista !== null && historicoTcMayorista.length > 0) {
    anclas.push({
      label: "TC mayorista",
      value: `$ ${formatPrice(tcMayorista)}`,
      fecha: formatFechaDiaMes(historicoTcMayorista[historicoTcMayorista.length - 1].fecha),
      frecuencia: "Diaria",
      puntos: recortarPorRango(historicoTcMayorista, rango),
      tipoVariacion: "porcentual",
      descripcionCorta: configDe(5)?.descripcionCorta,
    });
  }

  if (tcMinorista !== null && historicoTcMinorista.length > 0) {
    anclas.push({
      label: "TC minorista",
      value: `$ ${formatPrice(tcMinorista)}`,
      fecha: formatFechaDiaMes(historicoTcMinorista[historicoTcMinorista.length - 1].fecha),
      frecuencia: "Diaria",
      puntos: recortarPorRango(historicoTcMinorista, rango),
      tipoVariacion: "porcentual",
      descripcionCorta: configDe(4)?.descripcionCorta,
    });
  }

  if (reservas !== null && historicoReservas.length > 0) {
    anclas.push({
      label: "Reservas internacionales",
      value: `US$ ${formatPrice(reservas)} M`,
      fecha: formatFechaDiaMes(historicoReservas[historicoReservas.length - 1].fecha),
      frecuencia: "Diaria",
      puntos: recortarPorRango(historicoReservas, rango),
      tipoVariacion: "porcentual",
      descripcionCorta: configDe(1)?.descripcionCorta,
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
