/** GET /futures/data/openInterestHist?symbol=X&period=...&limit=... — un punto por período. */
export interface BinanceOpenInterestHistPoint {
  symbol: string;
  sumOpenInterest: string;
  sumOpenInterestValue: string;
  timestamp: number;
}

/** GET /fapi/v1/premiumIndex?symbol=X */
export interface BinancePremiumIndex {
  symbol: string;
  lastFundingRate: string;
  time: number;
}

/** GET /fapi/v1/fundingRate?symbol=X&limit=N */
export interface BinanceFundingRateHistPoint {
  symbol: string;
  fundingTime: number;
  fundingRate: string;
}

/** GET /futures/data/globalLongShortAccountRatio?symbol=X&period=...&limit=... */
export interface BinanceLongShortRatioPoint {
  symbol: string;
  longAccount: string;
  shortAccount: string;
  longShortRatio: string;
  timestamp: number;
}
