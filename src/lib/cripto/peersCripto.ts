import { getCryptosCompletas } from "@/lib/binance/cryptos";
import { CRYPTOS_NOMBRES } from "@/lib/binance/config";
import { getMercadoTop30 } from "@/lib/coingecko/mercadoGlobal";
import { COINGECKO_ID_POR_SIMBOLO } from "@/lib/coingecko/config";
import { CATEGORIA_POR_SIMBOLO, type CategoriaCripto } from "./categorias";

const MAX_PARES = 6;

export interface PeerCripto {
  simbolo: string;
  nombre: string;
  precioUsd: number | null;
  variacion24hPct: number | null;
  marketCapUsd: number | null;
}

export interface ComparadorCripto {
  categoria: CategoriaCripto;
  pares: PeerCripto[];
}

/**
 * Pares de la misma categoría (`CATEGORIA_POR_SIMBOLO`, curada a mano —
 * mismo criterio que el filtro "L1/L2/DeFi/AI-RWA" del screener) entre las
 * 30 monedas que ya mostramos. Reusa el batch de Binance (precio/var24h) y
 * CoinGecko (market cap) que ya se piden en otros lados — no agrega un
 * pedido pesado de técnicos/derivados por par, a diferencia del screener
 * completo: acá solo hace falta lo necesario para listar y ordenar pares.
 * `null` si el símbolo no tiene categoría reconocida ("Otro") o no hay
 * ningún otro símbolo en su misma categoría.
 */
export async function getComparadorCripto(simbolo: string): Promise<ComparadorCripto | null> {
  const simboloNormalizado = simbolo.toUpperCase() as keyof typeof CATEGORIA_POR_SIMBOLO;
  const categoria = CATEGORIA_POR_SIMBOLO[simboloNormalizado];
  if (!categoria || categoria === "Otro") return null;

  const candidatos = (Object.keys(CATEGORIA_POR_SIMBOLO) as (keyof typeof CATEGORIA_POR_SIMBOLO)[]).filter(
    (candidato) => candidato !== simboloNormalizado && CATEGORIA_POR_SIMBOLO[candidato] === categoria,
  );
  if (candidatos.length === 0) return null;

  const [base, mercado] = await Promise.all([getCryptosCompletas(), getMercadoTop30().catch(() => [])]);
  const mercadoPorSimbolo = new Map(
    mercado.map((m) => {
      const simbolo = Object.entries(COINGECKO_ID_POR_SIMBOLO).find(([, id]) => id === m.id)?.[0];
      return [simbolo, m] as const;
    }),
  );

  const pares: PeerCripto[] = candidatos.slice(0, MAX_PARES).map((candidato) => {
    const cripto = base.find((c) => c.simbolo === candidato);
    const cg = mercadoPorSimbolo.get(candidato);
    return {
      simbolo: candidato,
      nombre: CRYPTOS_NOMBRES[candidato],
      precioUsd: cripto?.ultimoPrecio ?? null,
      variacion24hPct: cripto?.variacionPorcentual ?? cg?.price_change_percentage_24h ?? null,
      marketCapUsd: cg?.market_cap ?? null,
    };
  });

  return { categoria, pares };
}
