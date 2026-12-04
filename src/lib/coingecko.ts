import type { SolanaMarketPool } from '../types';
import { classifyNarrative } from './narratives';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const TTL_MS = 45_000;

function getApiConfig(): { baseUrl: string; headers: Record<string, string>; label: string } {
  const apiKey = (import.meta.env.VITE_COINGECKO_API_KEY || '').trim();
  const tier = (import.meta.env.VITE_COINGECKO_API_TIER || 'demo').trim().toLowerCase();
  if (apiKey && tier === 'pro') {
    return {
      baseUrl: 'https://pro-api.coingecko.com/api/v3/onchain',
      headers: { 'x-cg-pro-api-key': apiKey, Accept: 'application/json' },
      label: 'CoinGecko Pro API',
    };
  }
  if (apiKey) {
    return {
      baseUrl: 'https://api.coingecko.com/api/v3/onchain',
      headers: { 'x-cg-demo-api-key': apiKey, Accept: 'application/json' },
      label: 'CoinGecko Demo API',
    };
  }
  return {
    baseUrl: 'https://api.geckoterminal.com/api/v2',
    headers: { Accept: 'application/json;version=20230302' },
    label: 'CoinGecko On-Chain API',
  };
}

async function fetchJson<T>(path: string): Promise<{ data: T; label: string }> {
  const now = Date.now();
  const cfg = getApiConfig();
  const hit = cache.get(path);
  if (hit && hit.expiresAt > now) {
    return { data: hit.data as T, label: cfg.label };
  }

  const doFetch = async (base: string, headers: Record<string, string>) => {
    const res = await fetch(`${base}${path}`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  };

  try {
    const data = await doFetch(cfg.baseUrl, cfg.headers);
    cache.set(path, { data, expiresAt: now + TTL_MS });
    return { data, label: cfg.label };
  } catch (err) {
    if (cfg.baseUrl !== 'https://api.geckoterminal.com/api/v2') {
      const data = await doFetch('https://api.geckoterminal.com/api/v2', {
        Accept: 'application/json;version=20230302',
      });
      cache.set(path, { data, expiresAt: now + TTL_MS });
      return { data, label: 'CoinGecko On-Chain API' };
    }
    throw err;
  }
}

interface RawPool {
  attributes: {
    address: string;
    name: string;
    base_token_price_usd?: string | null;
    reserve_in_usd?: string | null;
    price_change_percentage?: { h1?: string; h24?: string };
    volume_usd?: { h24?: string };
    transactions?: { h24?: { buys?: number; sells?: number } };
  };
  relationships?: {
    dex?: { data?: { id?: string } };
  };
}

function mapPool(raw: RawPool): SolanaMarketPool {
  const a = raw.attributes;
  const cleanName = (a.name || 'TOKEN / SOL').replace(/\s+\d+(?:\.\d+)?%$/, '');
  const parts = cleanName.split('/').map((s) => s.trim());
  const baseSymbol = parts[0] || 'TOKEN';
  const quoteSymbol = parts[1] || 'SOL';
  return {
    address: a.address,
    name: cleanName,
    baseSymbol,
    quoteSymbol,
    dex: raw.relationships?.dex?.data?.id || 'solana-dex',
    priceUsd: Number(a.base_token_price_usd || 0),
    change1h: Number(a.price_change_percentage?.h1 || 0),
    change24h: Number(a.price_change_percentage?.h24 || 0),
    reserveUsd: Number(a.reserve_in_usd || 0),
    volume24hUsd: Number(a.volume_usd?.h24 || 0),
    buys24h: Number(a.transactions?.h24?.buys || 0),
    sells24h: Number(a.transactions?.h24?.sells || 0),
    narrative: classifyNarrative(baseSymbol, quoteSymbol, cleanName),
  };
}

export async function fetchSolanaNarrativeDataset(): Promise<{
  pools: SolanaMarketPool[];
  solPriceUsd: number;
  providerLabel: string;
}> {
  const [trending, topVol, solPrice] = await Promise.all([
    fetchJson<{ data: RawPool[] }>('/networks/solana/trending_pools?page=1'),
    fetchJson<{ data: RawPool[] }>('/networks/solana/pools?page=1&sort=h24_volume_usd_desc'),
    fetchSolPrice(),
  ]);

  const byAddr = new Map<string, SolanaMarketPool>();
  for (const raw of [...(topVol.data.data || []), ...(trending.data.data || [])]) {
    const mapped = mapPool(raw);
    if (mapped.reserveUsd < 5_000 || mapped.volume24hUsd <= 0) continue;
    if (!byAddr.has(mapped.address)) {
      byAddr.set(mapped.address, mapped);
    }
  }

  return {
    pools: [...byAddr.values()],
    solPriceUsd: solPrice,
    providerLabel: topVol.label,
  };
}

async function fetchSolPrice(): Promise<number> {
  try {
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd',
    );
    if (res.ok) {
      const json = (await res.json()) as { solana?: { usd?: number } };
      if (json.solana?.usd) return json.solana.usd;
    }
  } catch {
    // fallback
  }
  return 72;
}
