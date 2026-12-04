# SolPulse Studio — Solana Narrative Rotation & Media Briefing Engine

> **Track:** Analytics, Data & Media — *Long Tail: a CoinGecko API Hackathon on Solana*
> **Core Question:** *Is the insight original and accurate, and would people share it?*

**SolPulse Studio** turns live Solana on-chain DEX activity into **publication-ready research and shareable media**. Instead of manually screenshotting spreadsheets, analysts, newsletter writers, and crypto media teams track real-time capital rotation across **5 Solana narratives** (Tokenized Stocks/RWA, SOL & DeFi Core, AI & Agent Tokens, Stablecoin Rails, Memecoins), inspect **DEX venue dominance**, and export **1200×675 PNG editorial cards**, **data-grounded X threads**, **Markdown newsletter briefs**, and **live embeddable `<iframe>` widgets** in one click.

![SolPulse Studio Live Dashboard](docs/screenshots/01-solpulse-live.png)

---

## Key Capabilities

- **Live Narrative Rotation Engine (`src/lib/narratives.ts`)**: Aggregates live Solana DEX pools into 5 core narratives, computing exact **24h volume share %**, **volume-weighted 24h return**, **net buy-flow pressure**, and **DEX venue share** (Orca, Raydium, Meteora, PumpSwap).
- **One-Click Editorial PNG Card Exporter (`src/lib/cardCanvas.ts`)**: Renders a crisp `1200×675` magazine-style infographic directly on HTML5 `<canvas>` with CoinGecko attribution ready for X, Telegram, or Substack.
- **Data-Grounded Media Studio**: Generates copy-paste **X Threads**, **Markdown Newsletter Briefings**, and **Live Embeddable `<iframe>` Widgets** (`?embed=1` mode supported natively!).
- **Interactive Sector Drill-Down**: Click any narrative card to filter the underlying Solana pool evidence table with direct CoinGecko pool verification links.

![SolPulse Studio Briefing Table](docs/screenshots/02-solpulse-full.png)

---

## How CoinGecko API is used

SolPulse Studio aggregates 3 live CoinGecko endpoints in [`src/lib/coingecko.ts`](src/lib/coingecko.ts) with TTL caching (`45s`):

1. `GET /networks/solana/trending_pools?page=1` — captures emerging narrative momentum & tokenized stock/RWA flows.
2. `GET /networks/solana/pools?page=1&sort=h24_volume_usd_desc` — captures institutional DEX venue volume share & deep reserves.
3. `GET /api/v3/simple/price?ids=solana&vs_currencies=usd` — provides live SOL spot reference pricing for masthead & briefings.
4. Supports CoinGecko **Pro / Analyst API** (`VITE_COINGECKO_API_KEY` + `VITE_COINGECKO_API_TIER=pro`), **Demo API**, and zero-config public fallback.

*Market & Solana DEX data **Powered by CoinGecko API** ([coingecko.com](https://www.coingecko.com/)).*

---

## How Solana is used

1. **Solana Ecosystem Narrative Taxonomy (`network = solana`)**: Classifies real Solana Mainnet pools across Raydium, Orca, Meteora, and PumpSwap into actionable Solana sectors — including **Tokenized Equities / RWA on Solana** (`NVDAx`, `BRK.Bx`) alongside SOL core DeFi and long-tail retail flow.
2. **Embeddable Live Solana Widget (`?embed=1`)**: Any Solana media publication or Substack can embed live narrative rotation charts directly via the generated `<iframe>` snippet.

---

## Local Setup & Running

```bash
git clone https://github.com/Auotient/solpulse-studio.git
cd solpulse-studio
cp .env.example .env
npm install
npm test
npm run dev
```
