/**
 * Gates of Olympus Super Scatter™ — Main Application Controller (EUR + EN/SK)
 *
 * Orchestrates:
 *  - OlympusEngine (6×5 Pay Anywhere, Tumbles, 2×–500× Orbs, Super Scatter 100×–50,000×)
 *  - OlympusRenderer (PixiJS v7 WebGL + GLSL + GSAP v3)
 *  - OlympusThreeVFX (Three.js 3D Coins, Lightning Bolts & Olympus Trophy)
 *  - OlympusAudioEngine (Dual-mode Orchestral BGM + 12 Booming Zeus Voice Lines + Harp/Thunder SFX)
 *  - Bilingual EN/SK I18n & Native <dialog> Modals (Modern Web Guidance compliant)
 */

import {
  GAME_CONFIG,
  SYMBOLS,
  REGULAR_SYMBOL_IDS,
  WIN_TIERS
} from './config.js';
import { I18n } from './i18n.js';
import { OlympusEngine } from './engine.js';
import { OlympusRenderer } from './renderer.js';
import { OlympusAudioEngine } from './audio.js';
import { OlympusThreeVFX } from './vfx3d.js';

const STORAGE_KEYS = {
  BALANCE: 'zumpus_olympus_balance_v1',
  HIDE_INTRO: 'zumpus_olympus_hide_intro_v1'
};

class OlympusApp {
  constructor() {
    this.i18n = new I18n();
    this.engine = new OlympusEngine();
    this.audio = new OlympusAudioEngine();
    this.vfx3d = null;
    this.renderer = null;

    this.balance = this._loadBalance();
    this.cplIdx = GAME_CONFIG.COINS_PER_LINE_OPTIONS.indexOf(GAME_CONFIG.DEFAULT_COINS_PER_LINE);
    this.cvIdx = GAME_CONFIG.COIN_VALUE_OPTIONS.indexOf(GAME_CONFIG.DEFAULT_COIN_VALUE);
    if (this.cplIdx < 0) this.cplIdx = 0;
    if (this.cvIdx < 0) this.cvIdx = 0;

    this.betLadder = this._buildBetLadder();
    this.isSpinning = false;
    this.isBonusSequenceActive = false;
    this.spinSpeed = this._loadSpinSpeed(); // 'normal' | 'quick' | 'turbo'
    this.holdTurboActive = false;
    this.autoplayActive = false;
    this._autoplayTimer = null;

    this._spaceHoldTimer = null;
    this._pointerHoldTimer = null;
    this._pointerHeldSpin = false;
    this._zeusCastTimer = null;
    this._zeusSpeechTimer = null;

    this.pendingBuyIsSuper = false;
    this.activeCheatKey = null;
    this.celebrationController = null;
    this.fsTriggerResolver = null;

    this.dom = this._collectDOM();
  }

  _collectDOM() {
    return {
      gameStage: document.getElementById('game-stage'),
      slotCanvas: document.getElementById('slot-canvas'),
      threeVfxCanvas: document.getElementById('three-vfx-canvas'),
      lightningFlash: document.getElementById('lightning-flash-overlay'),
      celebrationDimmer: document.getElementById('celebration-dimmer'),

      // Top bar
      lblProviderTag: document.getElementById('lbl-provider-tag'),
      lblGameTitle: document.getElementById('lbl-game-title'),
      lblChips: document.getElementById('lbl-chips'),
      btnAdd100: document.getElementById('btn-add-100'),
      btnAdd1000: document.getElementById('btn-add-1000'),
      btnAdd10000: document.getElementById('btn-add-10000'),
      btnOpenWallet: document.getElementById('btn-open-wallet'),
      btnLangToggle: document.getElementById('btn-lang-toggle'),
      btnToggleVoice: document.getElementById('btn-toggle-voice'),
      btnToggle3d: document.getElementById('btn-toggle-3d'),
      btnToggleCheat: document.getElementById('btn-toggle-cheat'),

      // Cheat drawer
      cheatDrawer: document.getElementById('cheat-drawer'),
      lblCheatHeader: document.getElementById('lbl-cheat-header'),
      lblCheatHint: document.getElementById('lbl-cheat-hint'),
      btnCloseCheat: document.getElementById('btn-close-cheat'),
      cheatBtns: Array.from(document.querySelectorAll('.cheat-btn[data-cheat]')),
      activeCheatStatus: document.getElementById('active-cheat-status'),

      // Left column
      leftBaseControls: document.getElementById('left-base-controls'),
      leftBonusControls: document.getElementById('left-bonus-controls'),
      btnBuyFs: document.getElementById('btn-buy-fs'),
      lblBuyFsTop: document.getElementById('lbl-buy-fs-top'),
      lblBuyFsTitle: document.getElementById('lbl-buy-fs-title'),
      buyFsPrice: document.getElementById('buy-fs-price'),
      btnBuySuperFs: document.getElementById('btn-buy-super-fs'),
      lblBuySuperTop: document.getElementById('lbl-buy-super-top'),
      lblBuySuperTitle: document.getElementById('lbl-buy-super-title'),
      buySuperPrice: document.getElementById('buy-super-price'),
      lblBuySuperSub: document.getElementById('lbl-buy-super-sub'),
      btnAnteToggle: document.getElementById('btn-ante-toggle'),
      lblAnteBet: document.getElementById('lbl-ante-bet'),
      anteBetAmount: document.getElementById('ante-bet-amount'),
      lblAnteDesc: document.getElementById('lbl-ante-desc'),
      anteSwitchLabel: document.getElementById('ante-switch-label'),

      bonusModeBadge: document.getElementById('bonus-mode-badge'),
      totalMultPlaque: document.getElementById('total-mult-plaque'),
      lblTotalMultTitle: document.getElementById('lbl-total-mult-title'),
      totalMultValue: document.getElementById('total-mult-value'),
      lblFsLeftTitle: document.getElementById('lbl-fs-left-title'),
      fsLeftValue: document.getElementById('fs-left-value'),

      lblTumbleHeader: document.getElementById('lbl-tumble-header'),
      tumbleHistoryList: document.getElementById('tumble-history-list'),

      // Center & Right Zeus
      topReelBanner: document.getElementById('top-reel-banner'),
      topBannerText: document.getElementById('top-banner-text'),
      zeusStage: document.getElementById('zeus-stage'),
      zeusSpeechPill: document.getElementById('zeus-speech-pill'),

      // Bottom Pragmatic HUD
      btnPaytable: document.getElementById('btn-paytable'),
      btnAudioToggle: document.getElementById('btn-audio-toggle'),
      btnMusicToggle: document.getElementById('btn-music-toggle'),
      lblHudCredit: document.getElementById('lbl-hud-credit'),
      hudCreditValue: document.getElementById('hud-credit-value'),
      betMetricBox: document.getElementById('bet-metric-box'),
      lblHudBet: document.getElementById('lbl-hud-bet'),
      hudBetValue: document.getElementById('hud-bet-value'),
      hudStatusLine: document.getElementById('hud-status-line'),
      hudWinBox: document.getElementById('hud-win-box'),
      lblHudWin: document.getElementById('lbl-hud-win'),
      hudWinAmount: document.getElementById('hud-win-amount'),
      hudBonusDisplay: document.getElementById('hud-bonus-display'),
      lblHudTotalWin: document.getElementById('lbl-hud-total-win'),
      hudBonusWinValue: document.getElementById('hud-bonus-win-value'),
      lblHudFsRem: document.getElementById('lbl-hud-fs-rem'),
      hudBonusSpinsValue: document.getElementById('hud-bonus-spins-value'),
      btnTurbo: document.getElementById('btn-turbo'),
      btnBetMinus: document.getElementById('btn-bet-minus'),
      lblMobileTurbo: document.getElementById('lbl-mobile-turbo'),
      btnSpin: document.getElementById('btn-spin'),
      btnBetPlus: document.getElementById('btn-bet-plus'),
      btnAutoplay: document.getElementById('btn-autoplay'),

      // Bet Popover
      betPopover: document.getElementById('bet-popover'),
      lblBetPopoverTitle: document.getElementById('lbl-bet-popover-title'),
      btnCloseBetPopover: document.getElementById('btn-close-bet-popover'),
      lblBetCoins: document.getElementById('lbl-bet-coins'),
      btnCplMinus: document.getElementById('btn-cpl-minus'),
      cplDisplay: document.getElementById('cpl-display'),
      btnCplPlus: document.getElementById('btn-cpl-plus'),
      lblCoinValue: document.getElementById('lbl-coin-value'),
      btnCvMinus: document.getElementById('btn-cv-minus'),
      cvDisplay: document.getElementById('cv-display'),
      btnCvPlus: document.getElementById('btn-cv-plus'),
      lblTotalBetPop: document.getElementById('lbl-total-bet-pop'),
      totalBetPopoverDisplay: document.getElementById('total-bet-popover-display'),
      btnMaxBet: document.getElementById('btn-max-bet'),

      // Dialogs & Modals
      introSplashDialog: document.getElementById('intro-splash-dialog'),
      introHeadline: document.getElementById('intro-headline'),
      lblIntroMeta: document.getElementById('lbl-intro-meta'),
      btnIntroPlay: document.getElementById('btn-intro-play'),
      lblIntroPlay: document.getElementById('lbl-intro-play'),
      chkDontShowIntro: document.getElementById('chk-dont-show-intro'),
      lblIntroDontShow: document.getElementById('lbl-intro-dont-show'),
      lblIntroFooter: document.getElementById('lbl-intro-footer'),

      buyBonusDialog: document.getElementById('buy-bonus-dialog'),
      buyDialogTitle: document.getElementById('buy-dialog-title'),
      buyDialogDesc: document.getElementById('buy-dialog-desc'),
      buyModalCost: document.getElementById('buy-modal-cost'),
      btnCancelBuy: document.getElementById('btn-cancel-buy'),
      lblBtnCancel: document.getElementById('lbl-btn-cancel'),
      btnConfirmBuy: document.getElementById('btn-confirm-buy'),
      lblBtnConfirm: document.getElementById('lbl-btn-confirm'),

      fsTriggerDialog: document.getElementById('fs-trigger-dialog'),
      fsTriggerBadge: document.getElementById('fs-trigger-badge'),
      fsTriggerInstantWrap: document.getElementById('fs-trigger-instant-wrap'),
      lblFsInstant: document.getElementById('lbl-fs-instant'),
      fsInstantAmount: document.getElementById('fs-instant-amount'),
      fsInstantMult: document.getElementById('fs-instant-mult'),
      lblFsWon: document.getElementById('lbl-fs-won'),
      fsTriggerCount: document.getElementById('fs-trigger-count'),
      fsTriggerModeWord: document.getElementById('fs-trigger-mode-word'),
      fsTriggerSub: document.getElementById('fs-trigger-sub'),
      btnStartFreespins: document.getElementById('btn-start-freespins'),

      celebrationModal: document.getElementById('celebration-modal'),
      celebrationTierBadge: document.getElementById('celebration-tier-badge'),
      celebrationAmount: document.getElementById('celebration-amount'),
      celebrationSubtext: document.getElementById('celebration-subtext'),
      btnDismissCelebration: document.getElementById('btn-dismiss-celebration'),
      lblPressKey: document.getElementById('lbl-press-key'),

      walletDialog: document.getElementById('wallet-dialog'),
      lblWalletTitle: document.getElementById('lbl-wallet-title'),
      btnCloseWallet: document.getElementById('btn-close-wallet'),
      lblWalletDesc: document.getElementById('lbl-wallet-desc'),
      lblWalletCurrent: document.getElementById('lbl-wallet-current'),
      walletCurrentBalance: document.getElementById('wallet-current-balance'),
      walletPresetBtns: Array.from(document.querySelectorAll('.wallet-preset-btn[data-add]')),
      btnResetBalance: document.getElementById('btn-reset-balance'),
      customBalanceForm: document.getElementById('custom-balance-form'),
      lblWalletCustom: document.getElementById('lbl-wallet-custom'),
      customBalanceInput: document.getElementById('custom-balance-input'),
      btnWalletSet: document.getElementById('btn-wallet-set'),

      paytableDialog: document.getElementById('paytable-dialog'),
      lblPaytableTitle: document.getElementById('lbl-paytable-title'),
      btnClosePaytable: document.getElementById('btn-close-paytable'),
      lblPaytableNote: document.getElementById('lbl-paytable-note'),
      paytableCurrentBet: document.getElementById('paytable-current-bet'),
      paytableSymbolsGrid: document.getElementById('paytable-symbols-grid'),
      lblPaytableRulesHeading: document.getElementById('lbl-paytable-rules-heading'),
      paytableRulesList: document.getElementById('paytable-rules-list')
    };
  }

  _buildBetLadder() {
    const map = new Map();
    for (let ci = 0; ci < GAME_CONFIG.COINS_PER_LINE_OPTIONS.length; ci++) {
      for (let vi = 0; vi < GAME_CONFIG.COIN_VALUE_OPTIONS.length; vi++) {
        const cpl = GAME_CONFIG.COINS_PER_LINE_OPTIONS[ci];
        const cv = GAME_CONFIG.COIN_VALUE_OPTIONS[vi];
        const bet = Number((cpl * cv * GAME_CONFIG.BET_MULTIPLIER).toFixed(2));
        const key = bet.toFixed(2);
        if (!map.has(key)) map.set(key, { bet, cplIdx: ci, cvIdx: vi });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.bet - b.bet);
  }

  _loadBalance() {
    try {
      const saved = parseFloat(localStorage.getItem(STORAGE_KEYS.BALANCE));
      if (Number.isFinite(saved) && saved >= 0) return Number(saved.toFixed(2));
    } catch (_) {}
    return GAME_CONFIG.DEFAULT_BALANCE;
  }

  _saveBalance() {
    try {
      localStorage.setItem(STORAGE_KEYS.BALANCE, this.balance.toFixed(2));
    } catch (_) {}
  }

  getCoinsPerLine() {
    return GAME_CONFIG.COINS_PER_LINE_OPTIONS[this.cplIdx];
  }

  getCoinValue() {
    return GAME_CONFIG.COIN_VALUE_OPTIONS[this.cvIdx];
  }

  /** Base 20× bet (used for all paytable calculations & Bonus Buy multipliers) */
  getBaseBet() {
    return Number((this.getCoinsPerLine() * this.getCoinValue() * GAME_CONFIG.BET_MULTIPLIER).toFixed(2));
  }

  /** Effective spin cost (+50% when Ante Bet is ON) */
  getEffectiveStake() {
    const base = this.getBaseBet();
    return this.engine.anteBetEnabled
      ? Number((base * GAME_CONFIG.ANTE_MULTIPLIER_FACTOR).toFixed(2))
      : base;
  }

  /**
   * Progressive enhancement for <dialog closedby="any"> on browsers without native support
   */
  _installDialogClosedByFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', e => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', e => {
        if (pressedOutside && isOutside(e, dialog) && dialog.open) {
          dialog.close();
        }
      });
    }
  }

  async init() {
    document.documentElement.lang = this.i18n.lang;
    this._installDialogClosedByFallback();

    // 1. Three.js 3D VFX
    try {
      if (this.dom.threeVfxCanvas) {
        this.vfx3d = new OlympusThreeVFX(this.dom.threeVfxCanvas);
      }
    } catch (err) {
      console.warn('Three.js VFX inactive:', err);
      this.vfx3d = null;
    }

    // 2. Hook Zeus speech pill & lightning pose when Zeus speaks!
    this.audio.onZeusSpeak = (text, key) => {
      this._showZeusSpeech(text);
      if (key !== 'welcome') {
        this.triggerZeusCast(1100);
      }
    };

    // 3. PixiJS WebGL Renderer
    this.renderer = new OlympusRenderer(this.dom.slotCanvas, this.audio, this.vfx3d, this.i18n);
    await this.renderer.loadAssets();

    // Clean initial 6×5 display grid (no immediate 4-scatter trigger on load)
    let initGrid = this.engine.generateInitialGrid({ applyForced: false });
    for (let guard = 0; guard < 12; guard++) {
      const sc = this.engine._findScatters(initGrid).totalCount;
      if (sc < 4) break;
      initGrid = this.engine.generateInitialGrid({ applyForced: false });
    }
    this.renderer.setGrid(initGrid);
    this.renderer.startLoop();

    // 4. Bind UI events & render translations
    this._bindEvents();
    this.applyTranslations();
    this.updateHUD();
    this.renderPaytable();
    this._clearTumbleHistory();

    // 5. Show Intro Splash (unless dismissed previously)
    let hideIntro = false;
    try {
      hideIntro = localStorage.getItem(STORAGE_KEYS.HIDE_INTRO) === '1';
    } catch (_) {}

    if (!hideIntro && this.dom.introSplashDialog) {
      this.dom.introSplashDialog.showModal();
    } else {
      const unlockOnce = () => {
        this._ensureAudioStarted();
        window.removeEventListener('pointerdown', unlockOnce);
        window.removeEventListener('keydown', unlockOnce);
      };
      window.addEventListener('pointerdown', unlockOnce, { once: true });
      window.addEventListener('keydown', unlockOnce, { once: true });
    }
  }

  _ensureAudioStarted() {
    this.audio.init();
    if (!this.audio.isPlayingBGM && this.audio.musicEnabled) {
      this.audio.startBGM(this.engine.inFreeSpins ? 'bonus' : 'base');
    }
  }

  triggerZeusCast(durationMs = 1150, flashScreen = true) {
    if (this.dom.zeusStage) {
      this.dom.zeusStage.classList.add('zeus-casting');
      if (this._zeusCastTimer) clearTimeout(this._zeusCastTimer);
      this._zeusCastTimer = setTimeout(() => {
        this.dom.zeusStage?.classList.remove('zeus-casting');
      }, durationMs);
    }
    if (flashScreen && this.dom.lightningFlash) {
      this.dom.lightningFlash.classList.add('flash');
      setTimeout(() => this.dom.lightningFlash?.classList.remove('flash'), 120);
    }
  }

  _showZeusSpeech(text) {
    if (!this.dom.zeusSpeechPill) return;
    this.dom.zeusSpeechPill.textContent = `“${text}”`;
    this.dom.zeusSpeechPill.classList.remove('hidden');
    if (this._zeusSpeechTimer) clearTimeout(this._zeusSpeechTimer);
    this._zeusSpeechTimer = setTimeout(() => {
      this.dom.zeusSpeechPill?.classList.add('hidden');
    }, 2400);
  }

  // ===========================================================================
  // Bilingual EN / SK Live UI Synchronization
  // ===========================================================================

  applyTranslations() {
    const t = (k, ...a) => this.i18n.t(k, ...a);
    document.title = t('pageTitle');

    this.dom.lblProviderTag.textContent = t('providerTag');
    this.dom.lblGameTitle.textContent = t('gameTitle');
    this.dom.lblChips.textContent = t('chipsLabel');
    this.dom.btnOpenWallet.textContent = t('walletBtn');
    this.dom.btnLangToggle.textContent = this.i18n.lang === 'en' ? '🇬🇧 EN → SK' : '🇸🇰 SK → EN';
    this.dom.btnLangToggle.title = t('langToggleTitle');
    this.dom.btnToggleVoice.textContent = this.audio.voiceEnabled ? t('voiceOn') : t('voiceOff');
    this.dom.btnToggle3d.textContent = !this.vfx3d ? t('fx3dNa') : this.vfx3d.enabled ? t('fx3dOn') : t('fx3dOff');
    this.dom.btnToggleCheat.textContent = t('cheatBtn');

    // Cheat drawer
    this.dom.lblCheatHeader.textContent = t('cheatHeader');
    this.dom.lblCheatHint.textContent = t('cheatHint');
    this.dom.cheatBtns.forEach(btn => {
      btn.textContent = this.i18n.cheatLabel(btn.dataset.cheat);
    });
    this._updateCheatStatusText();

    // Left controls
    this.dom.lblBuyFsTop.textContent = t('buyFreeSpinsTop');
    this.dom.lblBuyFsTitle.textContent = t('buyFreeSpinsTitle');
    this.dom.lblBuySuperTop.textContent = t('buySuperTop');
    this.dom.lblBuySuperTitle.textContent = t('buySuperTitle');
    this.dom.lblBuySuperSub.textContent = t('buySuperSub');
    this.dom.lblAnteBet.textContent = t('anteBetLabel');
    this.dom.lblAnteDesc.textContent = t('anteDesc');
    this.dom.anteSwitchLabel.textContent = this.engine.anteBetEnabled ? t('anteOn') : t('anteOff');

    this.dom.lblTotalMultTitle.textContent = t('totalMultiplierTitle');
    this.dom.lblFsLeftTitle.textContent = t('freeSpinsLeftTitle');
    this.dom.lblTumbleHeader.textContent = t('tumbleHistoryHeader');
    const emptyTumble = this.dom.tumbleHistoryList?.querySelector('.tumble-history-empty');
    if (emptyTumble) emptyTumble.textContent = t('tumbleHistoryEmpty');

    // Top banner (when idle)
    if (!this.isSpinning && !this.isBonusSequenceActive) {
      this.dom.topBannerText.textContent = t('topBannerDefault');
      this.dom.topReelBanner.classList.remove('banner-win');
    }

    // Bottom HUD
    this.dom.lblHudCredit.textContent = t('creditLabel');
    this.dom.lblHudBet.textContent = t('betLabel');
    this.dom.lblHudWin.textContent = t('winLabel');
    this.dom.lblHudTotalWin.textContent = t('totalWinLabel');
    this.dom.lblHudFsRem.textContent = t('freeSpinsHudLabel');
    this._syncSpeedButton();
    this.dom.btnAutoplay.textContent = this.autoplayActive ? t('autoplayStopBtn') : t('autoplayBtn');
    this.dom.lblMobileTurbo.textContent = t('mobileHoldTurbo');

    if (!this.isSpinning) {
      this.dom.hudStatusLine.textContent = t('statusHoldSpace');
    }

    // Bet Popover
    this.dom.lblBetCoins.textContent = t('betCoinsLabel');
    this.dom.lblCoinValue.textContent = t('coinValueLabel');
    this.dom.lblTotalBetPop.textContent = t('totalBetLabel');

    // Intro Splash
    this.dom.introHeadline.textContent = t('introHeadline');
    this.dom.lblIntroMeta.textContent = t('introMeta');
    this.dom.lblIntroPlay.textContent = t('introPlayBtn');
    this.dom.lblIntroDontShow.textContent = t('introDontShow');
    this.dom.lblIntroFooter.textContent = t('introFooter');

    // Modals
    this.dom.lblBtnCancel.textContent = t('btnCancel');
    this.dom.lblBtnConfirm.textContent = t('btnConfirm');
    this.dom.btnDismissCelebration.textContent = t('collectBtn');
    this.dom.lblPressKey.textContent = t('pressKeyHint');

    // Wallet
    this.dom.lblWalletTitle.textContent = t('walletTitle');
    this.dom.lblWalletDesc.textContent = t('walletDesc');
    this.dom.lblWalletCurrent.textContent = t('walletCurrentLabel');
    this.dom.btnResetBalance.textContent = t('walletResetBtn');
    this.dom.lblWalletCustom.textContent = t('walletCustomLabel');
    this.dom.btnWalletSet.textContent = t('walletSetBtn');

    // Paytable
    this.dom.lblPaytableTitle.textContent = t('paytableTitle');
    this.dom.lblPaytableNote.textContent = t('paytableNote');
    this.dom.lblPaytableRulesHeading.textContent = t('paytableRulesHeading');

    this.updateHUD();
    this.renderPaytable();
  }

  _updateCheatStatusText() {
    if (!this.activeCheatKey) {
      this.dom.activeCheatStatus.textContent = this.i18n.t('cheatActiveNone');
    } else {
      this.dom.activeCheatStatus.textContent = this.i18n.t('cheatActiveQueued', this.i18n.cheatLabel(this.activeCheatKey));
    }
  }

  // ===========================================================================
  // Event Binding
  // ===========================================================================

  _bindEvents() {
    // Intro play button
    this.dom.btnIntroPlay?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      this.audio.playZeusVoice('welcome', { force: true });
      if (this.dom.chkDontShowIntro?.checked) {
        try { localStorage.setItem(STORAGE_KEYS.HIDE_INTRO, '1'); } catch (_) {}
      }
      this.dom.introSplashDialog?.close();
    });

    // Quick EUR top-ups
    this.dom.btnAdd100?.addEventListener('click', () => this.adjustBalance(100));
    this.dom.btnAdd1000?.addEventListener('click', () => this.adjustBalance(1000));
    this.dom.btnAdd10000?.addEventListener('click', () => this.adjustBalance(10000));

    // Wallet dialog
    this.dom.btnOpenWallet?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      this.dom.walletCurrentBalance.textContent = this.i18n.formatEuro(this.balance);
      this.dom.customBalanceInput.value = Math.round(this.balance);
      this.dom.walletDialog.showModal();
    });
    this.dom.btnCloseWallet?.addEventListener('click', () => {
      this.audio.playButtonClick();
      this.dom.walletDialog.close();
    });
    this.dom.walletPresetBtns.forEach(btn => {
      btn.addEventListener('click', () => this.adjustBalance(Number(btn.dataset.add || 0)));
    });
    this.dom.btnResetBalance?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      this.balance = GAME_CONFIG.DEFAULT_BALANCE;
      this._saveBalance();
      this.updateHUD();
      this.setStatusText(this.i18n.t('statusBalanceReset', this.i18n.formatEuro(this.balance)));
    });
    this.dom.customBalanceForm?.addEventListener('submit', e => {
      e.preventDefault();
      this._ensureAudioStarted();
      const val = parseFloat(this.dom.customBalanceInput.value);
      if (Number.isFinite(val) && val >= 1 && val <= 10000000) {
        this.audio.playButtonClick();
        this.balance = Number(val.toFixed(2));
        this._saveBalance();
        this.updateHUD();
        this.setStatusText(this.i18n.t('statusBalanceSet', this.i18n.formatEuro(this.balance)));
        this.dom.walletDialog.close();
      }
    });

    // Bilingual EN / SK Toggle
    this.dom.btnLangToggle?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      this.i18n.toggle();
      this.applyTranslations();
    });

    // Zeus Voice Toggle
    this.dom.btnToggleVoice?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      const next = !this.audio.voiceEnabled;
      this.audio.toggleVoice(next);
      this.dom.btnToggleVoice.textContent = next ? this.i18n.t('voiceOn') : this.i18n.t('voiceOff');
      this.setStatusText(next ? this.i18n.t('statusVoiceOn') : this.i18n.t('statusVoiceOff'));
    });

    // 3D FX Toggle
    this.dom.btnToggle3d?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      if (!this.vfx3d) return;
      this.vfx3d.enabled = !this.vfx3d.enabled;
      this.dom.btnToggle3d.textContent = this.vfx3d.enabled ? this.i18n.t('fx3dOn') : this.i18n.t('fx3dOff');
      if (this.dom.threeVfxCanvas) {
        this.dom.threeVfxCanvas.style.opacity = this.vfx3d.enabled ? '1' : '0';
      }
    });

    // Audio & Music Toggles (Bottom HUD)
    this.dom.btnAudioToggle?.addEventListener('click', () => {
      this._ensureAudioStarted();
      const nextMuted = !this.audio.isMuted;
      this.audio.setMute(nextMuted);
      this.dom.btnAudioToggle.textContent = nextMuted ? '🔇' : '🔊';
      this.setStatusText(nextMuted ? this.i18n.t('statusAudioMuted') : this.i18n.t('statusAudioOn'));
      if (!nextMuted) this.audio.playButtonClick();
    });

    this.dom.btnMusicToggle?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      const next = !this.audio.musicEnabled;
      this.audio.toggleMusic(next);
      this.dom.btnMusicToggle.style.opacity = next ? '1' : '0.45';
      this.setStatusText(next ? this.i18n.t('statusMusicOn') : this.i18n.t('statusMusicOff'));
    });

    // Paytable Dialog
    this.dom.btnPaytable?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      this.renderPaytable();
      this.dom.paytableDialog.showModal();
    });
    this.dom.btnClosePaytable?.addEventListener('click', () => {
      this.audio.playButtonClick();
      this.dom.paytableDialog.close();
    });

    // Test / Force Feature Drawer
    this.dom.btnToggleCheat?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      this.dom.cheatDrawer.classList.toggle('hidden');
      this.dom.btnToggleCheat.classList.toggle('active', !this.dom.cheatDrawer.classList.contains('hidden'));
    });
    this.dom.btnCloseCheat?.addEventListener('click', () => {
      this.audio.playButtonClick();
      this.dom.cheatDrawer.classList.add('hidden');
      this.dom.btnToggleCheat.classList.remove('active');
    });
    this.dom.cheatBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this._ensureAudioStarted();
        this.audio.playButtonClick();
        const key = btn.dataset.cheat;
        this.setActiveCheat(this.activeCheatKey === key ? null : key);
      });
    });

    // Ante Bet Toggle (+50% stake — Double Chance to Win Feature)
    this.dom.btnAnteToggle?.addEventListener('click', () => {
      if (this.isSpinning || this.isBonusSequenceActive || this.engine.inFreeSpins) return;
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      const next = !this.engine.anteBetEnabled;
      this.engine.setAnteBet(next);
      this.updateHUD();
      this.setStatusText(next ? this.i18n.t('statusAnteOn') : this.i18n.t('statusAnteOff'));
    });

    // Buy Free Spins (100×) & Buy Super Free Spins (500×)
    this.dom.btnBuyFs?.addEventListener('click', () => this._openBuyDialog(false));
    this.dom.btnBuySuperFs?.addEventListener('click', () => this._openBuyDialog(true));
    this.dom.btnCancelBuy?.addEventListener('click', () => {
      this.audio.playButtonClick();
      this.dom.buyBonusDialog.close();
    });
    this.dom.btnConfirmBuy?.addEventListener('click', () => this.confirmBuyBonus());

    // Free Spins Carved-Stone "CONGRATULATIONS!" Plaque — click anywhere to continue
    const dismissFsTrigger = () => {
      if (!this.dom.fsTriggerDialog.open) return;
      this.audio.playButtonClick();
      this.dom.fsTriggerDialog.close();
      if (this.fsTriggerResolver) {
        const res = this.fsTriggerResolver;
        this.fsTriggerResolver = null;
        res();
      }
    };
    this.dom.btnStartFreespins?.addEventListener('click', e => {
      e.stopPropagation();
      dismissFsTrigger();
    });
    this.dom.fsTriggerDialog?.addEventListener('click', dismissFsTrigger);

    // Bet Controls & Popover
    this.dom.btnBetMinus?.addEventListener('click', () => this.stepBet(-1));
    this.dom.btnBetPlus?.addEventListener('click', () => this.stepBet(1));
    this.dom.betMetricBox?.addEventListener('click', () => {
      if (this.isSpinning || this.engine.inFreeSpins) return;
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      this.dom.betPopover.classList.toggle('hidden');
    });
    this.dom.btnCloseBetPopover?.addEventListener('click', () => {
      this.audio.playButtonClick();
      this.dom.betPopover.classList.add('hidden');
    });
    this.dom.btnCplMinus?.addEventListener('click', () => this.adjustCoinsPerLine(-1));
    this.dom.btnCplPlus?.addEventListener('click', () => this.adjustCoinsPerLine(1));
    this.dom.btnCvMinus?.addEventListener('click', () => this.adjustCoinValue(-1));
    this.dom.btnCvPlus?.addEventListener('click', () => this.adjustCoinValue(1));
    this.dom.btnMaxBet?.addEventListener('click', () => {
      if (this.isSpinning || this.engine.inFreeSpins) return;
      this._ensureAudioStarted();
      this.audio.playBetClick(1);
      this.cplIdx = GAME_CONFIG.COINS_PER_LINE_OPTIONS.length - 1;
      this.cvIdx = GAME_CONFIG.COIN_VALUE_OPTIONS.length - 1;
      this.updateHUD();
      this.renderPaytable();
    });

    // 3-Level Spin Speed Selector (Normal -> Quick -> Turbo) & Autoplay
    this.dom.btnTurbo?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      const order = ['normal', 'quick', 'turbo'];
      const nextIdx = (order.indexOf(this.spinSpeed) + 1) % order.length;
      this.spinSpeed = order[nextIdx];
      this._saveSpinSpeed();
      this._syncSpeedButton();
      const statusKey = this.spinSpeed === 'turbo'
        ? 'statusSpeedTurbo'
        : this.spinSpeed === 'quick'
          ? 'statusSpeedQuick'
          : 'statusSpeedNormal';
      this.setStatusText(this.i18n.t(statusKey));
    });

    this.dom.btnAutoplay?.addEventListener('click', () => {
      this._ensureAudioStarted();
      this.audio.playButtonClick();
      this.autoplayActive = !this.autoplayActive;
      this.dom.btnAutoplay.classList.toggle('active', this.autoplayActive);
      this.dom.btnAutoplay.textContent = this.autoplayActive ? this.i18n.t('autoplayStopBtn') : this.i18n.t('autoplayBtn');
      this.setStatusText(this.autoplayActive ? this.i18n.t('statusAutoplayOn') : this.i18n.t('statusAutoplayOff'));
      if (this.autoplayActive && !this.isSpinning && !this.isBonusSequenceActive) {
        this.spin();
      } else if (!this.autoplayActive && this._autoplayTimer) {
        clearTimeout(this._autoplayTimer);
        this._autoplayTimer = null;
      }
    });

    // Spin button (click + press-and-hold turbo)
    this.dom.btnSpin?.addEventListener('pointerdown', () => {
      this._ensureAudioStarted();
      this._pointerHeldSpin = false;
      this._pointerHoldTimer = setTimeout(() => {
        this._pointerHeldSpin = true;
        this.holdTurboActive = true;
        if (!this.isSpinning && !this.isBonusSequenceActive) this.spin();
      }, 360);
    });
    const endPointerHold = () => {
      if (this._pointerHoldTimer) {
        clearTimeout(this._pointerHoldTimer);
        this._pointerHoldTimer = null;
      }
      this.holdTurboActive = false;
    };
    window.addEventListener('pointerup', endPointerHold);
    window.addEventListener('pointercancel', endPointerHold);

    this.dom.btnSpin?.addEventListener('click', () => {
      this._ensureAudioStarted();
      if (this._pointerHeldSpin) {
        this._pointerHeldSpin = false;
        return;
      }
      if (this.celebrationController) {
        this.celebrationController.fastForwardOrDismiss();
        return;
      }
      if (!this.isSpinning && !this.isBonusSequenceActive) {
        this.spin();
      }
    });

    // Celebration click to fast-forward / collect
    this.dom.celebrationModal?.addEventListener('click', () => {
      if (this.celebrationController) this.celebrationController.fastForwardOrDismiss();
    });

    // Keyboard: Space / Enter (Hold Space for Turbo Spin!)
    window.addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (this.dom.walletDialog.open || this.dom.paytableDialog.open || this.dom.buyBonusDialog.open) return;

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this._ensureAudioStarted();

        if (this.dom.introSplashDialog.open) {
          this.dom.btnIntroPlay.click();
          return;
        }
        if (this.dom.fsTriggerDialog.open) {
          this.dom.btnStartFreespins.click();
          return;
        }
        if (this.celebrationController) {
          this.celebrationController.fastForwardOrDismiss();
          return;
        }

        if (e.code === 'Space' && !e.repeat) {
          this._spaceHoldTimer = setTimeout(() => {
            this.holdTurboActive = true;
          }, 260);
        }

        if (!this.isSpinning && !this.isBonusSequenceActive) {
          this.spin();
        }
      }
    });

    window.addEventListener('keyup', e => {
      if (e.code === 'Space') {
        if (this._spaceHoldTimer) {
          clearTimeout(this._spaceHoldTimer);
          this._spaceHoldTimer = null;
        }
        this.holdTurboActive = false;
      }
    });
  }

  // ===========================================================================
  // Wallet, Bet Ladder & Cheat Helpers
  // ===========================================================================

  adjustBalance(delta) {
    this._ensureAudioStarted();
    this.audio.playButtonClick();
    this.balance = Number(Math.max(0, this.balance + delta).toFixed(2));
    this._saveBalance();
    this.updateHUD();
    this.setStatusText(this.i18n.t('statusBalanceAdded', this.i18n.formatEuroCompact(delta), this.i18n.formatEuro(this.balance)));
  }

  stepBet(dir) {
    if (this.isSpinning || this.isBonusSequenceActive || this.engine.inFreeSpins) return;
    this._ensureAudioStarted();
    this.audio.playBetClick(dir);
    const cur = this.getBaseBet();
    let idx = this.betLadder.findIndex(item => Math.abs(item.bet - cur) < 0.005);
    if (idx < 0) idx = 0;
    const nextIdx = Math.max(0, Math.min(this.betLadder.length - 1, idx + dir));
    this.cplIdx = this.betLadder[nextIdx].cplIdx;
    this.cvIdx = this.betLadder[nextIdx].cvIdx;
    this.updateHUD();
    this.renderPaytable();
  }

  adjustCoinsPerLine(dir) {
    if (this.isSpinning || this.engine.inFreeSpins) return;
    this._ensureAudioStarted();
    this.audio.playBetClick(dir);
    this.cplIdx = Math.max(0, Math.min(GAME_CONFIG.COINS_PER_LINE_OPTIONS.length - 1, this.cplIdx + dir));
    this.updateHUD();
    this.renderPaytable();
  }

  adjustCoinValue(dir) {
    if (this.isSpinning || this.engine.inFreeSpins) return;
    this._ensureAudioStarted();
    this.audio.playBetClick(dir);
    this.cvIdx = Math.max(0, Math.min(GAME_CONFIG.COIN_VALUE_OPTIONS.length - 1, this.cvIdx + dir));
    this.updateHUD();
    this.renderPaytable();
  }

  setActiveCheat(key) {
    this.activeCheatKey = key;
    this.engine.setForcedOutcome(key);
    this.dom.cheatBtns.forEach(btn => btn.classList.toggle('selected', btn.dataset.cheat === key));
    this._updateCheatStatusText();
  }

  setStatusText(msg) {
    if (this.dom.hudStatusLine) this.dom.hudStatusLine.textContent = msg;
  }

  _clearTumbleHistory() {
    this.dom.tumbleHistoryList.innerHTML = `<div class="tumble-history-empty">${this.i18n.t('tumbleHistoryEmpty')}</div>`;
  }

  _appendTumbleHistory(cluster) {
    const empty = this.dom.tumbleHistoryList.querySelector('.tumble-history-empty');
    if (empty) empty.remove();

    const sym = SYMBOLS[cluster.symbolId];
    const row = document.createElement('div');
    row.className = 'tumble-row';
    row.innerHTML = `
      <span class="tumble-row-left">
        <img src="${sym?.image || ''}" alt="" />
        <span class="tumble-row-count">${cluster.count}×</span>
      </span>
      <span class="tumble-row-pay">${this.i18n.formatEuro(cluster.payout)}</span>
    `;
    this.dom.tumbleHistoryList.prepend(row);
  }

  updateHUD() {
    const baseBet = this.getBaseBet();
    const stake = this.getEffectiveStake();
    const anteStake = Number((baseBet * GAME_CONFIG.ANTE_MULTIPLIER_FACTOR).toFixed(2));
    const buyFsCost = baseBet * GAME_CONFIG.BUY_FREE_SPINS_MULT;
    const buySuperCost = baseBet * GAME_CONFIG.BUY_SUPER_FREE_SPINS_MULT;

    this.dom.hudCreditValue.textContent = this.i18n.formatEuro(this.balance);
    this.dom.hudBetValue.textContent = this.i18n.formatEuro(stake);
    this.dom.walletCurrentBalance.textContent = this.i18n.formatEuro(this.balance);

    // Left controls pricing & Ante state
    this.dom.buyFsPrice.textContent = this.i18n.formatEuro(buyFsCost);
    this.dom.buySuperPrice.textContent = this.i18n.formatEuro(buySuperCost);
    this.dom.anteBetAmount.textContent = this.i18n.formatEuro(anteStake);

    const anteOn = this.engine.anteBetEnabled;
    this.dom.btnAnteToggle.classList.toggle('ante-active', anteOn);
    this.dom.btnAnteToggle.setAttribute('aria-pressed', String(anteOn));
    this.dom.anteSwitchLabel.textContent = anteOn ? this.i18n.t('anteOn') : this.i18n.t('anteOff');

    // Authentic Pragmatic Play rule: Buy Free Spins & Buy Super Free Spins are disabled while Ante Bet is ON!
    const locked = this.isSpinning || this.isBonusSequenceActive || this.engine.inFreeSpins;
    this.dom.btnBuyFs.disabled = locked || anteOn;
    this.dom.btnBuySuperFs.disabled = locked || anteOn;
    this.dom.btnAnteToggle.disabled = locked;
    this.dom.btnBetMinus.disabled = locked;
    this.dom.btnBetPlus.disabled = locked;

    // Popover values
    this.dom.lblBetPopoverTitle.textContent = anteOn
      ? this.i18n.t('betPopoverAnteTitle')
      : this.i18n.t('betPopoverTitle');
    this.dom.cplDisplay.textContent = String(this.getCoinsPerLine());
    this.dom.cvDisplay.textContent = this.i18n.formatEuro(this.getCoinValue());
    this.dom.totalBetPopoverDisplay.textContent = this.i18n.formatEuro(stake);
    const maxBase = GAME_CONFIG.COINS_PER_LINE_OPTIONS.at(-1) * GAME_CONFIG.COIN_VALUE_OPTIONS.at(-1) * GAME_CONFIG.BET_MULTIPLIER;
    const maxDisp = anteOn ? maxBase * GAME_CONFIG.ANTE_MULTIPLIER_FACTOR : maxBase;
    this.dom.btnMaxBet.textContent = `${this.i18n.t('maxBetBtn')} (${this.i18n.formatEuro(maxDisp)})`;

    // Bonus state displays
    if (this.engine.inFreeSpins) {
      this.dom.totalMultValue.textContent = this.engine.totalBonusMultiplier > 0
        ? `${this.engine.totalBonusMultiplier}×`
        : '⚡';
      this.dom.fsLeftValue.textContent = String(this.engine.freeSpinsRemaining);
      this.dom.hudBonusWinValue.textContent = this.i18n.formatEuro(this.engine.freeSpinsTotalWin);
      this.dom.hudBonusSpinsValue.textContent = String(this.engine.freeSpinsRemaining);
    }
  }

  renderPaytable() {
    const baseBet = this.getBaseBet();
    this.dom.paytableCurrentBet.textContent = this.i18n.formatEuro(baseBet);
    this.dom.paytableSymbolsGrid.innerHTML = '';

    // 1. Special cards: Super Scatter, Regular Zeus Scatter, Winged Multiplier Orb
    const specials = [
      { id: 'SUPER_SCATTER', img: SYMBOLS.SUPER_SCATTER.image, desc: this.i18n.t('superScatterDesc') },
      { id: 'SCATTER', img: SYMBOLS.SCATTER.image, desc: this.i18n.t('scatterDesc') },
      { id: 'MULTIPLIER', img: SYMBOLS.MULTIPLIER.image, desc: this.i18n.t('multiplierDesc') }
    ];
    for (const sp of specials) {
      const card = document.createElement('div');
      card.className = 'paytable-card special-card';
      card.innerHTML = `
        <img src="${sp.img}" alt="${this.i18n.symbolName(sp.id)}" />
        <div>
          <div class="paytable-sym-name">${this.i18n.symbolName(sp.id)}</div>
          <p class="paytable-special-desc">${sp.desc}</p>
        </div>
      `;
      this.dom.paytableSymbolsGrid.appendChild(card);
    }

    // 2. All 9 Regular Pay-Anywhere Symbols
    for (const id of REGULAR_SYMBOL_IDS) {
      const sym = SYMBOLS[id];
      const card = document.createElement('div');
      card.className = 'paytable-card';
      card.innerHTML = `
        <img src="${sym.image}" alt="${this.i18n.symbolName(id)}" />
        <div class="paytable-sym-name">${this.i18n.symbolName(id)}</div>
        <div class="paytable-tiers">
          <div class="paytable-tier-row"><span>12–30</span><strong>${this.i18n.formatEuro(sym.payouts.t12 * baseBet)}</strong></div>
          <div class="paytable-tier-row"><span>10–11</span><strong>${this.i18n.formatEuro(sym.payouts.t10 * baseBet)}</strong></div>
          <div class="paytable-tier-row"><span>8–9</span><strong>${this.i18n.formatEuro(sym.payouts.t8 * baseBet)}</strong></div>
        </div>
      `;
      this.dom.paytableSymbolsGrid.appendChild(card);
    }

    // 3. Localized Rules
    const rules = this.i18n.t('paytableRules');
    this.dom.paytableRulesList.innerHTML = Array.isArray(rules)
      ? rules.map(line => `<li>${line}</li>`).join('')
      : '';
  }

  // ===========================================================================
  // Buy Free Spins (100×) & Buy Super Free Spins (500×)
  // ===========================================================================

  _openBuyDialog(isSuper) {
    if (this.isSpinning || this.isBonusSequenceActive || this.engine.inFreeSpins || this.engine.anteBetEnabled) return;
    this._ensureAudioStarted();
    this.audio.playButtonClick();
    this.pendingBuyIsSuper = Boolean(isSuper);

    const baseBet = this.getBaseBet();
    const cost = baseBet * (isSuper ? GAME_CONFIG.BUY_SUPER_FREE_SPINS_MULT : GAME_CONFIG.BUY_FREE_SPINS_MULT);
    this.dom.buyDialogTitle.textContent = isSuper ? this.i18n.t('buySuperModalTitle') : this.i18n.t('buyFsModalTitle');
    this.dom.buyDialogDesc.textContent = isSuper ? this.i18n.t('buySuperModalDesc') : this.i18n.t('buyFsModalDesc');
    this.dom.buyModalCost.textContent = this.i18n.formatEuro(cost);
    this.dom.buyBonusDialog.showModal();
  }

  async confirmBuyBonus() {
    this.dom.buyBonusDialog.close();
    if (this.isSpinning || this.isBonusSequenceActive || this.engine.inFreeSpins) return;

    const baseBet = this.getBaseBet();
    const mult = this.pendingBuyIsSuper ? GAME_CONFIG.BUY_SUPER_FREE_SPINS_MULT : GAME_CONFIG.BUY_FREE_SPINS_MULT;
    const cost = Number((baseBet * mult).toFixed(2));

    if (this.balance < cost) {
      this.setStatusText(this.i18n.t('statusInsufficient'));
      return;
    }

    this.autoplayActive = false;
    this.dom.btnAutoplay.classList.remove('active');
    this.dom.btnAutoplay.textContent = this.i18n.t('autoplayBtn');

    this.balance = Number((this.balance - cost).toFixed(2));
    this._saveBalance();
    this.updateHUD();

    this.engine.prepareBonusBuy(this.pendingBuyIsSuper);
    await this.spin({ skipStakeDeduction: true });
  }

  // ===========================================================================
  // Core Spin, Tumble & Bonus Orchestration
  // ===========================================================================

  _loadSpinSpeed() {
    try {
      const saved = localStorage.getItem('zumpus_spin_speed');
      if (saved === 'normal' || saved === 'quick' || saved === 'turbo') return saved;
    } catch (_) {}
    return 'normal';
  }

  _saveSpinSpeed() {
    try {
      localStorage.setItem('zumpus_spin_speed', this.spinSpeed);
    } catch (_) {}
  }

  _syncSpeedButton() {
    if (!this.dom?.btnTurbo) return;
    const t = this.i18n.t.bind(this.i18n);
    const labelKey = this.spinSpeed === 'turbo'
      ? 'speedTurboBtn'
      : this.spinSpeed === 'quick'
        ? 'speedQuickBtn'
        : 'speedNormalBtn';
    this.dom.btnTurbo.textContent = t(labelKey);
    this.dom.btnTurbo.classList.toggle('active', this.spinSpeed === 'turbo');
    this.dom.btnTurbo.classList.toggle('speed-quick', this.spinSpeed === 'quick');
  }

  isTurboNow() {
    return this.spinSpeed === 'turbo' || this.holdTurboActive;
  }

  getSpeedFactor() {
    if (this.holdTurboActive || this.spinSpeed === 'turbo') return 0.50;
    if (this.spinSpeed === 'quick') return 0.95;
    return 1.52; // Relaxed authentic Pragmatic Play Normal spin pace
  }

  async spin({ skipStakeDeduction = false } = {}) {
    if (this.isSpinning) return;
    this._ensureAudioStarted();

    const baseBet = this.getBaseBet();
    const stake = this.getEffectiveStake();

    if (!this.engine.inFreeSpins && !skipStakeDeduction) {
      if (this.balance < stake) {
        this.setStatusText(this.i18n.t('statusInsufficient'));
        this.autoplayActive = false;
        this.dom.btnAutoplay.classList.remove('active');
        this.dom.btnAutoplay.textContent = this.i18n.t('autoplayBtn');
        return;
      }
      this.balance = Number((this.balance - stake).toFixed(2));
      this._saveBalance();
    }

    this.isSpinning = true;
    this.dom.betPopover.classList.add('hidden');
    this.dom.btnSpin.classList.add('spinning');
    this.dom.hudWinBox.classList.add('hidden');
    if (!this.engine.inFreeSpins) {
      this.dom.hudStatusLine.classList.remove('hidden');
      this.setStatusText(this.i18n.t('statusSpinning'));
    }
    this.dom.topBannerText.textContent = this.i18n.t('topBannerDefault');
    this.dom.topReelBanner.classList.remove('banner-win');
    this._clearTumbleHistory();
    this.updateHUD();

    this.audio.playSpinStart();

    // Evaluate full spin + tumbles + orbs + scatters in engine
    const result = this.engine.evaluateSpin(baseBet);
    if (this.activeCheatKey) {
      this.setActiveCheat(null);
    }

    const speedFactor = this.getSpeedFactor();
    const turbo = speedFactor <= 0.55;

    // Zeus raises his hand & shouts ("Ascend!", "Olympus!", "Mighty power!", "Legacy!") ONLY when brand-new orbs drop!
    const handleNewOrbs = orbs => {
      if (!orbs || orbs.length === 0) return;
      const maxOrb = Math.max(...orbs.map(o => o.value));
      this.triggerZeusCast(1350, true);
      this.audio.playZeusMultiplierVoice(maxOrb);
    };

    // 1. Drop initial 6×5 grid (if Zeus decides to bless the spin, he blasts orbs onto the board BEFORE reels drop!)
    await this.renderer.animateSpinDrop(result.initialGrid, {
      speedFactor,
      turbo,
      zeusPreSpinOrbs: result.zeusPreSpinOrbs || [],
      onZeusPreSpin: handleNewOrbs
    });

    // 2. Play out every cascading Tumble step (existing orbs are NEVER re-zapped!)
    let runningRawWin = 0;
    for (const step of result.tumbles) {
      runningRawWin = step.cumulativeRawWin;
      await this.renderer.animateTumbleStep(step, {
        speedFactor,
        turbo,
        onClusterWin: cluster => this._appendTumbleHistory(cluster)
      });

      // Live Top Banner & HUD tumble readout
      this.dom.topReelBanner.classList.add('banner-win');
      this.dom.topBannerText.textContent = `${this.i18n.t('topBannerTumbleWin')} ${this.i18n.formatEuro(runningRawWin)}`;
      if (!this.engine.inFreeSpins) {
        this.dom.hudStatusLine.classList.add('hidden');
        this.dom.hudWinBox.classList.remove('hidden');
        this.dom.hudWinAmount.textContent = this.i18n.formatEuro(runningRawWin);
      }
    }

    // 3. Collect Multiplier Orb values into Total Multiplier / Win Banner (no redundant Zeus re-zap!)
    if (result.rawTumbleWin > 0 && result.finalOrbs.length > 0) {
      let displayMult = this.engine.inFreeSpins ? result.totalBonusMultBefore : 0;

      await this.renderer.animateMultiplierCollection(result.finalOrbs, {
        isFreeSpins: this.engine.inFreeSpins,
        speedFactor,
        turbo,
        onZeusFire: handleNewOrbs,
        onOrbCollected: val => {
          displayMult += val;
          if (this.engine.inFreeSpins) {
            this.dom.totalMultValue.textContent = `${displayMult}×`;
            this.dom.totalMultPlaque.classList.add('pulse-hit');
            setTimeout(() => this.dom.totalMultPlaque.classList.remove('pulse-hit'), 260);
          }
          this.dom.topBannerText.textContent = `${this.i18n.formatEuro(result.rawTumbleWin)} × ${displayMult}×`;
        }
      });

      // Final slammed multiplied win readout!
      this.dom.topBannerText.textContent = `${this.i18n.formatEuro(result.rawTumbleWin)} × ${result.appliedMultiplier}× = ${this.i18n.formatEuro(result.multipliedTumbleWin)}`;
      if (!this.engine.inFreeSpins) {
        this.dom.hudWinAmount.textContent = this.i18n.formatEuro(result.multipliedTumbleWin);
      }
    }

    // 4. Retrigger during Free Spins (+5 Spins on 3+ Scatters)
    if (this.engine.inFreeSpins && result.retriggeredSpins > 0) {
      this.triggerZeusCast(1300, true);
      this.audio.playBonusTrigger(false);
      this.audio.playZeusVoice('retrigger', { force: true });
      await this.renderer.animateScatterTrigger(result.scatters.regular, { hasSuperScatter: false, turbo });
      this.dom.topReelBanner.classList.add('banner-win');
      this.dom.topBannerText.textContent = this.i18n.t('statusRetrigger');
      this.updateHUD();
      await new Promise(r => setTimeout(r, turbo ? 450 : 850));
    }

    // 5. Credit Win & Celebrations
    if (this.engine.inFreeSpins) {
      this.engine.freeSpinsTotalWin = Number((this.engine.freeSpinsTotalWin + result.totalWin).toFixed(2));
      this.updateHUD();
      if (result.totalWin > 0) {
        const mult = result.totalWin / baseBet;
        if (mult >= 15 || result.hitMaxWin) {
          await this._showCelebration(result.totalWin, baseBet, { hitMaxWin: result.hitMaxWin });
        } else {
          this.audio.playWinChime(false);
        }
      }
    } else {
      // Base game payout & Super Scatter / Free Spins trigger
      if (result.freeSpinsTriggered) {
        const trig = result.freeSpinsTriggered;
        const hasSuper = trig.superScatters > 0;
        this.triggerZeusCast(1600, true);
        this.audio.playBonusTrigger(hasSuper);
        this.audio.playZeusVoice(hasSuper ? 'super_scatter' : 'freespins', { force: true });

        if (hasSuper) {
          this.dom.topReelBanner.classList.add('banner-win');
          this.dom.topBannerText.textContent = `${this.i18n.t('topBannerSuperScatter')} ${trig.superScatterMult.toLocaleString()}×!`;
        }

        await this.renderer.animateScatterTrigger(trig.positions, { hasSuperScatter: hasSuper, turbo });

        if (trig.cappedAtMaxWin) {
          // 4× Super Scatters -> instant 50,000× MAX WIN!
          this.balance = Number((this.balance + result.totalWin).toFixed(2));
          this._saveBalance();
          this.updateHUD();
          await this._showCelebration(result.totalWin, baseBet, { hitMaxWin: true });
        } else {
          // Enter Free Spins / Super Free Spins sequence!
          this.isSpinning = false;
          this.dom.btnSpin.classList.remove('spinning');
          await this._runFreeSpinsBonus(trig, result.totalWin, baseBet);
          return;
        }
      } else if (result.totalWin > 0) {
        this.balance = Number((this.balance + result.totalWin).toFixed(2));
        this._saveBalance();
        this.updateHUD();

        const mult = result.totalWin / baseBet;
        if (mult >= 15 || result.hitMaxWin) {
          await this._showCelebration(result.totalWin, baseBet, { hitMaxWin: result.hitMaxWin });
        } else {
          this.audio.playWinChime(mult >= 5);
          if (this.vfx3d && mult >= 3) {
            this.vfx3d.burstCoins(0.5, 0.52, Math.min(28, Math.round(mult * 4)), 0.95);
          }
        }
      }
    }

    this.isSpinning = false;
    this.dom.btnSpin.classList.remove('spinning');
    this.updateHUD();

    // Schedule next Autoplay spin in Base Game
    if (!this.engine.inFreeSpins && this.autoplayActive) {
      const pauseMs = Math.round(580 * this.getSpeedFactor());
      this._autoplayTimer = setTimeout(() => {
        if (this.autoplayActive && !this.isSpinning && !this.isBonusSequenceActive) {
          this.spin();
        }
      }, pauseMs);
    }
  }

  // ===========================================================================
  // Complete Free Spins / Super Free Spins Bonus Flow
  // ===========================================================================

  async _runFreeSpinsBonus(trigger, triggerTotalWin, baseBet) {
    this.isBonusSequenceActive = true;
    this.autoplayActive = false;
    this.dom.btnAutoplay.classList.remove('active');
    this.dom.btnAutoplay.textContent = this.i18n.t('autoplayBtn');

    // 1. Show Free Spins Awarded / Super Scatter Instant Prize Splash
    await this._showFreeSpinsIntroDialog(trigger);

    // 2. Transition Mount Olympus into Electric Storm Bonus Mode + intense orchestral BGM!
    this.engine.startFreeSpins({
      isSuper: trigger.isSuper,
      initialSpins: trigger.spinsAwarded,
      seedWin: triggerTotalWin
    });

    this.dom.gameStage.classList.add('freespins-mode');
    this.renderer.setFreeSpinsMode(true);
    this.audio.startBGM('bonus');

    this.dom.leftBaseControls.classList.add('hidden');
    this.dom.leftBonusControls.classList.remove('hidden');
    this.dom.bonusModeBadge.textContent = trigger.isSuper
      ? this.i18n.t('modeSuperFreeSpins')
      : this.i18n.t('modeFreeSpins');
    this.dom.bonusModeBadge.classList.toggle('super-mode', trigger.isSuper);

    this.dom.hudStatusLine.classList.add('hidden');
    this.dom.hudWinBox.classList.add('hidden');
    this.dom.hudBonusDisplay.classList.remove('hidden');
    this.updateHUD();

    await new Promise(r => setTimeout(r, 450));

    // 3. Automatically spin through all Free Spins (including any +5 retriggers!)
    while (this.engine.freeSpinsRemaining > 0 && !this.engine.bonusMaxCapHit) {
      this.engine.freeSpinsRemaining--;
      this.engine.freeSpinsTotalPlayed++;
      this.updateHUD();

      await this.spin({ skipStakeDeduction: true });
      await new Promise(r => setTimeout(r, Math.round(580 * this.getSpeedFactor())));
    }

    // 4. End Bonus, Credit Total Win & Show Grand Bonus Summary Celebration
    const summary = this.engine.endFreeSpins();
    this.balance = Number((this.balance + summary.totalWin).toFixed(2));
    this._saveBalance();
    this.updateHUD();

    await this._showCelebration(summary.totalWin, baseBet, {
      isBonusSummary: true,
      isSuperBonus: summary.isSuper,
      summarySpins: summary.totalSpins,
      summaryMult: summary.finalMultiplier,
      hitMaxWin: summary.hitMaxWin
    });

    // 5. Return cleanly to sunlit Base Game
    this.dom.gameStage.classList.remove('freespins-mode');
    this.renderer.setFreeSpinsMode(false);
    this.audio.startBGM('base');

    this.dom.leftBonusControls.classList.add('hidden');
    this.dom.leftBaseControls.classList.remove('hidden');
    this.dom.hudBonusDisplay.classList.add('hidden');
    this.dom.hudStatusLine.classList.remove('hidden');
    this.setStatusText(this.i18n.t('statusHoldSpace'));
    this.dom.topBannerText.textContent = this.i18n.t('topBannerDefault');
    this.dom.topReelBanner.classList.remove('banner-win');

    this.isBonusSequenceActive = false;
    this.updateHUD();
  }

  _showFreeSpinsIntroDialog(trigger) {
    return new Promise(resolve => {
      this.fsTriggerResolver = resolve;
      this.dom.fsTriggerBadge.textContent = this.i18n.t('fsTriggerBadge');
      this.dom.lblFsWon.textContent = this.i18n.t('fsTriggerWon');
      this.dom.fsTriggerCount.textContent = String(trigger.spinsAwarded);
      this.dom.fsTriggerModeWord.textContent = trigger.isSuper
        ? this.i18n.t('fsTriggerSuperWord')
        : this.i18n.t('fsTriggerSpinsWord');
      this.dom.fsTriggerSub.textContent = trigger.isSuper
        ? this.i18n.t('fsTriggerSuperSub')
        : this.i18n.t('fsTriggerSub');
      this.dom.btnStartFreespins.textContent = this.i18n.t('fsTriggerStartBtn');

      if (trigger.superScatters > 0 && trigger.superScatterWin > 0) {
        this.dom.fsTriggerInstantWrap.classList.remove('hidden');
        this.dom.lblFsInstant.textContent = this.i18n.t('fsTriggerInstantPrize');
        this.dom.fsInstantAmount.textContent = this.i18n.formatEuro(trigger.superScatterWin);
        this.dom.fsInstantMult.textContent = `${trigger.superScatters}× SUPER SCATTER = ${trigger.superScatterMult.toLocaleString()}×!`;
      } else {
        this.dom.fsTriggerInstantWrap.classList.add('hidden');
      }

      this.dom.fsTriggerDialog.showModal();
    });
  }

  // ===========================================================================
  // Frameless 3D Win Celebration & Count-Up Odometer
  // ===========================================================================

  _showCelebration(amount, baseBet, opts = {}) {
    return new Promise(resolve => {
      const mult = amount / Math.max(0.01, baseBet);
      const tier = WIN_TIERS.find(t => mult >= t.minMult) || WIN_TIERS.at(-1);

      let title;
      let sub;
      let voiceKey = tier.voice;
      let intensity = tier.intensity;

      if (opts.hitMaxWin) {
        title = this.i18n.t('tierMax');
        sub = this.i18n.t('tierMaxSub');
        voiceKey = 'maxwin';
        intensity = 2.0;
      } else if (opts.isBonusSummary) {
        title = opts.isSuperBonus ? this.i18n.t('bonusSummarySuperTitle') : this.i18n.t('bonusSummaryTitle');
        sub = this.i18n.t('bonusSummarySub', opts.summarySpins || 15, opts.summaryMult || 0);
        voiceKey = mult >= 50 ? 'laugh' : 'magnificent';
        intensity = Math.max(0.95, Math.min(1.8, mult / 60));
      } else {
        title = this.i18n.t(tier.titleKey);
        sub = this.i18n.t(tier.subKey);
      }

      this.dom.celebrationModal.classList.remove('tier-nice', 'tier-mega', 'tier-super', 'tier-max');
      if (opts.hitMaxWin) {
        this.dom.celebrationModal.classList.add('tier-max');
      } else if (opts.isBonusSummary || mult >= 50) {
        this.dom.celebrationModal.classList.add('tier-super');
      } else if (mult >= 30) {
        this.dom.celebrationModal.classList.add('tier-mega');
      } else {
        this.dom.celebrationModal.classList.add('tier-nice');
      }

      this.dom.celebrationTierBadge.textContent = title;
      this.dom.celebrationSubtext.textContent = sub;
      this.dom.celebrationAmount.textContent = this.i18n.formatEuro(0);
      this.dom.celebrationDimmer.classList.remove('hidden');
      this.dom.celebrationModal.classList.remove('hidden');

      this.triggerZeusCast(1800, true);
      this.audio.playWinChime(true);
      this.audio.startCelebrationMusic();
      this.audio.playZeusVoice(voiceKey, { force: true });
      this.vfx3d?.startCelebration(intensity);

      const durationMs = Math.min(3400, Math.max(1200, 900 + Math.log10(Math.max(10, amount)) * 550));
      const startTime = performance.now();
      let finishedCount = false;
      let rafId = null;
      let lastTick = 0;

      const finishCount = () => {
        finishedCount = true;
        if (rafId) cancelAnimationFrame(rafId);
        this.dom.celebrationAmount.textContent = this.i18n.formatEuro(amount);
      };

      const dismiss = () => {
        if (rafId) cancelAnimationFrame(rafId);
        this.audio.stopCelebrationMusic();
        this.dom.celebrationModal.classList.add('hidden');
        this.dom.celebrationDimmer.classList.add('hidden');
        this.vfx3d?.stopCelebration();
        this.celebrationController = null;
        resolve();
      };

      this.celebrationController = {
        fastForwardOrDismiss: () => {
          if (!finishedCount) {
            finishCount();
          } else {
            this.audio.playButtonClick();
            dismiss();
          }
        }
      };

      const tick = now => {
        const elapsed = now - startTime;
        const p = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - p, 3);
        this.dom.celebrationAmount.textContent = this.i18n.formatEuro(amount * eased);
        if (now - lastTick > 78 && p < 1) {
          lastTick = now;
          this.audio.playCoinCountTick(p);
        }
        if (p < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          finishCount();
        }
      };
      rafId = requestAnimationFrame(tick);
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const app = new OlympusApp();
  window.__OLYMPUS_APP__ = app;
  app.init();
});
