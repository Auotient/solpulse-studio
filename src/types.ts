export type NarrativeKey = 'rwa' | 'core' | 'ai' | 'stables' | 'meme';

export interface SolanaMarketPool {
  address: string;
  name: string;
  baseSymbol: string;
  quoteSymbol: string;
  dex: string;
  priceUsd: number;
  change1h: number;
  change24h: number;
  reserveUsd: number;
  volume24hUsd: number;
  buys24h: number;
  sells24h: number;
  narrative: NarrativeKey;
}

export interface NarrativeMetric {
  key: NarrativeKey;
  label: string;
  tagline: string;
  color: string;
  poolCount: number;
  totalVolume24hUsd: number;
  totalReserveUsd: number;
  volumeSharePct: number;
  weightedChange24hPct: number;
  netBuyPressurePct: number; // >50 means net buyers
  topPool: SolanaMarketPool | null;
}

export interface DexVenueShare {
  dex: string;
  volume24hUsd: number;
  sharePct: number;
  poolCount: number;
}

export interface MarketPulseReport {
  generatedAtIso: string;
  solPriceUsd: number;
  totalSampleVolume24hUsd: number;
  totalSampleReserveUsd: number;
  poolCount: number;
  narratives: NarrativeMetric[];
  dexShares: DexVenueShare[];
  topGainers: SolanaMarketPool[];
  topVolume: SolanaMarketPool[];
  headlineInsight: string;
}
