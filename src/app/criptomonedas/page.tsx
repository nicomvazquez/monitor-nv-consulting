import type { Metadata } from "next";
import { ScreenerCriptoController } from "@/components/cryptos/ScreenerCriptoController";
import { KpiStripOnChain } from "@/components/cryptos/KpiStripOnChain";
import { getKpisOnChainCripto } from "@/lib/cripto/onChainKpis";
import { getFilasScreenerCripto } from "@/lib/cripto/screenerDatos";

/** Dashboard en vivo (precio por WebSocket + OI/fees/técnicos que cambian de un pedido a otro) — nunca tiene sentido pre-renderizarlo estático en el build. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Screener On-Chain & Fundamentales",
  description: "Screener de las 30 criptomonedas más importantes: On-Chain/Fundamentales, Técnico/Ejecución y Tokenomics/Unlocks, con TVL, fees, RSI y más.",
};

export default async function CriptomonedasPage() {
  const [filas, kpis] = await Promise.all([getFilasScreenerCripto(), getKpisOnChainCripto()]);

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Screener On-Chain &amp; Fundamentales</h1>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Las 30 más importantes por market cap: precio en vivo (Binance) + TVL, fees, FDV y técnicos (DefiLlama/CoinGecko/klines). Hacé click en
          una moneda para ver su detalle.
        </p>
      </div>

      <KpiStripOnChain kpis={kpis} />

      <ScreenerCriptoController filasIniciales={filas} />
    </main>
  );
}
