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
    this._activeVoiceSrc = null;
    this._lastVoiceAt = 0;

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
        this.sfxGain.gain.value = 0.90;
        this.sfxGain.connect(this.masterGain);

        this.voiceGain = this.ctx.createGain();
        this.voiceGain.gain.value = 1.15;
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

    const files = {
      coins: 'assets/audio/sfx_coins.ogg',
      coin_drop: 'assets/audio/sfx_coin_drop.ogg'
    };
    for (const [k, def] of Object.entries(ZEUS_VOICE_LINES)) {
      files[`voice_${k}`] = def.url;
    }

    const entries = Object.entries(files);
    const batchSize = 3;
    for (let i = 0; i < entries.length; i += batchSize) {
      const batch = entries.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async ([key, url]) => {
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
   * Plays one of Zeus's 12 booming voice lines (with priority override & ducking)
   */
  playZeusVoice(key, { force = false } = {}) {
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
    if (this.ctx && this.buffers[bufKey]) {
      // Gently duck BGM while Zeus speaks so his booming voice cuts through the orchestra!
      if (this.activeBgmEl && this.musicEnabled && !this.isMuted) {
        const normalVol = this._getTargetBgmVol();
        this.activeBgmEl.volume = normalVol * 0.55;
        const restoreMs = Math.max(900, Math.round(this.buffers[bufKey].duration * 1000) + 120);
        setTimeout(() => {
          if (this.activeBgmEl && this.musicEnabled && !this.isMuted) {
            this.activeBgmEl.volume = this._getTargetBgmVol();
          }
        }, restoreMs);
      }

      const src = this._playBuffer(bufKey, { gainVal: 1.0, targetNode: this.voiceGain });
      this._activeVoiceSrc = src;
      return;
    }

    // Fallback to deep-pitched Web Speech API if buffer isn't decoded yet
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(def.text);
        utt.lang = 'en-US';
        utt.pitch = 0.45;
        utt.rate = 0.85;
        utt.volume = Math.min(1, this.volume);
        window.speechSynthesis.speak(utt);
      } catch (_) {}
    }
  }

  /**
   * Contextual Zeus voice cue for Multiplier Orbs
   */
  playZeusMultiplierVoice(maxOrbValue) {
    if (maxOrbValue >= 100) {
      this.playZeusVoice(Math.random() < 0.5 ? 'wrath' : 'unleash', { force: true });
    } else if (maxOrbValue >= 25) {
      this.playZeusVoice(Math.random() < 0.5 ? 'power' : 'wrath');
    } else {
      const pool = ['behold', 'thunder', 'power'];
      this.playZeusVoice(pool[Math.floor(Math.random() * pool.length)]);
    }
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

    // Heavy stone/marble drop thud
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

    if (hasSuperScatter) {
      // Blazing Super Scatter lightning crack + angelic chord!
      this.playZeusLightning(100);
      const notes = [587.33, 880.0, 1174.66, 1760.0];
      notes.forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, now + i * 0.035);
        g.gain.setValueAtTime(0.14, now + i * 0.035);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.58 + i * 0.04);
        o.connect(g);
        g.connect(this.sfxGain);
        o.start(now + i * 0.035);
        o.stop(now + 0.62 + i * 0.04);
      });
    } else if (hasScatter) {
      // Ascending Olympian bronze temple bell per Scatter count (1..6)
      const scale = [440.0, 493.88, 587.33, 659.25, 783.99, 880.0];
      const baseF = scale[Math.min(scale.length - 1, Math.max(0, scatterCount - 1))];
      [baseF, baseF * 1.5, baseF * 2.0].forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.03);
        g.gain.setValueAtTime(0.24 / (i + 1), now + i * 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
        o.connect(g);
        g.connect(this.sfxGain);
        o.start(now + i * 0.03);
        o.stop(now + 0.55);
      });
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
   * Iconic Gates of Olympus ascending crystalline Greek harp/chime per consecutive tumble!
   */
  playTumbleWin(stepIndex = 0) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Heroic ascending D-minor / Phrygian-Olympic pitch progression per tumble step
    const stepSemis = Math.min(stepIndex * 2, 14);
    const pitchMult = Math.pow(2, stepSemis / 12);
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

    if (this.buffers.coin_drop) {
      this._playBuffer('coin_drop', { offset: 0.01, duration: 0.14, rate: 1.0 + stepIndex * 0.1, gainVal: 0.42 });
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
   * Electric crackle + deep sub-bass thunderclap when Zeus zaps a Multiplier Orb!
   */
  playZeusLightning(orbValue = 10) {
    this.init();
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Filtered noise crackle + thunder rumble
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

    // High electric snap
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

    // 2. Sub-bass thunder boom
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
    this.playZeusLightning(500);
    if (this.buffers.coins) {
      this._playBuffer('coins', { offset: 0, duration: 2.1, rate: 1.0, gainVal: 0.85 });
    }

    const now = this.ctx.currentTime;
    const fanfare = isSuperScatter
      ? [293.66, 440.0, 587.33, 698.46, 880.0, 1174.66, 1760.0]
      : [293.66, 349.23, 440.0, 587.33, 440.0, 587.33, 880.0];
    fanfare.forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now + i * 0.095);
      g.gain.setValueAtTime(0.25, now + i * 0.095);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.095 + 0.45);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now + i * 0.095);
      o.stop(now + i * 0.095 + 0.48);
    });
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
    if (!this.sfxEnabled || !this.ctx || this._riserTimer) return;
    let step = 0;
    const beat = () => {
      if (!this.ctx || !this.sfxEnabled) return;
      const now = this.ctx.currentTime;
      const freq = 260 * Math.pow(1.05, Math.min(step, 20));
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, now);
      o.frequency.exponentialRampToValueAtTime(freq * 1.16, now + 0.09);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.12);
      step++;
    };
    beat();
    this._riserTimer = setInterval(beat, 110);
  }

  stopAnticipationRiser() {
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
}
