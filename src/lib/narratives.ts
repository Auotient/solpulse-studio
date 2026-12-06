import type {
  DexVenueShare,
  MarketPulseReport,
  NarrativeKey,
  NarrativeMetric,
  SolanaMarketPool,
} from '../types';

export const NARRATIVE_META: Record<
  NarrativeKey,
  { label: string; tagline: string; color: string }
> = {
  rwa: {
    label: 'Tokenized Stocks & RWA',
    tagline: 'On-chain equities, gold & treasury proxies on Solana',
    color: '#0f766e',
  },
  core: {
    label: 'SOL & DeFi Core',
    tagline: 'Blue-chip Solana liquidity, LSTs & DEX infrastructure',
    color: '#1d4ed8',
  },
  ai: {
    label: 'AI & Agent Tokens',
    tagline: 'Autonomous agent & AI-narrative Solana liquidity',
    color: '#7c3aed',
  },
  stables: {
    label: 'Stablecoin Rails',
    tagline: 'USDC / USDT / PYUSD / USDG settlement velocity',
    color: '#047857',
  },
  meme: {
    label: 'Memecoins & Long-Tail',
    tagline: 'High-beta retail & cultural liquidity rotation',
    color: '#c2410c',
  },
};

const RWA_PATTERNS = [
  /nvda/i, /tsla/i, /aapl/i, /brk/i, /spy/i, /qqq/i, /msft/i, /goog/i, /amzn/i,
  /xaut/i, /paxg/i, /ondo/i, /usdy/i, /buidl/i, /stock/i, /rwa/i, /gold/i, /silver/i, /x$/i,
];
const STABLE_SET = new Set(['USDC', 'USDT', 'PYUSD', 'USDG', 'USDS', 'DAI', 'EURC', 'FDUSD']);
const CORE_SET = new Set([
  'SOL', 'WSOL', 'JUP', 'JTO', 'JITOSOL', 'MSOL', 'BSOL', 'RAY', 'ORCA', 'PYTH',
  'KMNO', 'DRIFT', 'RENDER', 'HNT', 'W', 'WBTC', 'CBBTC', 'WETH', 'INF',
]);
const AI_PATTERNS = [
  /\bai\b/i, /grok/i, /agent/i, /gpt/i, /llm/i, /neural/i, /bot/i, /goat/i,
  /ai16z/i, /zerebro/i, /griffain/i, /arc/i, /swarm/i, /claude/i, /gemini/i,
];

export function classifyNarrative(baseSymbol: string, quoteSymbol: string, pairName: string): NarrativeKey {
  const base = baseSymbol.normalize('NFKC').trim().toUpperCase();
  const quote = quoteSymbol.normalize('NFKC').trim().toUpperCase();
  const combined = `${base} ${quote} ${pairName.normalize('NFKC')}`;

  if (STABLE_SET.has(base) && STABLE_SET.has(quote)) return 'stables';
  if (base === quote && base.length >= 3) return 'stables';
  if (RWA_PATTERNS.some((re) => re.test(base) || re.test(quote))) {
    // Avoid misclassifying generic words ending in X unless it looks like tokenized equity/RWA
    if (/nvda|tsla|aapl|brk|spy|qqq|msft|goog|amzn|xaut|paxg|ondo|usdy|rwa|gold|silver|x$/i.test(base) || /nvda|tsla|aapl|brk|spy|qqq/i.test(quote)) {
      return 'rwa';
    }
  }
  if (AI_PATTERNS.some((re) => re.test(combined))) return 'ai';
  if (CORE_SET.has(base)) return 'core';
  return 'meme';
}

export function buildMarketPulseReport(
  pools: SolanaMarketPool[],
  solPriceUsd: number,
  nowIso: string = new Date().toISOString(),
): MarketPulseReport {
  const totalSampleVolume24hUsd = pools.reduce((s, p) => s + p.volume24hUsd, 0);
  const totalSampleReserveUsd = pools.reduce((s, p) => s + p.reserveUsd, 0);

  const byNarrative = new Map<NarrativeKey, SolanaMarketPool[]>();
  (Object.keys(NARRATIVE_META) as NarrativeKey[]).forEach((k) => byNarrative.set(k, []));
  for (const p of pools) {
    byNarrative.get(p.narrative)?.push(p);
  }

  const narratives: NarrativeMetric[] = (Object.keys(NARRATIVE_META) as NarrativeKey[])
    .map((key) => {
      const list = byNarrative.get(key) || [];
      const vol = list.reduce((s, p) => s + p.volume24hUsd, 0);
      const res = list.reduce((s, p) => s + p.reserveUsd, 0);
      const buys = list.reduce((s, p) => s + p.buys24h, 0);
      const sells = list.reduce((s, p) => s + p.sells24h, 0);
      const totalTx = buys + sells;
      const weightedChange =
        vol > 0
          ? list.reduce((s, p) => s + Math.max(-99, Math.min(400, p.change24h)) * p.volume24hUsd, 0) /
            vol
          : 0;
      const sortedByVol = [...list].sort((a, b) => b.volume24hUsd - a.volume24hUsd);

      return {
        key,
        label: NARRATIVE_META[key].label,
        tagline: NARRATIVE_META[key].tagline,
        color: NARRATIVE_META[key].color,
        poolCount: list.length,
        totalVolume24hUsd: vol,
        totalReserveUsd: res,
        volumeSharePct: totalSampleVolume24hUsd > 0 ? Number(((vol / totalSampleVolume24hUsd) * 100).toFixed(1)) : 0,
        weightedChange24hPct: Number(weightedChange.toFixed(1)),
        netBuyPressurePct: totalTx > 0 ? Number(((buys / totalTx) * 100).toFixed(1)) : 50,
        topPool: sortedByVol[0] || null,
      };
    })
    .filter((n) => n.poolCount > 0)
    .sort((a, b) => b.totalVolume24hUsd - a.totalVolume24hUsd);

  const dexMap = new Map<string, { vol: number; count: number }>();
  for (const p of pools) {
    const key = p.dex.toUpperCase();
    const cur = dexMap.get(key) || { vol: 0, count: 0 };
    cur.vol += p.volume24hUsd;
    cur.count += 1;
    dexMap.set(key, cur);
  }
  const dexShares: DexVenueShare[] = [...dexMap.entries()]
    .map(([dex, v]) => ({
      dex,
      volume24hUsd: v.vol,
      sharePct: totalSampleVolume24hUsd > 0 ? Number(((v.vol / totalSampleVolume24hUsd) * 100).toFixed(1)) : 0,
      poolCount: v.count,
    }))
    .sort((a, b) => b.volume24hUsd - a.volume24hUsd)
    .slice(0, 6);

  const topVolume = [...pools].sort((a, b) => b.volume24hUsd - a.volume24hUsd).slice(0, 6);
  const topGainers = [...pools]
    .filter((p) => p.reserveUsd >= 30_000 && p.change24h > 0)
    .sort((a, b) => b.change24h - a.change24h)
    .slice(0, 5);

  const leader = narratives[0];
  const topDex = dexShares[0];
  const headlineInsight = leader
    ? `${leader.label} leads Solana DEX flow today at ${leader.volumeSharePct}% of tracked 24h volume ($${fmtMoney(leader.totalVolume24hUsd)}), with ${topDex ? `${topDex.dex} capturing ${topDex.sharePct}% venue share` : 'broad multi-DEX activity'}.`
    : 'Live Solana narrative rotation powered by CoinGecko On-Chain API.';

  return {
    generatedAtIso: nowIso,
    solPriceUsd,
    totalSampleVolume24hUsd,
    totalSampleReserveUsd,
    poolCount: pools.length,
    narratives,
    dexShares,
    topGainers,
    topVolume,
    headlineInsight,
  };
}

export function fmtMoney(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toFixed(0);
}

export function generateXThread(report: MarketPulseReport): string {
  const dateStr = report.generatedAtIso.slice(0, 10);
  const lines = [
    `1/ Solana On-Chain Pulse (${dateStr}) — Where capital is rotating right now:`,
    '',
    `${report.headlineInsight}`,
    `Tracked ${report.poolCount} live Solana DEX pools ($${fmtMoney(report.totalSampleVolume24hUsd)} 24h vol | SOL $${report.solPriceUsd.toFixed(2)}).`,
    '',
    `2/ Narrative Rotation Breakdown:`,
    ...report.narratives.map(
      (n) =>
        `• ${n.label}: ${n.volumeSharePct}% vol share ($${fmtMoney(n.totalVolume24hUsd)}) · ${n.weightedChange24hPct >= 0 ? '+' : ''}${n.weightedChange24hPct}% weighted 24h · ${n.netBuyPressurePct}% buy flow`,
    ),
    '',
    `3/ Top Solana DEX Venues by 24h Flow:`,
    ...report.dexShares.slice(0, 4).map((d) => `• ${d.dex}: ${d.sharePct}% ($${fmtMoney(d.volume24hUsd)})`),
    '',
    `4/ Most Active Pools Today:`,
    ...report.topVolume
      .slice(0, 3)
      .map(
        (p) =>
          `• ${p.name} (${p.dex}): $${fmtMoney(p.volume24hUsd)} vol | $${fmtMoney(p.reserveUsd)} TVL | ${p.change24h >= 0 ? '+' : ''}${p.change24h.toFixed(1)}%`,
      ),
    '',
    `Generated live with SolPulse Studio · Data Powered by @coingecko_api`,
  ];
  return lines.join('\n');
}

export function generateNewsletterBrief(report: MarketPulseReport): string {
  const dateStr = report.generatedAtIso.slice(0, 10);
  return [
    `# Solana Narrative Rotation Brief — ${dateStr}`,
    '',
    `> **Key Takeaway:** ${report.headlineInsight}`,
    '',
    `**SOL Spot:** $${report.solPriceUsd.toFixed(2)} | **Tracked 24h DEX Volume:** $${fmtMoney(report.totalSampleVolume24hUsd)} | **Tracked Pool Reserves:** $${fmtMoney(report.totalSampleReserveUsd)}`,
    '',
    `## Sector Rotation Table`,
    `| Narrative | Pools | 24h Volume | Vol Share | Weighted 24h | Buy Flow | Top Pool |`,
    `|---|---:|---:|---:|---:|---:|---|`,
    ...report.narratives.map(
      (n) =>
        `| ${n.label} | ${n.poolCount} | $${fmtMoney(n.totalVolume24hUsd)} | ${n.volumeSharePct}% | ${n.weightedChange24hPct >= 0 ? '+' : ''}${n.weightedChange24hPct}% | ${n.netBuyPressurePct}% | ${n.topPool ? n.topPool.name : '-'} |`,
    ),
    '',
    `*Data Powered by CoinGecko API (https://www.coingecko.com/) · Generated by SolPulse Studio*`,
  ].join('\n');
}

export function generateEmbedSnippet(liveUrl: string): string {
  return `<iframe src="${liveUrl}?embed=1" width="100%" height="460" style="border:1px solid #d6d3cd;border-radius:12px;" loading="lazy" title="SolPulse Solana Narrative Rotation Widget"></iframe>`;
}
