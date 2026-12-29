/**
 * Gates of Olympus Super Scatter™ — Mythological Audio, Orchestral BGM & Zeus Voice Engine
 *
 * Features:
 *  - Automatic dual-mode epic mythological orchestral soundtrack (no manual track switcher):
 *      * Base Game:   assets/audio/bgm_olympus_base.mp3  (majestic temple harp, choir & strings)
 *      * Free Spins:  assets/audio/bgm_olympus_bonus.mp3 (intense stormy orchestral brass & timpani)
 *    Smoothly crossfades on bonus entry and exit!
 *  - 12 Studio-mastered booming English Zeus Voice Lines (assets/audio/voice_*.mp3) with
 *    cooldown protection so Zeus never overlaps himself, independent Voice toggle, and
 *    Web Speech API fallback if audio decode fails.
 *  - Authentic Gates of Olympus SFX:
 *      * Heavy marble reel-column drop thuds
 *      * Ascending crystalline Greek harp/bell chord scaling up with each consecutive tumble!
 *      * Electric crackle + sub-bass thunderclap when Zeus zaps Multiplier Orbs
 *      * Resonant bronze temple gong + shimmering choir chord for Scatters & Super Scatters
 *      * Dramatic rising anticipation pulse when 3 Scatters are already on screen
 *      * Real coin cascade & rising odometer ticks for celebrations
 */

export const ZEUS_VOICE_LINES = {
  welcome:       { url: 'assets/audio/voice_welcome.mp3',       text: 'Welcome to the Gates of Olympus!' },
  ascend:        { url: 'assets/audio/voice_ascend.mp3',        text: 'Ascend!' },
  olympus:       { url: 'assets/audio/voice_olympus.mp3',       text: 'Olympus!' },
  mighty_power:  { url: 'assets/audio/voice_mighty_power.mp3',  text: 'Mighty power!' },
  legacy:        { url: 'assets/audio/voice_legacy.mp3',        text: 'Legacy!' },
  behold:        { url: 'assets/audio/voice_behold.mp3',        text: 'Behold!' },
  thunder:       { url: 'assets/audio/voice_thunder.mp3',       text: 'Feel the thunder!' },
  power:         { url: 'assets/audio/voice_power.mp3',         text: 'Power of Olympus!' },
  wrath:         { url: 'assets/audio/voice_wrath.mp3',         text: 'Feel the wrath of Zeus!' },
  unleash:       { url: 'assets/audio/voice_unleash.mp3',       text: 'Unleash the lightning!' },
  freespins:     { url: 'assets/audio/voice_freespins.mp3',     text: 'Free Spins! Enter Olympus!' },
  super_scatter: { url: 'assets/audio/voice_super_scatter.mp3', text: 'Super Scatter! Tremble before the gods!' },
  retrigger:     { url: 'assets/audio/voice_retrigger.mp3',     text: 'More spins! The gods favor you!' },
  magnificent:   { url: 'assets/audio/voice_magnificent.mp3',   text: 'Magnificent!' },
  laugh:         { url: 'assets/audio/voice_laugh.mp3',         text: 'Ha ha ha! Divine victory!' },
  maxwin:        { url: 'assets/audio/voice_maxwin.mp3',        text: 'Max Win! You have conquered Olympus!' }
};

export const ZEUS_MULTIPLIER_POOL = ['ascend', 'olympus', 'mighty_power', 'legacy'];

export class OlympusAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.voiceGain = null;

    this.isMuted = false;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.voiceEnabled = true;
    this.volume = 0.82;

    this.bgmMode = 'base'; // 'base' | 'bonus'
    this.isPlayingBGM = false;
    this.bgmElements = {};
    this.activeBgmEl = null;
    this._fadeInterval = null;

    this.buffers = {};
    this.loadingPromise = null;
    this._riserTimer = null;
    this._anticipationNode = null;
    this._anticipationGain = null;
    this._celebrationNode = null;
    this._celebrationGain = null;
    this._activeVoiceSrc = null;
    this._lastVoiceAt = 0;
    this._lastMultVoiceIdx = -1;

    // Optional callback fired whenever Zeus speaks (for subtitle pill & Zeus visual glow!)
    this.onZeusSpeak = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.94;
        this.sfxGain.connect(this.masterGain);

        this.voiceGain = this.ctx.createGain();
        this.voiceGain.gain.value = 1.25;
        this.voiceGain.connect(this.masterGain);
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.loadingPromise) {
      this.loadingPromise = this._loadSamples();
    }
  }

  async _loadSamples() {
    if (!this.ctx) return;

    // Load high-impact orchestral SFX first so they are ready on the very first spin
    const files = {
      bet_up:        'assets/audio/sfx_bet_up.mp3',
      bet_down:      'assets/audio/sfx_bet_down.mp3',
      reel_drop:     'assets/audio/sfx_reel_drop.mp3',
      tumble_win:    'assets/audio/sfx_tumble_win.mp3',
      scatter_1:     'assets/audio/sfx_scatter_1.mp3',
      scatter_2:     'assets/audio/sfx_scatter_2.mp3',
      scatter_3:     'assets/audio/sfx_scatter_3.mp3',
      scatter_4:     'assets/audio/sfx_scatter_4.mp3',
      super_scatter: 'assets/audio/sfx_super_scatter.mp3',
      anticipation:  'assets/audio/sfx_anticipation.mp3',
      bonus_trigger: 'assets/audio/sfx_bonus_trigger.mp3',
      zeus_strike:   'assets/audio/sfx_zeus_strike.mp3',
      celebration:   'assets/audio/sfx_celebration.mp3',
      coins:         'assets/audio/sfx_coins.ogg',
      coin_drop:     'assets/audio/sfx_coin_drop.ogg'
    };
    for (const [k, def] of Object.entries(ZEUS_VOICE_LINES)) {
      files[`voice_${k}`] = def.url;
    }

    const entries = Object.entries(files);
    const batchSize = 2;
    for (let i = 0; i < entries.length; i += batchSize) {
      const batch = entries.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async ([key, url]) => {
          if (this.buffers[key]) return;
          try {
            const resp = await fetch(url);
            if (!resp.ok) return;
            const arr = await resp.arrayBuffer();
            this.buffers[key] = await this.ctx.decodeAudioData(arr);
          } catch (err) {
            console.warn(`Audio decode fallback (${url}):`, err);
          }
        })
      );
      if (i + batchSize < entries.length) {
        await new Promise(r => setTimeout(r, 120));
      }
    }
  }

  _playBuffer(key, { offset = 0, duration = null, rate = 1.0, gainVal = 0.85, targetNode = null } = {}) {
    if (!this.ctx || !this.buffers[key]) return null;
    const buf = this.buffers[key];
    const safeOffset = Math.min(Math.max(0, offset), Math.max(0, buf.duration - 0.04));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;

    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(gainVal, now);
    src.connect(g);
    g.connect(targetNode || this.sfxGain);

    if (duration !== null) {
      const dur = Math.min(duration, Math.max(0.05, buf.duration - safeOffset));
      g.gain.setValueAtTime(gainVal, now + Math.max(0.01, dur - 0.06));
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.start(now, safeOffset, dur);
    } else {
      src.start(now, safeOffset);
    }
    return src;
  }

  _getTargetBgmVol() {
    if (this.isMuted || !this.musicEnabled) return 0;
    return this.bgmMode === 'bonus' ? this.volume * 0.46 : this.volume * 0.38;
  }

  _syncBgmVolume() {
    if (!this.activeBgmEl) return;
    this.activeBgmEl.volume = Math.max(0, Math.min(1, this._getTargetBgmVol()));
  }

  setMute(muted) {
    this.isMuted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
    this._syncBgmVolume();
  }

  toggleMusic(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (!this.musicEnabled) {
      this.stopBGM();
    } else {
      this.startBGM(this.bgmMode);
    }
  }

  toggleVoice(enabled) {
    this.voiceEnabled = Boolean(enabled);
    if (!this.voiceEnabled && this._activeVoiceSrc) {
      try { this._activeVoiceSrc.stop(); } catch (_) {}
      this._activeVoiceSrc = null;
    }
  }

  startBGM(mode = 'base') {
    this.init();
    const targetMode = mode === 'bonus' ? 'bonus' : 'base';
    const prevMode = this.bgmMode;
    this.bgmMode = targetMode;
    this.isPlayingBGM = true;

    if (!this.musicEnabled) return;

    const urlMap = {
      base: 'assets/audio/bgm_olympus_base.mp3',
      bonus: 'assets/audio/bgm_olympus_bonus.mp3'
    };

    if (!this.bgmElements[targetMode]) {
      const el = new Audio(urlMap[targetMode]);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0;
      this.bgmElements[targetMode] = el;
    }

    const nextEl = this.bgmElements[targetMode];
    const prevEl = this.activeBgmEl;

    if (prevEl && prevEl !== nextEl) {
      this._crossfadeBgm(prevEl, nextEl);
    } else {
      this.activeBgmEl = nextEl;
      this._syncBgmVolume();
      const p = nextEl.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }

    if (prevMode !== targetMode) {
      // Subtle ambient transition swell
      this._playOrchestralSwell(targetMode === 'bonus');
    }
  }

  _crossfadeBgm(fromEl, toEl) {
    if (this._fadeInterval) clearInterval(this._fadeInterval);
    this.activeBgmEl = toEl;
    toEl.volume = 0;
    const p = toEl.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});

    let step = 0;
    const steps = 16;
    const startFromVol = fromEl.volume;
    this._fadeInterval = setInterval(() => {
      step++;
      const t = step / steps;
      const targetVol = this._getTargetBgmVol();
      toEl.volume = Math.max(0, Math.min(1, targetVol * t));
      fromEl.volume = Math.max(0, Math.min(1, startFromVol * (1 - t)));
      if (step >= steps) {
        clearInterval(this._fadeInterval);
        this._fadeInterval = null;
        try { fromEl.pause(); } catch (_) {}
      }
    }, 45);
  }

  stopBGM() {
    this.isPlayingBGM = false;
    if (this._fadeInterval) {
      clearInterval(this._fadeInterval);
      this._fadeInterval = null;
    }
    for (const el of Object.values(this.bgmElements)) {
      try { el.pause(); } catch (_) {}
    }
  }

  /**
   * Plays one of Zeus's 12 booming godlike voice lines (with priority override & BGM ducking)
   */
  async playZeusVoice(key, { force = false } = {}) {
    this.init();
    if (!this.voiceEnabled || this.isMuted) return;
    const def = ZEUS_VOICE_LINES[key];
    if (!def) return;

    const nowMs = Date.now();
    if (!force && nowMs - this._lastVoiceAt < 1800) return;
    this._lastVoiceAt = nowMs;

    if (this.onZeusSpeak) {
      this.onZeusSpeak(def.text, key);
    }

    // Stop any previous voice line cleanly
    if (this._activeVoiceSrc) {
      try { this._activeVoiceSrc.stop(); } catch (_) {}
      this._activeVoiceSrc = null;
    }

    const bufKey = `voice_${key}`;
    // Guarantee studio-mastered godlike voice is decoded even on the very first click
    if (this.ctx && !this.buffers[bufKey]) {
      try {
        const resp = await fetch(def.url);
        if (resp.ok) {
          const arr = await resp.arrayBuffer();
          this.buffers[bufKey] = await this.ctx.decodeAudioData(arr);
        }
      } catch (err) {
        console.warn(`On-demand Zeus voice load failed (${def.url}):`, err);
      }
    }

    if (!this.voiceEnabled || this.isMuted) return;

    if (this.ctx && this.buffers[bufKey]) {
      // Smoothly duck BGM while Zeus speaks so his booming voice commands the mix
      if (this.activeBgmEl && this.musicEnabled && !this.isMuted) {
        const normalVol = this._getTargetBgmVol();
        this.activeBgmEl.volume = normalVol * 0.42;
        const restoreMs = Math.max(1000, Math.round(this.buffers[bufKey].duration * 1000) + 180);
        setTimeout(() => {
          if (this.activeBgmEl && this.musicEnabled && !this.isMuted) {
            this.activeBgmEl.volume = this._getTargetBgmVol();
          }
        }, restoreMs);
      }

      const src = this._playBuffer(bufKey, { gainVal: 1.05, targetNode: this.voiceGain });
      this._activeVoiceSrc = src;
      return;
    }

    // Last-resort fallback only if network/decode truly failed
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(def.text);
        utt.lang = 'en-US';
        utt.pitch = 0.25;
        utt.rate = 0.80;
        utt.volume = Math.min(1, this.volume);
        window.speechSynthesis.speak(utt);
      } catch (_) {}
    }
  }

  /**
   * Authentic Gates of Olympus Zeus voice cue when blasting Multiplier Orbs with lightning:
   * "Ascend!", "Olympus!", "Mighty power!", "Legacy!"
   */
  playZeusMultiplierVoice(maxOrbValue) {
    let idx = Math.floor(Math.random() * ZEUS_MULTIPLIER_POOL.length);
    if (idx === this._lastMultVoiceIdx) {
      idx = (idx + 1) % ZEUS_MULTIPLIER_POOL.length;
    }
    this._lastMultVoiceIdx = idx;
    const key = ZEUS_MULTIPLIER_POOL[idx];
    this.playZeusVoice(key, { force: maxOrbValue >= 15 });
  }

  // ===========================================================================
  // Authentic Mount Olympus & Pragmatic Play Synthesized + Sampled SFX
  // ===========================================================================

  playButtonClick() {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    if (this.buffers.coin_drop) {
      this._playBuffer('coin_drop', { offset: 0.02, duration: 0.11, rate: 1.7, gainVal: 0.38 });
    }
  }

  /**
   * Tactile Cabinet Micro-Switch clicker for + / - bet controls (Option #7).
   * @param {number} dir - Positive for bet increase (+), negative for decrease (-).
   */
  playBetClick(dir = 1) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    const key = dir >= 0 ? 'bet_up' : 'bet_down';
    if (this.buffers[key]) {
      this._playBuffer(key, { gainVal: 0.82 });
      return;
    }
    // Instant procedural fallback if sample is still decoding on the very first click
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(dir >= 0 ? 620 : 470, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  playSpinStart() {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Deep temple marble mechanical swoosh
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.13);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  /**
   * Heavy marble slab drop thud + resonant Scatter gong / Super Scatter electric chime / Orb glint
   */
  playReelDrop(colIdx = 0, { hasScatter = false, hasSuperScatter = false, scatterCount = 0, orbValue = 0 } = {}) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Weighty authentic marble stone-slab drop impact
    if (this.buffers.reel_drop) {
      this._playBuffer('reel_drop', { gainVal: 0.52, rate: 0.94 + colIdx * 0.032 });
    } else {
      const thud = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(118 + colIdx * 10, now);
      thud.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      tg.gain.setValueAtTime(0.32, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      thud.connect(tg);
      tg.connect(this.sfxGain);
      thud.start(now);
      thud.stop(now + 0.14);
    }

    if (hasSuperScatter) {
      // Massive Super Scatter thunderbolt + cinematic BRAAAM + cathedral gong + choir!
      if (this.buffers.super_scatter) {
        this._playBuffer('super_scatter', { gainVal: 1.05, rate: 1.0 + Math.min(0.08, Math.max(0, scatterCount - 1) * 0.025) });
      } else {
        this.playZeusLightning(250);
      }
    } else if (hasScatter) {
      // Dramatic ascending Olympian brass, bronze cathedral bell, war timpani & choir (1..4+)
      const tier = Math.min(4, Math.max(1, scatterCount));
      const key = `scatter_${tier}`;
      if (this.buffers[key]) {
        const extraLift = scatterCount > 4 ? 1.0 + Math.min(0.14, (scatterCount - 4) * 0.06) : 1.0;
        const gainBoost = 0.88 + tier * 0.05;
        this._playBuffer(key, { gainVal: gainBoost, rate: extraLift });
      } else {
        // Fallback dramatic dark horn + bell chord if still loading
        const scale = [293.66, 349.23, 440.0, 587.33];
        const baseF = scale[tier - 1];
        [baseF * 0.5, baseF, baseF * 1.5].forEach((f, i) => {
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = 'sawtooth';
          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(1100, now);
          o.frequency.setValueAtTime(f, now + i * 0.02);
          g.gain.setValueAtTime(0.18 / (i + 1), now + i * 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
          o.connect(lp);
          lp.connect(g);
          g.connect(this.sfxGain);
          o.start(now + i * 0.02);
          o.stop(now + 0.9);
        });
      }
    }

    if (orbValue > 0) {
      // Shimmering crystal orb landing chime
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(orbValue >= 50 ? 1174 : 880, now + 0.03);
      o.frequency.exponentialRampToValueAtTime(orbValue >= 50 ? 1760 : 1318, now + 0.22);
      g.gain.setValueAtTime(0.20, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now + 0.03);
      o.stop(now + 0.28);
    }
  }

  /**
   * Iconic Gates of Olympus ascending crystalline orchestral harp/celesta chime per consecutive tumble!
   */
  playTumbleWin(stepIndex = 0) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;

    const stepSemis = Math.min(stepIndex * 1.5, 12);
    const pitchMult = Math.pow(2, stepSemis / 12);

    if (this.buffers.tumble_win) {
      this._playBuffer('tumble_win', { gainVal: 0.90, rate: pitchMult });
    } else {
      const now = this.ctx.currentTime;
      const chord = [293.66, 349.23, 440.0, 587.33].map(f => f * pitchMult);
      chord.forEach((f, idx) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + idx * 0.045);
        g.gain.setValueAtTime(0.20, now + idx * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.36);
        o.connect(g);
        g.connect(this.sfxGain);
        o.start(now + idx * 0.045);
        o.stop(now + idx * 0.045 + 0.38);
      });
    }

    if (this.buffers.coin_drop) {
      this._playBuffer('coin_drop', { offset: 0.01, duration: 0.14, rate: 1.0 + stepIndex * 0.08, gainVal: 0.38 });
    }
  }

  playTumbleRefill(newOrbMax = 0) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const thud = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(115, now);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.10);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thud.connect(g);
    g.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.12);

    if (newOrbMax > 0) {
      this.playZeusLightning(newOrbMax);
    }
  }

  /**
   * Visceral Zeus thunderbolt crack + deep shockwave boom when zapping a Multiplier Orb!
   */
  playZeusLightning(orbValue = 10) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;

    if (this.buffers.zeus_strike) {
      const rate = orbValue >= 100 ? 0.90 : orbValue >= 25 ? 0.96 : 1.04;
      const gainVal = orbValue >= 100 ? 1.05 : orbValue >= 25 ? 0.92 : 0.78;
      this._playBuffer('zeus_strike', { gainVal, rate });
      return;
    }

    const now = this.ctx.currentTime;
    const dur = orbValue >= 50 ? 0.65 : 0.42;
    const sampleCount = Math.floor(this.ctx.sampleRate * dur);
    const noiseBuf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.pow(1 - i / sampleCount, 1.5);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(480, now + dur);
    bp.Q.value = 1.4;

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(orbValue >= 50 ? 0.45 : 0.30, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noiseSrc.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    noiseSrc.start(now);

    const boom = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(98, now);
    boom.frequency.exponentialRampToValueAtTime(32, now + dur);
    bg.gain.setValueAtTime(orbValue >= 50 ? 0.50 : 0.34, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    boom.connect(bg);
    bg.connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + dur + 0.02);
  }

  playOrbImpact(value = 10) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const f = value >= 100 ? 880 : value >= 25 ? 698.46 : 587.33;
    [f, f * 1.5].forEach((freq, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, now + i * 0.025);
      g.gain.setValueAtTime(0.24, now + i * 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now + i * 0.025);
      o.stop(now + 0.35);
    });
  }

  playBonusTrigger(isSuperScatter = false) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;

    if (this.buffers.bonus_trigger) {
      this._playBuffer('bonus_trigger', { gainVal: 1.05, rate: isSuperScatter ? 1.03 : 1.0 });
      if (isSuperScatter && this.buffers.super_scatter) {
        this._playBuffer('super_scatter', { gainVal: 0.65, rate: 0.98 });
      }
    } else {
      this.playZeusLightning(500);
    }

    if (this.buffers.coins) {
      this._playBuffer('coins', { offset: 0, duration: 2.1, rate: 1.0, gainVal: 0.72 });
    }
  }

  playWinChime(isBig = false) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    if (this.buffers.coins) {
      this._playBuffer('coins', { offset: 0.06, duration: isBig ? 2.0 : 0.9, rate: isBig ? 1.0 : 1.12, gainVal: 0.82 });
    }
    const now = this.ctx.currentTime;
    const notes = isBig ? [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66] : [293.66, 440.0, 587.33, 739.99];
    notes.forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now + i * 0.055);
      g.gain.setValueAtTime(0.20, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.44);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now + i * 0.055);
      o.stop(now + i * 0.055 + 0.46);
    });
  }

  _playOrchestralSwell(intense = false) {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = intense ? [146.83, 220.0, 293.66, 349.23] : [146.83, 220.0, 293.66];
    freqs.forEach(f => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);
      lp.frequency.exponentialRampToValueAtTime(1400, now + 0.65);

      o.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.07, now + 0.45);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

      o.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 1.2);
    });
  }

  startAnticipationRiser() {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    if (this._anticipationNode || this._riserTimer) return;

    // Dramatic pounding war-drums + dark rising orchestral string/choir storm tension!
    if (this.buffers.anticipation) {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.anticipation;
      src.loop = true;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.95, now + 0.16);

      src.connect(g);
      g.connect(this.sfxGain);
      src.start(now);
      this._anticipationNode = src;
      this._anticipationGain = g;
      return;
    }

    // Fallback deep timpani heartbeat if anticipation sample isn't decoded yet
    let step = 0;
    const beat = () => {
      if (!this.ctx || !this.sfxEnabled) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(95 + step * 4, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      g.gain.setValueAtTime(0.36, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.19);
      step++;
    };
    beat();
    this._riserTimer = setInterval(beat, 210);
  }

  stopAnticipationRiser() {
    if (this._anticipationNode) {
      const node = this._anticipationNode;
      const g = this._anticipationGain;
      this._anticipationNode = null;
      this._anticipationGain = null;
      if (this.ctx && g) {
        const now = this.ctx.currentTime;
        try {
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(g.gain.value, now);
          g.gain.linearRampToValueAtTime(0.001, now + 0.14);
          node.stop(now + 0.16);
        } catch (_) {
          try { node.stop(); } catch (__) {}
        }
      } else {
        try { node.stop(); } catch (_) {}
      }
    }
    if (this._riserTimer) {
      clearInterval(this._riserTimer);
      this._riserTimer = null;
    }
  }

  playCoinCountTick(progress = 0) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.buffers.coin_drop) {
      this._playBuffer('coin_drop', { offset: 0.01, duration: 0.075, rate: 1.22 + progress * 0.65, gainVal: 0.34 });
    }
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(720 + progress * 540, now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(now);
    o.stop(now + 0.06);
  }

  /**
   * Loops the upbeat orchestral brass + glockenspiel celebration fanfare during BIG/MEGA/MAX wins
   */
  startCelebrationMusic() {
    this.init();
    if (!this.sfxEnabled || !this.ctx || !this.buffers.celebration) return;
    this.stopCelebrationMusic();

    if (this.activeBgmEl && this.musicEnabled && !this.isMuted) {
      this.activeBgmEl.volume = this._getTargetBgmVol() * 0.25;
    }

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.celebration;
    src.loop = true;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.88, now + 0.14);

    src.connect(g);
    g.connect(this.sfxGain);
    src.start(now);

    this._celebrationNode = src;
    this._celebrationGain = g;
  }

  stopCelebrationMusic() {
    if (this._celebrationNode) {
      const node = this._celebrationNode;
      const g = this._celebrationGain;
      this._celebrationNode = null;
      this._celebrationGain = null;
      if (this.ctx && g) {
        const now = this.ctx.currentTime;
        try {
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(g.gain.value, now);
          g.gain.linearRampToValueAtTime(0.001, now + 0.22);
          node.stop(now + 0.25);
        } catch (_) {
          try { node.stop(); } catch (__) {}
        }
      } else {
        try { node.stop(); } catch (_) {}
      }
    }
    this._syncBgmVolume();
  }
}
