/**
 * Gates of Olympus Super Scatter™ (vs20olympgold) — Configuration, Paytable & Official Rules
 * Authentic Pragmatic Play 6×5 Pay Anywhere + Tumble + Super Scatter math in EUR (€).
 */

export const GAME_CONFIG = {
  COLS: 6,
  ROWS: 5,
  MIN_MATCH_COUNT: 8,
  BET_MULTIPLIER: 20,
  ANTE_MULTIPLIER_FACTOR: 1.5,     // +50% stake for Ante Bet (Double Chance to Win Feature)
  DEFAULT_BALANCE: 10000.00,       // €10,000.00 virtual balance (enough to try €1,000 Super Free Spins immediately)
  BUY_FREE_SPINS_MULT: 100,        // 100× base bet
  BUY_SUPER_FREE_SPINS_MULT: 500,  // 500× base bet (all orbs >= 10×)
  MAX_WIN_MULTIPLIER: 50000,       // 50,000× base bet hard cap
  FREE_SPINS_INITIAL: 15,          // 4+ Scatters award 15 Free Spins
  FREE_SPINS_RETRIGGER: 5,         // 3+ Scatters during Free Spins award +5 Free Spins
  CURRENCY_SYMBOL: '€',
  COINS_PER_LINE_OPTIONS: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  COIN_VALUE_OPTIONS: [0.01, 0.02, 0.05, 0.10, 0.20, 0.25, 0.50, 1.00, 1.20],
  DEFAULT_COINS_PER_LINE: 1,
  DEFAULT_COIN_VALUE: 0.10         // Default base bet = 1 × 0.10 × 20 = €2.00 (Ante = €3.00; Max base = €240.00 / Ante €360.00)
};

/**
 * Official Regular Scatter Payouts (multipliers of base bet, when 4+ total Scatters land)
 */
export const SCATTER_PAYOUTS = {
  4: 3,
  5: 5,
  6: 100
};

/**
 * Official Super Scatter Instant Prize Ladder (when total Scatters + Super Scatters >= 4 in Base Game)
 */
export const SUPER_SCATTER_PRIZES = {
  1: 100,
  2: 500,
  3: 5000,
  4: 50000
};

/**
 * Official Winged Multiplier Orb values (2× to 500×) and color tiers
 */
export const MULTIPLIER_VALUES = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 50, 100, 250, 500];
export const SUPER_MULTIPLIER_VALUES = [10, 12, 15, 20, 25, 50, 100, 250, 500];

export function getOrbTier(value) {
  if (value >= 250) return { key: 'ORB_RED',    color: 0xff3b30, glow: '#ff4b3e', image: 'assets/images/symbols/orb_red.png' };
  if (value >= 50)  return { key: 'ORB_PURPLE', color: 0xd946ef, glow: '#e879f9', image: 'assets/images/symbols/orb_purple.png' };
  if (value >= 10)  return { key: 'ORB_BLUE',   color: 0x38bdf8, glow: '#38bdf8', image: 'assets/images/symbols/orb_blue.png' };
  return                   { key: 'ORB_GREEN',  color: 0x22c55e, glow: '#4ade80', image: 'assets/images/symbols/orb_green.png' };
}

/**
 * Calibrated orb value probability tables (weighted to match Pragmatic Play volatility & ~96.5% RTP)
 */
export const ORB_WEIGHTS_BASE = [
  { v: 2,   w: 3600 },
  { v: 3,   w: 2200 },
  { v: 4,   w: 1500 },
  { v: 5,   w: 1100 },
  { v: 6,   w: 780 },
  { v: 8,   w: 560 },
  { v: 10,  w: 420 },
  { v: 12,  w: 260 },
  { v: 15,  w: 190 },
  { v: 20,  w: 120 },
  { v: 25,  w: 85 },
  { v: 50,  w: 42 },
  { v: 100, w: 18 },
  { v: 250, w: 5 },
  { v: 500, w: 2 }
];

export const ORB_WEIGHTS_BONUS = [
  { v: 2,   w: 2250 },
  { v: 3,   w: 1850 },
  { v: 4,   w: 1450 },
  { v: 5,   w: 1180 },
  { v: 6,   w: 940 },
  { v: 8,   w: 750 },
  { v: 10,  w: 610 },
  { v: 12,  w: 430 },
  { v: 15,  w: 335 },
  { v: 20,  w: 245 },
  { v: 25,  w: 185 },
  { v: 50,  w: 104 },
  { v: 100, w: 48 },
  { v: 250, w: 14 },
  { v: 500, w: 6 }
];

export const ORB_WEIGHTS_SUPER_BONUS = [
  { v: 10,  w: 1800 },
  { v: 12,  w: 1600 },
  { v: 15,  w: 1550 },
  { v: 20,  w: 1350 },
  { v: 25,  w: 1180 },
  { v: 50,  w: 880 },
  { v: 100, w: 490 },
  { v: 250, w: 180 },
  { v: 500, w: 78 }
];

/**
 * All 9 Regular Pay-Anywhere Symbols + Scatter + Super Scatter + Multiplier Orbs
 * Payouts are multipliers of BASE BET for 8-9, 10-11, and 12-30 matching symbols anywhere on the 6×5 grid.
 */
export const SYMBOLS = {
  CROWN: {
    id: 'CROWN',
    type: 'high',
    image: 'assets/images/symbols/sym_crown.png',
    color: '#ffd740',
    baseWeight: 4.5,
    bonusWeight: 5.2,
    payouts: { t8: 10, t10: 25, t12: 50 }
  },
  HOURGLASS: {
    id: 'HOURGLASS',
    type: 'high',
    image: 'assets/images/symbols/sym_hourglass.png',
    color: '#34d399',
    baseWeight: 6.8,
    bonusWeight: 7.4,
    payouts: { t8: 2.5, t10: 10, t12: 25 }
  },
  RING: {
    id: 'RING',
    type: 'high',
    image: 'assets/images/symbols/sym_ring.png',
    color: '#c084fc',
    baseWeight: 8.4,
    bonusWeight: 8.8,
    payouts: { t8: 2, t10: 5, t12: 15 }
  },
  CHALICE: {
    id: 'CHALICE',
    type: 'high',
    image: 'assets/images/symbols/sym_chalice.png',
    color: '#60a5fa',
    baseWeight: 9.8,
    bonusWeight: 10.0,
    payouts: { t8: 1.5, t10: 2, t12: 12 }
  },
  GEM_RED: {
    id: 'GEM_RED',
    type: 'low',
    image: 'assets/images/symbols/sym_gem_red.png',
    color: '#ff4d4f',
    baseWeight: 12.6,
    bonusWeight: 12.4,
    payouts: { t8: 1, t10: 1.5, t12: 10 }
  },
  GEM_PURPLE: {
    id: 'GEM_PURPLE',
    type: 'low',
    image: 'assets/images/symbols/sym_gem_purple.png',
    color: '#c026d3',
    baseWeight: 14.2,
    bonusWeight: 13.8,
    payouts: { t8: 0.8, t10: 1.2, t12: 8 }
  },
  GEM_YELLOW: {
    id: 'GEM_YELLOW',
    type: 'low',
    image: 'assets/images/symbols/sym_gem_yellow.png',
    color: '#facc15',
    baseWeight: 15.8,
    bonusWeight: 15.4,
    payouts: { t8: 0.5, t10: 1, t12: 5 }
  },
  GEM_GREEN: {
    id: 'GEM_GREEN',
    type: 'low',
    image: 'assets/images/symbols/sym_gem_green.png',
    color: '#22c55e',
    baseWeight: 17.5,
    bonusWeight: 17.2,
    payouts: { t8: 0.4, t10: 0.9, t12: 4 }
  },
  GEM_BLUE: {
    id: 'GEM_BLUE',
    type: 'low',
    image: 'assets/images/symbols/sym_gem_blue.png',
    color: '#38bdf8',
    baseWeight: 19.2,
    bonusWeight: 19.0,
    payouts: { t8: 0.25, t10: 0.75, t12: 2 }
  },
  SCATTER: {
    id: 'SCATTER',
    type: 'scatter',
    image: 'assets/images/symbols/sym_scatter.png',
    color: '#ffe066',
    payouts: {}
  },
  SUPER_SCATTER: {
    id: 'SUPER_SCATTER',
    type: 'super_scatter',
    image: 'assets/images/symbols/sym_super_scatter.png',
    color: '#38e8ff',
    payouts: {}
  },
  MULTIPLIER: {
    id: 'MULTIPLIER',
    type: 'multiplier',
    image: 'assets/images/symbols/orb_red.png',
    color: '#ffd740',
    payouts: {}
  }
};

export const REGULAR_SYMBOL_IDS = [
  'CROWN',
  'HOURGLASS',
  'RING',
  'CHALICE',
  'GEM_RED',
  'GEM_PURPLE',
  'GEM_YELLOW',
  'GEM_GREEN',
  'GEM_BLUE'
];

export const ORB_TEXTURES = {
  ORB_GREEN: 'assets/images/symbols/orb_green.png',
  ORB_BLUE: 'assets/images/symbols/orb_blue.png',
  ORB_PURPLE: 'assets/images/symbols/orb_purple.png',
  ORB_RED: 'assets/images/symbols/orb_red.png'
};

export const WIN_TIERS = [
  { minMult: 50000, titleKey: 'tierMax',         subKey: 'tierMaxSub',         voice: 'maxwin',      intensity: 2.0 },
  { minMult: 100,   titleKey: 'tierSensational', subKey: 'tierSensationalSub', voice: 'laugh',       intensity: 1.65 },
  { minMult: 50,    titleKey: 'tierSuper',       subKey: 'tierSuperSub',       voice: 'laugh',       intensity: 1.35 },
  { minMult: 25,    titleKey: 'tierMega',        subKey: 'tierMegaSub',        voice: 'magnificent', intensity: 1.15 },
  { minMult: 15,    titleKey: 'tierBig',         subKey: 'tierBigSub',         voice: 'magnificent', intensity: 0.95 }
];

export function getClusterMultiplier(symbolId, count) {
  const sym = SYMBOLS[symbolId];
  if (!sym || !sym.payouts || count < GAME_CONFIG.MIN_MATCH_COUNT) return 0;
  if (count >= 12) return sym.payouts.t12;
  if (count >= 10) return sym.payouts.t10;
  return sym.payouts.t8;
}
