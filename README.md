# Gates of Olympus Super Scatter™ (`zumpus`)

A standalone HTML5 / WebGL (`PixiJS v7` + `Three.js` + `GSAP v3`) tribute clone of Pragmatic Play's **Gates of Olympus Super Scatter**, designed for pure static hosting on **GitHub Pages** with virtual **EUR (€)** chips and live **English / Slovak (`EN / SK`)** language switching.

## Features

- **6×5 Pay Anywhere & Tumble Engine**: Land 8+ matching symbols anywhere on the grid to win; winning symbols shatter into shards while remaining symbols and Multiplier Orbs drop under gravity and fresh symbols tumble in from above.
- **Winged Multiplier Orbs (`2×`–`500×`)**: Zeus strikes the grid with crackling lightning bolts, applying summed orbs (`2×, 3×, 4×, 5×, 6×, 8×, 10×, 12×, 15×, 20×, 25×, 50×, 100×, 250×, 500×`) to tumble wins.
- **Super Scatter Instant Prizes**: Combines with regular Zeus Scatters in Base Game to trigger 15 Free Spins and instantly pay **100×** (1), **500×** (2), **5,000×** (3), or **50,000× MAX WIN** (4).
- **Free Spins & Super Free Spins**:
  - **Buy Free Spins (`100×`)**: 15 Free Spins with a persistent, non-resetting **Total Multiplier** and unlimited `+5` spin retriggers (3+ Scatters).
  - **Buy Super Free Spins (`500×`)**: 15 enhanced Free Spins where every Multiplier Orb carries a guaranteed **minimum `10×`** value (`10×`–`500×`).
- **Ante Bet (`+50%` Stake)**: Doubles Free Spins & Super Scatter trigger odds while keeping payouts anchored to the base bet.
- **Audio & Zeus Voice Lines**: 12 mastered deep-baritone English Zeus voice lines, automatic Base-to-Storm orchestral soundtrack crossfading, pitch-ascending Greek harp tumble chimes, and thunder SFX.
- **Utility Controls**: Quick EUR virtual chip top-ups (`+€100`, `+€1 000`, `+€10K`, Wallet/Reset), `EN / SK` toggle, Zeus Voice & 3D FX toggles, and a **Test / Force Feature** drawer.

## Verification

Run the deterministic unit test suite and Monte Carlo RTP verification script:

```bash
node scripts/verify_rtp.mjs
```

## GitHub Pages Deployment

All assets and vendor libraries are local with relative paths and a `.nojekyll` marker — simply enable GitHub Pages on the `main` branch (`/ (root)`).
