import type { MarketPulseReport } from '../types';
import { fmtMoney } from './narratives';

/**
 * Renders a crisp 1200x675 editorial market briefing card onto an HTML5 Canvas
 * and triggers a PNG download ready for X / Substack / Telegram sharing.
 */
export function downloadEditorialCardPng(report: MarketPulseReport): void {
  const W = 1200;
  const H = 675;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Warm editorial paper background
  ctx.fillStyle = '#f5f1e8';
  ctx.fillRect(0, 0, W, H);

  // Top dark ink masthead bar
  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, W, 94);

  ctx.fillStyle = '#f5f1e8';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('SOLPULSE STUDIO · SOLANA NARRATIVE PULSE', 46, 56);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 15px Inter, system-ui, sans-serif';
  ctx.fillText(
    `DATE: ${report.generatedAtIso.slice(0, 10)}   |   SOL $${report.solPriceUsd.toFixed(2)}   |   24H FLOW $${fmtMoney(report.totalSampleVolume24hUsd)}`,
    46,
    80,
  );

  // Headline insight
  ctx.fillStyle = '#14171f';
  ctx.font = 'bold 22px Georgia, serif';
  wrapText(ctx, report.headlineInsight, 46, 146, W - 92, 30);

  // Narrative bars section
  const startY = 232;
  ctx.fillStyle = '#57534e';
  ctx.font = '700 13px Inter, system-ui, sans-serif';
  ctx.fillText('CAPITAL ROTATION BY SOLANA NARRATIVE (24H VOLUME SHARE)', 46, startY - 14);

  report.narratives.slice(0, 5).forEach((n, idx) => {
    const y = startY + idx * 64;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(46, y, 710, 50);
    ctx.strokeStyle = '#d6d0c4';
    ctx.lineWidth = 1;
    ctx.strokeRect(46, y, 710, 50);

    // Fill bar
    const barW = Math.max(8, (Math.min(100, n.volumeSharePct) / 100) * 320);
    ctx.fillStyle = n.color;
    ctx.fillRect(310, y + 14, barW, 22);

    ctx.fillStyle = '#14171f';
    ctx.font = '700 15px Inter, system-ui, sans-serif';
    ctx.fillText(n.label, 62, y + 30);

    ctx.fillStyle = '#14171f';
    ctx.font = '700 15px Inter, system-ui, sans-serif';
    ctx.fillText(`${n.volumeSharePct}% ($${fmtMoney(n.totalVolume24hUsd)})`, 642, y + 30);
  });

  // Right column: Top DEX Venues
  ctx.fillStyle = '#57534e';
  ctx.font = '700 13px Inter, system-ui, sans-serif';
  ctx.fillText('TOP SOLANA DEX VENUES', 790, startY - 14);

  report.dexShares.slice(0, 5).forEach((d, idx) => {
    const y = startY + idx * 64;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(790, y, 364, 50);
    ctx.strokeStyle = '#d6d0c4';
    ctx.strokeRect(790, y, 364, 50);

    ctx.fillStyle = '#14171f';
    ctx.font = '700 14px Inter, system-ui, sans-serif';
    ctx.fillText(d.dex, 808, y + 30);

    ctx.fillStyle = '#0f766e';
    ctx.font = '700 14px Inter, system-ui, sans-serif';
    ctx.fillText(`${d.sharePct}% · $${fmtMoney(d.volume24hUsd)}`, 985, y + 30);
  });

  // Footer attribution
  ctx.fillStyle = '#57534e';
  ctx.font = '600 14px Inter, system-ui, sans-serif';
  ctx.fillText(
    'Live Solana On-Chain Data Powered by CoinGecko API (coingecko.com) · auotient.github.io/solpulse-studio',
    46,
    H - 30,
  );

  const link = document.createElement('a');
  link.download = `solpulse-narrative-card-${report.generatedAtIso.slice(0, 10)}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = w;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
}
