import type { Metadata } from "next";
import { PulsoGlobalSection } from "@/components/cripto/PulsoGlobalSection";
import { getDatosPulsoCripto } from "@/lib/cripto/pulso";

export const metadata: Metadata = {
  title: "Radar Macro Cripto & Contexto AR",
  description:
    "Liquidez global, derivados (open interest, funding, long/short cuentas vs. top traders), rotación sectorial y brecha cambiaria local — dólar cripto vs. MEP/CCL, " +
    "arbitraje y flujo de stablecoins.",
};

export default async function TokenomicsPage() {
  const datos = await getDatosPulsoCripto();

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-6 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <PulsoGlobalSection datos={datos} />
    </main>
  );
}
