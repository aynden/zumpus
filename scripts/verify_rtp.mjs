import assert from 'node:assert/strict';
import {
  GAME_CONFIG,
  SUPER_SCATTER_PRIZES,
  SUPER_MULTIPLIER_VALUES,
  getClusterMultiplier
} from '../js/config.js';
import { OlympusEngine } from '../js/engine.js';

function runDeterministicUnitTests() {
  const engine = new OlympusEngine();
  const mk = (id, orbValue = null) => engine.createCell(id, { orbValue });

  // 1. Verify exact Pay Anywhere paytable tiers for Crown, Hourglass, Ring, Chalice, and all 5 Gems
  assert.equal(getClusterMultiplier('CROWN', 7), 0);
  assert.equal(getClusterMultiplier('CROWN', 8), 10);
  assert.equal(getClusterMultiplier('CROWN', 10), 25);
  assert.equal(getClusterMultiplier('CROWN', 12), 50);
  assert.equal(getClusterMultiplier('HOURGLASS', 8), 2.5);
  assert.equal(getClusterMultiplier('HOURGLASS', 10), 10);
  assert.equal(getClusterMultiplier('HOURGLASS', 15), 25);
  assert.equal(getClusterMultiplier('RING', 8), 2);
  assert.equal(getClusterMultiplier('RING', 11), 5);
  assert.equal(getClusterMultiplier('RING', 12), 15);
  assert.equal(getClusterMultiplier('CHALICE', 8), 1.5);
  assert.equal(getClusterMultiplier('CHALICE', 10), 2);
  assert.equal(getClusterMultiplier('CHALICE', 12), 12);
  assert.equal(getClusterMultiplier('GEM_RED', 8), 1);
  assert.equal(getClusterMultiplier('GEM_PURPLE', 10), 1.2);
  assert.equal(getClusterMultiplier('GEM_YELLOW', 12), 5);
  assert.equal(getClusterMultiplier('GEM_GREEN', 8), 0.4);
  assert.equal(getClusterMultiplier('GEM_BLUE', 8), 0.25);
  assert.equal(getClusterMultiplier('GEM_BLUE', 12), 2);

  // 2. Base game multiplier orb summation (100x + 500x = 600x applied to Crown win)
  engine.setForcedOutcome('ZEUS_500X');
  const orbRes = engine.evaluateSpin(2.0);
  assert.ok(orbRes.tumbles.length >= 1);
  assert.ok(orbRes.orbSum >= 600);
  assert.equal(orbRes.appliedMultiplier, orbRes.orbSum);
  assert.equal(orbRes.multipliedTumbleWin, Number((orbRes.rawTumbleWin * orbRes.orbSum).toFixed(2)));

  // 3. Super Scatter instant win ladder (1=100x, 2=500x, 3=5,000x, 4=50,000x MAX WIN)
  for (const [cnt, expectedMult] of Object.entries(SUPER_SCATTER_PRIZES)) {
    engine.setForcedOutcome(`SUPER_SCATTER_${cnt}`);
    const res = engine.evaluateSpin(2.0);
    assert.ok(res.freeSpinsTriggered, `Expected Free Spins trigger for ${cnt} Super Scatters`);
    assert.equal(res.superScatterMult, expectedMult);
    if (Number(cnt) === 4) {
      assert.equal(res.totalWin, 100000.0); // 50,000x * €2.00 cap
      assert.equal(res.hitMaxWin, true);
      assert.equal(res.freeSpinsTriggered.cappedAtMaxWin, true);
    } else {
      assert.equal(res.superScatterWin, expectedMult * 2.0);
      assert.equal(res.freeSpinsTriggered.spinsAwarded, 15);
    }
  }

  // 4. Free Spins persistent Total Multiplier & no Super Scatters inside Free Spins
  engine.startFreeSpins({ isSuper: false });
  let prevTotalMult = 0;
  for (let i = 0; i < 60; i++) {
    const res = engine.evaluateSpin(2.0);
    assert.equal(res.scatters.superList.length, 0, 'Super Scatters must NEVER appear in Free Spins');
    assert.ok(engine.totalBonusMultiplier >= prevTotalMult, 'Total Multiplier must never reset or decrease');
    if (res.rawTumbleWin > 0 && res.orbSum > 0) {
      assert.equal(engine.totalBonusMultiplier, prevTotalMult + res.orbSum);
      assert.equal(res.appliedMultiplier, engine.totalBonusMultiplier);
    } else if (res.rawTumbleWin > 0 && res.orbSum === 0) {
      assert.equal(res.appliedMultiplier, 1, 'Winning FS spin with no new orb does not apply Total Multiplier');
    }
    prevTotalMult = engine.totalBonusMultiplier;
  }
  engine.endFreeSpins();

  // 5. Super Free Spins invariant: ALL Multiplier Orbs >= 10x
  engine.startFreeSpins({ isSuper: true });
  for (let i = 0; i < 120; i++) {
    const res = engine.evaluateSpin(2.0);
    for (const orb of res.finalOrbs) {
      assert.ok(orb.value >= 10, `Super Free Spins orb must be >= 10x, got ${orb.value}x`);
      assert.ok(SUPER_MULTIPLIER_VALUES.includes(orb.value));
    }
  }
  engine.endFreeSpins();

  // 6. Retrigger (+5 spins on 3+ Scatters during Free Spins)
  engine.startFreeSpins({ isSuper: false, initialSpins: 10 });
  engine.setForcedOutcome('RETRIGGER_BONUS');
  const retrigRes = engine.evaluateSpin(2.0);
  assert.equal(retrigRes.retriggeredSpins, 5);
  assert.equal(engine.freeSpinsRemaining, 15);
  engine.endFreeSpins();

  // 7. Hard 50,000x cap inside Free Spins
  engine.startFreeSpins({ isSuper: true, initialSpins: 15, seedWin: 49999.0 });
  engine.setForcedOutcome('ZEUS_500X');
  const capRes = engine.evaluateSpin(1.0);
  assert.ok(capRes.totalWin <= 1.0 + 1e-6);
  assert.equal(capRes.hitMaxWin, true);
  assert.equal(engine.bonusMaxCapHit, true);
  engine.endFreeSpins();

  // 8. Check clean 6x5 grid dimensions & zero Wilds
  for (let i = 0; i < 50; i++) {
    const g = engine.generateInitialGrid({ applyForced: false });
    assert.equal(g.length, 6);
    for (let c = 0; c < 6; c++) {
      assert.equal(g[c].length, 5);
    }
  }

  console.log('✓ All Gates of Olympus Super Scatter deterministic unit tests passed!');
}

function runMonteCarlo() {
  const engine = new OlympusEngine();
  const baseBet = 1.0;

  const simFreeSpinsRound = (isSuper, seedWin = 0) => {
    engine.startFreeSpins({ isSuper, initialSpins: GAME_CONFIG.FREE_SPINS_INITIAL, seedWin });
    while (engine.freeSpinsRemaining > 0 && !engine.bonusMaxCapHit) {
      engine.freeSpinsRemaining--;
      engine.freeSpinsTotalPlayed++;
      const res = engine.evaluateSpin(baseBet);
      engine.freeSpinsTotalWin = Number((engine.freeSpinsTotalWin + res.totalWin).toFixed(2));
    }
    return engine.endFreeSpins();
  };

  // A. Standard Base Game + Natural Free Spins (120,000 spins)
  const BASE_SPINS = 500000;
  engine.setAnteBet(false);
  let baseReturn = 0;
  let baseHits = 0;
  let fsTriggers = 0;
  let superScatterTriggers = 0;

  for (let i = 0; i < BASE_SPINS; i++) {
    const res = engine.evaluateSpin(baseBet);
    if (res.totalWin > 0) baseHits++;
    if (res.freeSpinsTriggered) {
      fsTriggers++;
      if (res.freeSpinsTriggered.superScatters > 0) superScatterTriggers++;
      if (res.freeSpinsTriggered.cappedAtMaxWin) {
        baseReturn += res.totalWin;
      } else {
        const bonus = simFreeSpinsRound(false, res.totalWin);
        baseReturn += bonus.totalWin;
      }
    } else {
      baseReturn += res.totalWin;
    }
  }

  // B. Ante Bet (+50% stake, 60,000 spins)
  const ANTE_SPINS = 300000;
  engine.setAnteBet(true);
  let anteReturn = 0;
  let anteTriggers = 0;
  for (let i = 0; i < ANTE_SPINS; i++) {
    const res = engine.evaluateSpin(baseBet);
    if (res.freeSpinsTriggered) {
      anteTriggers++;
      if (res.freeSpinsTriggered.cappedAtMaxWin) {
        anteReturn += res.totalWin;
      } else {
        const bonus = simFreeSpinsRound(false, res.totalWin);
        anteReturn += bonus.totalWin;
      }
    } else {
      anteReturn += res.totalWin;
    }
  }
  engine.setAnteBet(false);

  // C. Buy Free Spins (100x, 4,000 buys)
  const BUY_ROUNDS = 4000;
  let buyFsSum = 0;
  let buyFsBest = 0;
  for (let i = 0; i < BUY_ROUNDS; i++) {
    engine.prepareBonusBuy(false);
    const trig = engine.evaluateSpin(baseBet);
    const bonus = simFreeSpinsRound(false, trig.totalWin);
    buyFsSum += bonus.totalWin;
    if (bonus.totalWin > buyFsBest) buyFsBest = bonus.totalWin;
  }

  // D. Buy Super Free Spins (500x, 4,000 buys)
  let buySuperSum = 0;
  let buySuperBest = 0;
  for (let i = 0; i < BUY_ROUNDS; i++) {
    engine.prepareBonusBuy(true);
    const trig = engine.evaluateSpin(baseBet);
    const bonus = simFreeSpinsRound(true, trig.totalWin);
    buySuperSum += bonus.totalWin;
    if (bonus.totalWin > buySuperBest) buySuperBest = bonus.totalWin;
  }

  const baseRtp = (baseReturn / BASE_SPINS) * 100;
  const anteRtp = (anteReturn / (ANTE_SPINS * 1.5)) * 100;
  const buyFsAvg = buyFsSum / BUY_ROUNDS;
  const buySuperAvg = buySuperSum / BUY_ROUNDS;

  console.log('\n=== Gates of Olympus Super Scatter — Monte Carlo RTP Report ===');
  console.log(`Base Hit Frequency:      ${((baseHits / BASE_SPINS) * 100).toFixed(2)}%`);
  console.log(`Base Bonus Frequency:    1 in ${(BASE_SPINS / Math.max(1, fsTriggers)).toFixed(1)} spins (${fsTriggers} triggers, ${superScatterTriggers} with Super Scatter)`);
  console.log(`Ante Bonus Frequency:    1 in ${(ANTE_SPINS / Math.max(1, anteTriggers)).toFixed(1)} spins (${anteTriggers} triggers)`);
  console.log(`Base Game Total RTP:     ${baseRtp.toFixed(2)}% (Target ~96.50%)`);
  console.log(`Ante Bet (+50%) RTP:     ${anteRtp.toFixed(2)}% (Target ~96.55%)`);
  console.log(`Buy Free Spins (100x):   avg ${buyFsAvg.toFixed(2)}x -> RTP ${buyFsAvg.toFixed(2)}% (max ${buyFsBest.toFixed(1)}x)`);
  console.log(`Buy Super FS (500x):     avg ${buySuperAvg.toFixed(2)}x -> RTP ${(buySuperAvg / 5).toFixed(2)}% (max ${buySuperBest.toFixed(1)}x)`);
}

runDeterministicUnitTests();
runMonteCarlo();
