/**
 * Gates of Olympus Super Scatter™ (vs20olympgold) — 6×5 Pay Anywhere, Tumble & Super Scatter Math Engine
 *
 * Authentic Pragmatic Play mechanics:
 *  - 6×5 grid, Pay Anywhere (8–9, 10–11, 12–30 matching symbols), NO Wilds
 *  - Cascading Tumble feature: winning symbols explode, remaining symbols & orbs fall, new symbols drop from above
 *  - Winged Multiplier Orbs (2×–500×; 10×–500× in Super Free Spins):
 *      * Base Game: all orbs on screen at end of winning tumble sequence sum and multiply the tumble win
 *      * Free Spins: when a spin wins AND has ≥1 orb on screen, orbs add to persistent TOTAL MULTIPLIER and apply to the win
 *  - Super Scatter (Base Game only): combines with regular Scatters to reach 4+ trigger; pays instant 100× / 500× / 5,000× / 50,000×
 *  - Free Spins: 15 spins (4+ Scatters), unlimited +5 spin retriggers (3+ Scatters), non-resetting Total Multiplier
 *  - Ante Bet (+50% stake, double bonus/Super Scatter frequency; payouts stay on base bet)
 *  - Buy Free Spins (100×) & Buy Super Free Spins (500×, min 10× orbs)
 *  - 50,000× base bet hard max win cap
 */

import {
  GAME_CONFIG,
  SCATTER_PAYOUTS,
  SUPER_SCATTER_PRIZES,
  ORB_WEIGHTS_BASE,
  ORB_WEIGHTS_BONUS,
  ORB_WEIGHTS_SUPER_BONUS,
  SYMBOLS,
  REGULAR_SYMBOL_IDS,
  getOrbTier,
  getClusterMultiplier
} from './config.js';

export class OlympusEngine {
  constructor() {
    this.cols = GAME_CONFIG.COLS;
    this.rows = GAME_CONFIG.ROWS;

    // Ante Bet toggle (+50% stake)
    this.anteBetEnabled = false;

    // Free Spins / Super Free Spins state
    this.inFreeSpins = false;
    this.isSuperFreeSpins = false;
    this.freeSpinsRemaining = 0;
    this.freeSpinsTotalPlayed = 0;
    this.freeSpinsTotalWin = 0;
    this.totalBonusMultiplier = 0; // Persists across entire Free Spins round, never resets
    this.bonusMaxCapHit = false;

    // Pending buy trigger ('STANDARD' | 'SUPER' | null)
    this.pendingBuyMode = null;

    // Forced test outcome (Test / Cheat drawer)
    this.forcedOutcome = null;

    this._nextCellUid = 1;

    // Precompute cumulative regular symbol weights
    this._baseRegTotal = REGULAR_SYMBOL_IDS.reduce((s, id) => s + SYMBOLS[id].baseWeight, 0);
    this._bonusRegTotal = REGULAR_SYMBOL_IDS.reduce((s, id) => s + SYMBOLS[id].bonusWeight, 0);
    this._orbBaseTotal = ORB_WEIGHTS_BASE.reduce((s, x) => s + x.w, 0);
    this._orbBonusTotal = ORB_WEIGHTS_BONUS.reduce((s, x) => s + x.w, 0);
    this._orbSuperTotal = ORB_WEIGHTS_SUPER_BONUS.reduce((s, x) => s + x.w, 0);
  }

  setAnteBet(enabled) {
    this.anteBetEnabled = Boolean(enabled);
  }

  setForcedOutcome(type) {
    this.forcedOutcome = type;
  }

  prepareBonusBuy(isSuper = false) {
    this.pendingBuyMode = isSuper ? 'SUPER' : 'STANDARD';
  }

  createCell(symbolId, opts = {}) {
    const sym = SYMBOLS[symbolId];
    let orbValue = null;
    let orbTier = null;
    if (symbolId === 'MULTIPLIER') {
      orbValue = opts.orbValue ?? this.rollOrbValue();
      orbTier = getOrbTier(orbValue);
    }
    return {
      uid: opts.uid || this._nextCellUid++,
      id: sym.id,
      symbol: sym,
      orbValue,
      orbTier
    };
  }

  rollOrbValue() {
    let table = ORB_WEIGHTS_BASE;
    let total = this._orbBaseTotal;
    if (this.inFreeSpins) {
      if (this.isSuperFreeSpins) {
        table = ORB_WEIGHTS_SUPER_BONUS;
        total = this._orbSuperTotal;
      } else {
        table = ORB_WEIGHTS_BONUS;
        total = this._orbBonusTotal;
      }
    }
    let r = Math.random() * total;
    for (const item of table) {
      r -= item.w;
      if (r <= 0) return item.v;
    }
    return table[0].v;
  }

  _rollRegularSymbolId(isBonus = false) {
    const total = isBonus ? this._bonusRegTotal : this._baseRegTotal;
    let r = Math.random() * total;
    for (const id of REGULAR_SYMBOL_IDS) {
      r -= isBonus ? SYMBOLS[id].bonusWeight : SYMBOLS[id].baseWeight;
      if (r <= 0) return id;
    }
    return 'GEM_BLUE';
  }

  /**
   * Probability of a single cell spawning as Scatter, Super Scatter, or Multiplier Orb.
   * Tuned via Monte Carlo to deliver authentic ~96.50% RTP across Base, Ante, Free Spins, and Super Free Spins.
   */
  _rollCellForContext({ colHasScatter = false, isTumbleRefill = false, orbsAlreadyOnBoard = 0 } = {}) {
    // 1. Multiplier Orb roll (authentic casino high-volatility frequency — selective, never spammy!)
    let orbProb;
    if (this.inFreeSpins) {
      if (this.isSuperFreeSpins) {
        orbProb = isTumbleRefill ? 0.022 : 0.029;
      } else {
        orbProb = isTumbleRefill ? 0.018 : 0.024;
      }
    } else {
      orbProb = isTumbleRefill ? 0.0068 : 0.0092;
    }
    // Realistic diminishing returns so screen isn't flooded with orbs
    if (orbsAlreadyOnBoard >= 2) orbProb *= 0.40;
    if (orbsAlreadyOnBoard >= 3) orbProb = 0;

    if (Math.random() < orbProb) {
      return this.createCell('MULTIPLIER');
    }

    // 2. Scatter / Super Scatter roll (max 1 scatter-family symbol per reel column)
    if (!colHasScatter) {
      if (this.inFreeSpins) {
        // Regular Zeus Scatter only (Super Scatters never appear in Free Spins)
        const fsScatterProb = isTumbleRefill ? 0.015 : 0.025;
        if (Math.random() < fsScatterProb) {
          return this.createCell('SCATTER');
        }
      } else {
        // Base game: regular Scatter + Super Scatter
        const baseScatterCellProb = this.anteBetEnabled
          ? (isTumbleRefill ? 0.0183 : 0.0322)
          : (isTumbleRefill ? 0.0138 : 0.0252);

        if (Math.random() < baseScatterCellProb) {
          // Realistic Super Scatter share (1 SS ~12-16% of triggers; 3-4 SS thrillingly rare!)
          const superShare = this.anteBetEnabled ? 0.048 : 0.034;
          if (Math.random() < superShare) {
            return this.createCell('SUPER_SCATTER');
          }
          return this.createCell('SCATTER');
        }
      }
    }

    // 3. Regular pay-anywhere symbol (authentic Pragmatic Play stacked-strip clumping)
    if (arguments[0]?.prevSymbolId) {
      const clumpProb = this.inFreeSpins
        ? (this.isSuperFreeSpins ? 0.236 : 0.219)
        : 0;
      if (Math.random() < clumpProb) {
        return this.createCell(arguments[0].prevSymbolId);
      }
    }
    return this.createCell(this._rollRegularSymbolId(this.inFreeSpins));
  }

  /**
   * Generates a fresh 6×5 initial grid (columns[0..5][0..4], row 0 = top, row 4 = bottom)
   */
  generateInitialGrid({ applyForced = true } = {}) {
    const grid = [];
    let orbCount = 0;

    for (let c = 0; c < this.cols; c++) {
      const col = [];
      let colHasScatter = false;
      let prevRegId = null;
      for (let r = 0; r < this.rows; r++) {
        const cell = this._rollCellForContext({
          colHasScatter,
          isTumbleRefill: false,
          orbsAlreadyOnBoard: orbCount,
          prevSymbolId: prevRegId
        });
        if (cell.id === 'SCATTER' || cell.id === 'SUPER_SCATTER') colHasScatter = true;
        if (cell.id === 'MULTIPLIER') orbCount++;
        if (cell.symbol.type === 'high' || cell.symbol.type === 'low') {
          prevRegId = cell.id;
        }
        col.push(cell);
      }
      grid.push(col);
    }

    if (applyForced && this.pendingBuyMode) {
      this._applyBonusBuyGrid(grid);
    } else if (applyForced && this.forcedOutcome) {
      this._applyForcedOutcome(grid, this.forcedOutcome);
    }

    return grid;
  }

  _clearScattersAndOrbs(grid) {
    for (let c = 0; c < this.cols; c++) {
      for (let r = 0; r < this.rows; r++) {
        const id = grid[c][r].id;
        if (id === 'SCATTER' || id === 'SUPER_SCATTER' || id === 'MULTIPLIER') {
          grid[c][r] = this.createCell(REGULAR_SYMBOL_IDS[(c * 3 + r) % REGULAR_SYMBOL_IDS.length]);
        }
      }
    }
  }

  _applyBonusBuyGrid(grid) {
    this._clearScattersAndOrbs(grid);
    // Guarantee 4, 5, or 6 regular Zeus Scatters on distinct reels
    const roll = Math.random();
    const scatterCount = roll < 0.85 ? 4 : roll < 0.97 ? 5 : 6;
    const cols = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, scatterCount);
    for (const c of cols) {
      const r = Math.floor(Math.random() * this.rows);
      grid[c][r] = this.createCell('SCATTER');
    }
  }

  _applyForcedOutcome(grid, outcomeType) {
    const pickCols = (n) => [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, n);

    if (outcomeType === 'FREE_SPINS_4') {
      this._clearScattersAndOrbs(grid);
      for (const c of pickCols(4)) {
        grid[c][1 + (c % 3)] = this.createCell('SCATTER');
      }
    } else if (outcomeType.startsWith('SUPER_SCATTER_')) {
      this._clearScattersAndOrbs(grid);
      const superCnt = Math.min(4, Math.max(1, parseInt(outcomeType.split('_')[2], 10) || 1));
      const regCnt = Math.max(0, 4 - superCnt);
      const chosenCols = pickCols(superCnt + regCnt);
      for (let i = 0; i < chosenCols.length; i++) {
        const c = chosenCols[i];
        const r = 1 + (i % 3);
        grid[c][r] = this.createCell(i < superCnt ? 'SUPER_SCATTER' : 'SCATTER');
      }
    } else if (outcomeType === 'ZEUS_500X') {
      this._clearScattersAndOrbs(grid);
      // 10 Golden Crowns + 100x & 500x Blazing Multiplier Orbs!
      const crownCoords = [
        [0, 0], [0, 2], [1, 1], [1, 3], [2, 0],
        [2, 4], [3, 1], [4, 2], [5, 0], [5, 3]
      ];
      for (const [c, r] of crownCoords) {
        grid[c][r] = this.createCell('CROWN');
      }
      grid[2][2] = this.createCell('MULTIPLIER', { orbValue: 100 });
      grid[4][1] = this.createCell('MULTIPLIER', { orbValue: 500 });
    } else if (outcomeType === 'MEGA_TUMBLE') {
      this._clearScattersAndOrbs(grid);
      // Pack 10 Red Gems + 9 Golden Rings + 25x & 50x orbs so at least 2 guaranteed explosive cascades happen
      const redCoords = [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [0, 3], [1, 3], [2, 3], [3, 3]];
      const ringCoords = [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [0, 1], [1, 1], [4, 3]];
      for (const [c, r] of redCoords) grid[c][r] = this.createCell('GEM_RED');
      for (const [c, r] of ringCoords) grid[c][r] = this.createCell('RING');
      grid[5][1] = this.createCell('MULTIPLIER', { orbValue: 25 });
      grid[4][0] = this.createCell('MULTIPLIER', { orbValue: 50 });
    } else if (outcomeType === 'RETRIGGER_BONUS') {
      this._clearScattersAndOrbs(grid);
      const count = this.inFreeSpins ? 3 : 4;
      for (const c of pickCols(count)) {
        grid[c][2] = this.createCell('SCATTER');
      }
    }
  }

  /**
   * Finds all Pay-Anywhere clusters with count >= 8 on the given 6×5 grid.
   */
  findWinningClusters(grid, baseBet) {
    const positionsBySym = {};
    for (let c = 0; c < this.cols; c++) {
      for (let r = 0; r < this.rows; r++) {
        const cell = grid[c][r];
        if (!cell) continue;
        if (cell.symbol.type === 'high' || cell.symbol.type === 'low') {
          if (!positionsBySym[cell.id]) positionsBySym[cell.id] = [];
          positionsBySym[cell.id].push({ col: c, row: r, cell });
        }
      }
    }

    const clusters = [];
    for (const [symId, positions] of Object.entries(positionsBySym)) {
      if (positions.length >= GAME_CONFIG.MIN_MATCH_COUNT) {
        const mult = getClusterMultiplier(symId, positions.length);
        const payout = Number((mult * baseBet).toFixed(2));
        clusters.push({
          symbolId: symId,
          count: positions.length,
          multiplier: mult,
          payout,
          positions
        });
      }
    }

    clusters.sort((a, b) => b.payout - a.payout);
    return clusters;
  }

  _countOrbs(grid) {
    const orbs = [];
    for (let c = 0; c < this.cols; c++) {
      for (let r = 0; r < this.rows; r++) {
        if (grid[c][r]?.id === 'MULTIPLIER') {
          orbs.push({ col: c, row: r, value: grid[c][r].orbValue, uid: grid[c][r].uid, tier: grid[c][r].orbTier });
        }
      }
    }
    return orbs;
  }

  _findScatters(grid) {
    const regular = [];
    const superList = [];
    for (let c = 0; c < this.cols; c++) {
      for (let r = 0; r < this.rows; r++) {
        const cell = grid[c][r];
        if (!cell) continue;
        if (cell.id === 'SCATTER') regular.push({ col: c, row: r, cell });
        else if (cell.id === 'SUPER_SCATTER') superList.push({ col: c, row: r, cell });
      }
    }
    return { regular, superList, totalCount: regular.length + superList.length };
  }

  _cloneCell(cell) {
    return {
      uid: cell.uid,
      id: cell.id,
      symbol: cell.symbol,
      orbValue: cell.orbValue,
      orbTier: cell.orbTier
    };
  }

  _cloneGrid(grid) {
    return grid.map(col => col.map(cell => this._cloneCell(cell)));
  }

  /**
   * Executes a complete spin including all cascading tumbles, multiplier orb resolution,
   * Scatter / Super Scatter triggers, retriggers, and 50,000× max win cap enforcement.
   *
   * Note: baseBet is ALWAYS the un-boosted 20× bet (even when Ante Bet +50% is ON).
   */
  evaluateSpin(baseBet) {
    const wasBuyMode = this.pendingBuyMode;
    const wasForcedOutcome = this.forcedOutcome;
    const initialGrid = this.generateInitialGrid({ applyForced: true });
    this.pendingBuyMode = null;
    this.forcedOutcome = null;

    // Randomly let Zeus summon initial Multiplier Orbs BEFORE the reels drop
    // (orbs can still naturally drop within the spin & tumbles too!)
    const initialOrbs = this._countOrbs(initialGrid);
    let zeusPreSpinOrbs = [];
    if (initialOrbs.length > 0) {
      const preSpinChance = wasForcedOutcome === 'ZEUS_500X'
        ? 1.0
        : (this.inFreeSpins ? 0.72 : 0.65);
      if (Math.random() < preSpinChance) {
        zeusPreSpinOrbs = initialOrbs;
      }
    }

    let currentGrid = this._cloneGrid(initialGrid);
    const tumbles = [];
    let rawTumbleWin = 0;

    // 1. Cascading Tumble Loop
    for (let stepIdx = 0; stepIdx < 25; stepIdx++) {
      const clusters = this.findWinningClusters(currentGrid, baseBet);
      if (clusters.length === 0) break;

      const stepWin = Number(clusters.reduce((s, cl) => s + cl.payout, 0).toFixed(2));
      rawTumbleWin = Number((rawTumbleWin + stepWin).toFixed(2));

      const removedKeys = new Set();
      for (const cl of clusters) {
        for (const p of cl.positions) {
          removedKeys.add(`${p.col},${p.row}`);
        }
      }

      // Apply gravity and spawn fresh symbols at top of each column
      const nextGrid = [];
      const columnDrops = []; // animation metadata per column: { moves: [{uid, fromRow, toRow}], spawns: [{cell, toRow, spawnIndex}] }
      let orbsNow = this._countOrbs(currentGrid).length;

      for (let c = 0; c < this.cols; c++) {
        const survivors = [];
        let colHasScatter = false;

        // Walk bottom-to-top to preserve order
        for (let r = this.rows - 1; r >= 0; r--) {
          if (!removedKeys.has(`${c},${r}`)) {
            const cell = this._cloneCell(currentGrid[c][r]);
            if (cell.id === 'SCATTER' || cell.id === 'SUPER_SCATTER') colHasScatter = true;
            survivors.push({ cell, fromRow: r });
          }
        }

        const newCol = new Array(this.rows);
        const moves = [];
        const spawns = [];

        // Place survivors from bottom up
        let writeRow = this.rows - 1;
        for (const s of survivors) {
          newCol[writeRow] = s.cell;
          moves.push({ uid: s.cell.uid, fromRow: s.fromRow, toRow: writeRow });
          writeRow--;
        }

        // Fill remaining top slots with fresh tumbling cells
        const missingCount = writeRow + 1;
        for (let r = writeRow; r >= 0; r--) {
          const fresh = this._rollCellForContext({
            colHasScatter,
            isTumbleRefill: true,
            orbsAlreadyOnBoard: orbsNow
          });
          if (fresh.id === 'SCATTER' || fresh.id === 'SUPER_SCATTER') colHasScatter = true;
          if (fresh.id === 'MULTIPLIER') orbsNow++;
          newCol[r] = fresh;
          spawns.push({
            cell: this._cloneCell(fresh),
            toRow: r,
            spawnOrder: missingCount - 1 - r
          });
        }

        nextGrid.push(newCol);
        columnDrops.push({ col: c, moves, spawns });
      }

      tumbles.push({
        stepIndex: stepIdx,
        clusters,
        stepWin,
        cumulativeRawWin: rawTumbleWin,
        removedKeys: Array.from(removedKeys),
        columnDrops,
        gridAfter: this._cloneGrid(nextGrid)
      });

      currentGrid = nextGrid;
    }

    // 2. Multiplier Orb Resolution at end of tumble sequence
    const finalOrbs = this._countOrbs(currentGrid);
    const orbSum = finalOrbs.reduce((s, o) => s + o.value, 0);
    let appliedMultiplier = 1;
    let totalBonusMultBefore = this.totalBonusMultiplier;
    let totalBonusMultAfter = this.totalBonusMultiplier;
    let addedToBonusMult = 0;
    let multipliedTumbleWin = rawTumbleWin;

    if (rawTumbleWin > 0 && orbSum > 0) {
      if (this.inFreeSpins) {
        // Authentic Gates of Olympus rule: orb values add to running Total Multiplier,
        // and the NEW Total Multiplier multiplies the tumble sequence win!
        addedToBonusMult = orbSum;
        this.totalBonusMultiplier += orbSum;
        totalBonusMultAfter = this.totalBonusMultiplier;
        appliedMultiplier = this.totalBonusMultiplier;
      } else {
        appliedMultiplier = orbSum;
      }
      multipliedTumbleWin = Number((rawTumbleWin * appliedMultiplier).toFixed(2));
    }

    // 3. Scatter & Super Scatter Resolution on final grid
    const scatterInfo = this._findScatters(currentGrid);
    let scatterWin = 0;
    let superScatterWin = 0;
    let superScatterMult = 0;
    let freeSpinsTriggered = null;
    let retriggeredSpins = 0;

    if (!this.inFreeSpins) {
      if (scatterInfo.totalCount >= 4) {
        const superCnt = Math.min(4, scatterInfo.superList.length);
        const clampedTotal = Math.min(6, scatterInfo.totalCount);

        if (superCnt > 0) {
          // Super Scatter instant prize ladder (1=100x, 2=500x, 3=5,000x, 4=50,000x!)
          superScatterMult = SUPER_SCATTER_PRIZES[superCnt] || 0;
          superScatterWin = Number((superScatterMult * baseBet).toFixed(2));
        }
        // Regular Scatter payout (3x / 5x / 100x)
        const regMult = SCATTER_PAYOUTS[clampedTotal] || 0;
        scatterWin = Number((regMult * baseBet).toFixed(2));

        freeSpinsTriggered = {
          spinsAwarded: GAME_CONFIG.FREE_SPINS_INITIAL,
          isSuper: wasBuyMode === 'SUPER',
          totalScatters: scatterInfo.totalCount,
          regularScatters: scatterInfo.regular.length,
          superScatters: scatterInfo.superList.length,
          scatterWin,
          superScatterWin,
          superScatterMult,
          positions: [...scatterInfo.regular, ...scatterInfo.superList]
        };
      }
    } else {
      // During Free Spins: 3+ regular Scatters award +5 extra Free Spins (unlimited retriggers)
      if (scatterInfo.regular.length >= 3) {
        retriggeredSpins = GAME_CONFIG.FREE_SPINS_RETRIGGER;
        this.freeSpinsRemaining += retriggeredSpins;
      }
    }

    // 4. Total Spin Win & 50,000× Hard Max Win Cap Enforcement
    const rawSpinTotal = Number((multipliedTumbleWin + scatterWin + superScatterWin).toFixed(2));
    const maxCap = Number((baseBet * GAME_CONFIG.MAX_WIN_MULTIPLIER).toFixed(2));
    let totalWin = rawSpinTotal;
    let hitMaxWin = false;

    if (this.inFreeSpins) {
      const headroom = Math.max(0, Number((maxCap - this.freeSpinsTotalWin).toFixed(2)));
      if (totalWin >= headroom) {
        totalWin = headroom;
        if (this.freeSpinsTotalWin + totalWin >= maxCap - 0.005) {
          hitMaxWin = true;
          this.bonusMaxCapHit = true;
        }
      }
    } else if (totalWin >= maxCap) {
      totalWin = maxCap;
      hitMaxWin = true;
      // Official rule: if 4 Super Scatters award the 50,000× cap immediately, the round caps out & ends!
      if (freeSpinsTriggered && superScatterMult >= GAME_CONFIG.MAX_WIN_MULTIPLIER) {
        freeSpinsTriggered.cappedAtMaxWin = true;
      }
    }

    return {
      initialGrid,
      zeusPreSpinOrbs,
      finalGrid: currentGrid,
      tumbles,
      rawTumbleWin,
      finalOrbs,
      orbSum,
      appliedMultiplier,
      addedToBonusMult,
      totalBonusMultBefore,
      totalBonusMultAfter,
      multipliedTumbleWin,
      scatters: scatterInfo,
      scatterWin,
      superScatterWin,
      superScatterMult,
      freeSpinsTriggered,
      retriggeredSpins,
      totalWin,
      hitMaxWin,
      wasBuyMode
    };
  }

  startFreeSpins({ isSuper = false, initialSpins = GAME_CONFIG.FREE_SPINS_INITIAL, seedWin = 0 } = {}) {
    this.inFreeSpins = true;
    this.isSuperFreeSpins = Boolean(isSuper);
    this.freeSpinsRemaining = initialSpins;
    this.freeSpinsTotalPlayed = 0;
    this.freeSpinsTotalWin = Number((seedWin || 0).toFixed(2));
    this.totalBonusMultiplier = 0;
    this.bonusMaxCapHit = false;
  }

  endFreeSpins() {
    const summary = {
      isSuper: this.isSuperFreeSpins,
      totalSpins: this.freeSpinsTotalPlayed,
      totalWin: Number(this.freeSpinsTotalWin.toFixed(2)),
      finalMultiplier: this.totalBonusMultiplier,
      hitMaxWin: this.bonusMaxCapHit
    };
    this.inFreeSpins = false;
    this.isSuperFreeSpins = false;
    this.freeSpinsRemaining = 0;
    this.freeSpinsTotalPlayed = 0;
    this.freeSpinsTotalWin = 0;
    this.totalBonusMultiplier = 0;
    this.bonusMaxCapHit = false;
    return summary;
  }
}
