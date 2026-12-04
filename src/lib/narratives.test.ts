import { describe, expect, it } from 'vitest';
import {
  buildMarketPulseReport,
  classifyNarrative,
  generateNewsletterBrief,
  generateXThread,
} from './narratives';
import type { SolanaMarketPool } from '../types';

describe('SolPulse narratives analytics engine', () => {
  it('classifies RWA, Core, AI, Stables, and Memecoins cleanly', () => {
    expect(classifyNarrative('NVDAx', 'USDC', 'NVDAx / USDC')).toBe('rwa');
    expect(classifyNarrative('SOL', 'USDC', 'SOL / USDC')).toBe('core');
    expect(classifyNarrative('Grok AI', 'SOL', 'Grok AI / SOL')).toBe('ai');
    expect(classifyNarrative('USDT', 'USDC', 'USDT / USDC')).toBe('stables');
    expect(classifyNarrative('BONK', 'SOL', 'BONK / SOL')).toBe('meme');
  });

  it('aggregates volume share, weighted change, and DEX share accurately', () => {
    const pools: SolanaMarketPool[] = [
      {
        address: 'p1',
        name: 'SOL / USDC',
        baseSymbol: 'SOL',
        quoteSymbol: 'USDC',
        dex: 'orca',
        priceUsd: 72,
        change1h: 0.5,
        change24h: 4.0,
        reserveUsd: 18_000_000,
        volume24hUsd: 60_000_000,
        buys24h: 6000,
        sells24h: 4000,
        narrative: 'core',
      },
      {
        address: 'p2',
        name: 'NVDAx / USDC',
        baseSymbol: 'NVDAx',
        quoteSymbol: 'USDC',
        dex: 'raydium',
        priceUsd: 140,
        change1h: 1.2,
        change24h: 10.0,
        reserveUsd: 2_000_000,
        volume24hUsd: 20_000_000,
        buys24h: 900,
        sells24h: 600,
        narrative: 'rwa',
      },
      {
        address: 'p3',
        name: 'BONK / SOL',
        baseSymbol: 'BONK',
        quoteSymbol: 'SOL',
        dex: 'raydium',
        priceUsd: 0.00002,
        change1h: -1.0,
        change24h: -5.0,
        reserveUsd: 3_000_000,
        volume24hUsd: 20_000_000,
        buys24h: 500,
        sells24h: 500,
        narrative: 'meme',
      },
    ];

    const report = buildMarketPulseReport(pools, 72.0, '2026-12-03T12:00:00Z');
    expect(report.totalSampleVolume24hUsd).toBe(100_000_000);
    expect(report.narratives[0].key).toBe('core');
    expect(report.narratives[0].volumeSharePct).toBe(60);
    expect(report.narratives[0].netBuyPressurePct).toBe(60);
    expect(report.dexShares[0].dex).toBe('ORCA');
    expect(report.dexShares[0].sharePct).toBe(60);

    const thread = generateXThread(report);
    expect(thread).toContain('Solana On-Chain Pulse (2026-12-03)');
    expect(thread).toContain('@coingecko_api');

    const md = generateNewsletterBrief(report);
    expect(md).toContain('Powered by CoinGecko API');
  });
});
