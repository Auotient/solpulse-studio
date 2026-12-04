import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Newspaper,
  RefreshCw,
  Share2,
} from 'lucide-react';
import type { MarketPulseReport, NarrativeKey, SolanaMarketPool } from './types';
import { fetchSolanaNarrativeDataset } from './lib/coingecko';
import {
  buildMarketPulseReport,
  fmtMoney,
  generateEmbedSnippet,
  generateNewsletterBrief,
  generateXThread,
} from './lib/narratives';
import { downloadEditorialCardPng } from './lib/cardCanvas';

type StudioTab = 'thread' | 'newsletter' | 'embed';

export default function App() {
  const isEmbed = useMemo(
    () => new URLSearchParams(window.location.search).get('embed') === '1',
    [],
  );

  const [pools, setPools] = useState<SolanaMarketPool[]>([]);
  const [solPrice, setSolPrice] = useState<number>(72);
  const [providerLabel, setProviderLabel] = useState('CoinGecko On-Chain API');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeNarrative, setActiveNarrative] = useState<NarrativeKey | 'all'>('all');
  const [studioTab, setStudioTab] = useState<StudioTab>('thread');
  const [copied, setCopied] = useState(false);
  const [downloadedPng, setDownloadedPng] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const { pools: fetched, solPriceUsd, providerLabel: lbl } =
        await fetchSolanaNarrativeDataset();
      setPools(fetched);
      setSolPrice(solPriceUsd);
      setProviderLabel(lbl);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load CoinGecko Solana feeds');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const report: MarketPulseReport | null = useMemo(() => {
    if (pools.length === 0) return null;
    return buildMarketPulseReport(pools, solPrice);
  }, [pools, solPrice]);

  const visiblePools = useMemo(() => {
    const list =
      activeNarrative === 'all' ? pools : pools.filter((p) => p.narrative === activeNarrative);
    return [...list].sort((a, b) => b.volume24hUsd - a.volume24hUsd).slice(0, 12);
  }, [pools, activeNarrative]);

  const studioContent = useMemo(() => {
    if (!report) return '';
    if (studioTab === 'thread') return generateXThread(report);
    if (studioTab === 'newsletter') return generateNewsletterBrief(report);
    const base = window.location.origin + window.location.pathname;
    return generateEmbedSnippet(base);
  }, [report, studioTab]);

  const handleCopy = async () => {
    if (!studioContent) return;
    try {
      await navigator.clipboard.writeText(studioContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadCard = () => {
    if (!report) return;
    downloadEditorialCardPng(report);
    setDownloadedPng(true);
    setTimeout(() => setDownloadedPng(false), 2200);
  };

  if (isEmbed && report) {
    return (
      <div className="embed-shell">
        <div className="embed-head">
          <strong>SolPulse · Live Solana Narrative Rotation</strong>
          <span>SOL ${report.solPriceUsd.toFixed(2)} · Powered by CoinGecko API</span>
        </div>
        <div className="embed-bars">
          {report.narratives.map((n) => (
            <div key={n.key} className="nar-row">
              <div className="nar-meta">
                <strong>{n.label}</strong>
                <span>
                  {n.volumeSharePct}% (${fmtMoney(n.totalVolume24hUsd)})
                </span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ width: `${Math.max(4, n.volumeSharePct)}%`, background: n.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="editorial-page">
      {/* Masthead */}
      <header className="masthead">
        <div className="masthead-inner">
          <div>
            <div className="kicker">SOLANA ON-CHAIN ANALYTICS &amp; MEDIA STUDIO</div>
            <h1>SolPulse Studio</h1>
          </div>
          <div className="masthead-right">
            <div className="ticker-chip">
              <span>SOL</span>
              <strong>${solPrice.toFixed(2)}</strong>
            </div>
            <div className="ticker-chip live">
              <i className="dot" />
              <span>{providerLabel}</span>
            </div>
            <button className="btn-ink" onClick={loadData} disabled={loading}>
              <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="content">
        {error && <div className="err-banner">{error}</div>}

        {loading && !report ? (
          <div className="loading-box">Aggregating live Solana narrative pools from CoinGecko…</div>
        ) : (
          report && (
            <>
              {/* Editorial Headline Lead */}
              <section className="lead-card">
                <div className="lead-left">
                  <div className="section-label">TODAY&apos;S ON-CHAIN THESIS</div>
                  <h2>{report.headlineInsight}</h2>
                  <div className="lead-stats">
                    <div>
                      <span>Tracked 24h Volume</span>
                      <strong>${fmtMoney(report.totalSampleVolume24hUsd)}</strong>
                    </div>
                    <div>
                      <span>Tracked Pool Reserves</span>
                      <strong>${fmtMoney(report.totalSampleReserveUsd)}</strong>
                    </div>
                    <div>
                      <span>Live Pools Analyzed</span>
                      <strong>{report.poolCount} pools</strong>
                    </div>
                  </div>
                </div>
                <div className="lead-actions">
                  <button className="btn-primary" onClick={handleDownloadCard}>
                    <Download size={15} />
                    {downloadedPng ? 'Downloaded PNG Card!' : 'Export 1200×675 PNG Card'}
                  </button>
                  <p className="caption">
                    Instant publication-ready graphic for X, Substack, or Telegram.
                  </p>
                </div>
              </section>

              {/* Main 2-Column Analytics Grid */}
              <section className="analytics-grid">
                {/* Narrative Rotation Heatmap */}
                <div className="paper-card">
                  <div className="card-head">
                    <div>
                      <div className="section-label">CAPITAL ROTATION</div>
                      <h3>Solana Narrative Volume Share &amp; Flow</h3>
                    </div>
                    <BarChart3 size={18} className="muted-icon" />
                  </div>

                  <div className="nar-list">
                    {report.narratives.map((n) => (
                      <button
                        key={n.key}
                        className={`nar-card ${activeNarrative === n.key ? 'active' : ''}`}
                        onClick={() =>
                          setActiveNarrative((cur) => (cur === n.key ? 'all' : n.key))
                        }
                      >
                        <div className="nar-top">
                          <div>
                            <strong>{n.label}</strong>
                            <span className="nar-tag">{n.poolCount} pools</span>
                          </div>
                          <div className="nar-nums">
                            <span className="share-val">{n.volumeSharePct}%</span>
                            <span
                              className={`delta ${n.weightedChange24hPct >= 0 ? 'pos' : 'neg'}`}
                            >
                              {n.weightedChange24hPct >= 0 ? '+' : ''}
                              {n.weightedChange24hPct}%
                            </span>
                          </div>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{
                              width: `${Math.max(4, n.volumeSharePct)}%`,
                              background: n.color,
                            }}
                          />
                        </div>
                        <div className="nar-foot">
                          <span>24h Vol: ${fmtMoney(n.totalVolume24hUsd)}</span>
                          <span>Buy Flow: {n.netBuyPressurePct}%</span>
                          <span>Leader: {n.topPool?.name || '-'}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right Column: DEX Dominance + Media Briefing Studio */}
                <div className="right-stack">
                  <div className="paper-card">
                    <div className="card-head">
                      <div>
                        <div className="section-label">VENUE DOMINANCE</div>
                        <h3>Solana DEX 24h Flow Share</h3>
                      </div>
                      <Share2 size={16} className="muted-icon" />
                    </div>
                    <div className="dex-list">
                      {report.dexShares.map((d) => (
                        <div key={d.dex} className="dex-row">
                          <div className="dex-info">
                            <strong>{d.dex}</strong>
                            <span>
                              {d.sharePct}% · ${fmtMoney(d.volume24hUsd)} ({d.poolCount} pools)
                            </span>
                          </div>
                          <div className="bar-track slim">
                            <div
                              className="bar-fill ink"
                              style={{ width: `${Math.max(5, d.sharePct)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Interactive Media Briefing Generator */}
                  <div className="paper-card studio-card">
                    <div className="card-head">
                      <div>
                        <div className="section-label">MEDIA BRIEFING GENERATOR</div>
                        <h3>Publishable Content From Live Data</h3>
                      </div>
                      <button className="btn-outline" onClick={handleCopy}>
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>

                    <div className="tab-bar">
                      <button
                        className={studioTab === 'thread' ? 'active' : ''}
                        onClick={() => setStudioTab('thread')}
                      >
                        <Newspaper size={13} /> X Thread
                      </button>
                      <button
                        className={studioTab === 'newsletter' ? 'active' : ''}
                        onClick={() => setStudioTab('newsletter')}
                      >
                        <FileText size={13} /> Newsletter MD
                      </button>
                      <button
                        className={studioTab === 'embed' ? 'active' : ''}
                        onClick={() => setStudioTab('embed')}
                      >
                        <Code2 size={13} /> Embed Widget
                      </button>
                    </div>

                    <pre className="studio-output">{studioContent}</pre>
                  </div>
                </div>
              </section>

              {/* Underlying Evidence Table */}
              <section className="paper-card">
                <div className="card-head">
                  <div>
                    <div className="section-label">UNDERLYING SOLANA POOL DATA</div>
                    <h3>
                      {activeNarrative === 'all'
                        ? 'Top Live Pools Across All Narratives'
                        : `Filtered Narrative: ${activeNarrative.toUpperCase()}`}
                    </h3>
                  </div>
                  {activeNarrative !== 'all' && (
                    <button className="btn-outline" onClick={() => setActiveNarrative('all')}>
                      Show All Narratives
                    </button>
                  )}
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Pool</th>
                        <th>Narrative</th>
                        <th>DEX</th>
                        <th>24h Vol</th>
                        <th>Liquidity</th>
                        <th>24h %</th>
                        <th>Buys / Sells</th>
                        <th>Links</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visiblePools.map((p) => (
                        <tr key={p.address}>
                          <td className="strong">{p.name}</td>
                          <td>
                            <span className={`tag ${p.narrative}`}>{p.narrative.toUpperCase()}</span>
                          </td>
                          <td className="upper muted">{p.dex}</td>
                          <td className="strong">${fmtMoney(p.volume24hUsd)}</td>
                          <td>${fmtMoney(p.reserveUsd)}</td>
                          <td className={p.change24h >= 0 ? 'pos strong' : 'neg strong'}>
                            {p.change24h >= 0 ? '+' : ''}
                            {p.change24h.toFixed(1)}%
                          </td>
                          <td className="muted">
                            {p.buys24h.toLocaleString()} / {p.sells24h.toLocaleString()}
                          </td>
                          <td>
                            <a
                              href={`https://www.geckoterminal.com/solana/pools/${p.address}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              CoinGecko <ExternalLink size={11} />
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span>
            Live Solana DEX narrative data &amp; spot pricing{' '}
            <strong>Powered by CoinGecko API</strong> (
            <a href="https://www.coingecko.com/" target="_blank" rel="noreferrer">
              coingecko.com
            </a>
            ).
          </span>
          <span className="muted">SolPulse Studio · Open-Source Analytics &amp; Media Tool</span>
        </div>
      </footer>
    </div>
  );
}
