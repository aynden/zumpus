/**
 * Gates of Olympus Super Scatter™ — Bilingual Localization (EN / SK) & EUR Currency Formatter
 * Defaults to English (matching the reference screenshot), with instant EN/SK switching.
 */

const STORAGE_LANG_KEY = 'zumpus_olympus_lang_v1';

export const TRANSLATIONS = {
  en: {
    pageTitle: 'Gates of Olympus Super Scatter™ — Online Slot (EUR)',
    providerTag: 'PRAGMATIC PLAY TRIBUTE • PIXIJS + THREE.JS 3D',
    gameTitle: 'Gates of Olympus Super Scatter™',
    chipsLabel: 'CHIPS:',
    walletBtn: '🪙 Wallet / Reset',
    fx3dOn: '✨ 3D FX: ON',
    fx3dOff: '✨ 3D FX: OFF',
    fx3dNa: '✨ 3D FX: N/A',
    voiceOn: '⚡ Zeus Voice: ON',
    voiceOff: '⚡ Zeus Voice: OFF',
    cheatBtn: '⚡ Test / Force Feature',
    langToggleTitle: 'Switch Language (English / Slovenčina)',

    // Left controls
    buyFreeSpinsTop: 'BUY',
    buyFreeSpinsTitle: 'FREE SPINS',
    buySuperTop: 'BUY',
    buySuperTitle: 'SUPER FREE SPINS',
    buySuperSub: 'MIN 10× ORBS',
    anteBetLabel: 'BET',
    anteDesc: 'DOUBLE CHANCE TO WIN FEATURE',
    anteOn: 'ON',
    anteOff: 'OFF',
    totalMultiplierTitle: 'TOTAL MULTIPLIER',
    freeSpinsLeftTitle: 'FREE SPINS LEFT',
    modeFreeSpins: '⚡ FREE SPINS',
    modeSuperFreeSpins: '🔥 SUPER FREE SPINS (10×+)',
    tumbleHistoryHeader: 'TUMBLE WINS',
    tumbleHistoryEmpty: 'Match 8+ anywhere',

    // Top banner over reels
    topBannerDefault: 'WIN UP TO 50,000X BET',
    topBannerTumbleWin: 'TUMBLE WIN',
    topBannerSuperScatter: 'SUPER SCATTER INSTANT PRIZE!',

    // Bottom Pragmatic HUD
    creditLabel: 'CREDIT',
    betLabel: 'BET',
    winLabel: 'WIN',
    totalWinLabel: 'TOTAL WIN',
    freeSpinsHudLabel: 'FREE SPINS REMAINING',
    statusHoldSpace: 'HOLD SPACE FOR TURBO SPIN',
    statusSpinning: 'THE GATES OF OLYMPUS OPEN...',
    statusInsufficient: 'INSUFFICIENT BALANCE — TOP UP EUR CHIPS ABOVE!',
    statusAnteOn: 'ANTE BET ACTIVE (+50% STAKE) — DOUBLE BONUS CHANCE!',
    statusAnteOff: 'ANTE BET OFF — STANDARD 20× BET',
    statusAudioMuted: 'SOUND MUTED',
    statusAudioOn: 'SOUND ON',
    statusMusicOn: 'OLYMPUS SOUNDTRACK ON',
    statusMusicOff: 'OLYMPUS SOUNDTRACK OFF',
    statusVoiceOn: 'ZEUS VOICE LINES ON',
    statusVoiceOff: 'ZEUS VOICE LINES OFF',
    statusTurboOn: 'TURBO SPIN ON',
    statusTurboOff: 'TURBO SPIN OFF',
    statusSpeedNormal: 'SPIN SPEED: NORMAL',
    statusSpeedQuick: 'SPIN SPEED: QUICK',
    statusSpeedTurbo: 'SPIN SPEED: TURBO',
    statusAutoplayOn: 'AUTOPLAY ACTIVE',
    statusAutoplayOff: 'AUTOPLAY STOPPED',
    statusRetrigger: '+5 EXTRA FREE SPINS RETRIGGERED!',
    turboBtn: '⚡ TURBO',
    speedNormalBtn: '▶ NORMAL',
    speedQuickBtn: '⏩ QUICK',
    speedTurboBtn: '⚡ TURBO',
    autoplayBtn: 'AUTOPLAY',
    autoplayStopBtn: 'STOP AUTO',
    mobileHoldTurbo: 'HOLD FOR TURBO',

    // Bet Popover
    betPopoverTitle: 'BET MULTIPLIER: 20×',
    betPopoverAnteTitle: 'ANTE BET MULTIPLIER: 30× (+50%)',
    betCoinsLabel: 'BET (COINS)',
    coinValueLabel: 'COIN VALUE',
    totalBetLabel: 'TOTAL BET',
    maxBetBtn: 'MAX BET',

    // Intro Splash
    introHeadline: 'SUPER SCATTERS PAY UP TO 50,000× INSTANTLY',
    introMeta: '⚡ HIGH VOLATILITY 5/5 • 6×5 PAY ANYWHERE • 2×–500× ORBS • MAX 50,000×',
    introPlayBtn: 'PLAY NOW',
    introDontShow: "Don't show next time",
    introFooter: 'GATES OF OLYMPUS SUPER SCATTER™ TRIBUTE • EUR VIRTUAL EDITION',

    // Buy Modals
    buyFsModalTitle: 'BUY FREE SPINS',
    buyFsModalDesc: 'Trigger 15 Free Spins immediately with 4–6 guaranteed Zeus Scatters! Multipliers 2×–500× accumulate in a non-resetting Total Multiplier.',
    buySuperModalTitle: 'BUY SUPER FREE SPINS',
    buySuperModalDesc: 'Trigger 15 SUPER Free Spins with 4–6 guaranteed Zeus Scatters! Every Multiplier Orb is guaranteed to be at least 10× (10× to 500×)!',
    btnCancel: 'CANCEL',
    btnConfirm: 'BUY NOW',

    // Free Spins Trigger / Super Scatter Splash
    fsTriggerBadge: 'CONGRATULATIONS!',
    fsTriggerWon: 'YOU WON',
    fsTriggerSpinsWord: 'FREE SPINS',
    fsTriggerSuperWord: 'SUPER FREE SPINS',
    fsTriggerSub: 'All Multiplier Orbs on winning spins add to the persistent TOTAL MULTIPLIER!',
    fsTriggerSuperSub: 'SUPER MODE: Every Multiplier Orb carries a minimum value of 10× up to 500×!',
    fsTriggerInstantPrize: 'SUPER SCATTER INSTANT PRIZE',
    fsTriggerStartBtn: 'ENTER OLYMPUS ⚡',

    // Celebration & Summary
    tierMax: 'MAX WIN!',
    tierMaxSub: '50,000× OLYMPUS RECORD CAP!',
    tierSensational: 'SENSATIONAL!',
    tierSensationalSub: 'WRATH OF ZEUS UNLEASHED!',
    tierSuper: 'SUPER WIN!',
    tierSuperSub: 'DIVINE LIGHTNING STRIKE!',
    tierMega: 'MEGA WIN!',
    tierMegaSub: 'TREASURE OF MOUNT OLYMPUS!',
    tierBig: 'BIG WIN!',
    tierBigSub: 'BLESSING OF THE GODS!',
    bonusSummaryTitle: 'FREE SPINS COMPLETE!',
    bonusSummarySuperTitle: 'SUPER FREE SPINS COMPLETE!',
    bonusSummarySub: (spins, mult) => `${spins} Free Spins played • Final Total Multiplier: ${mult}×`,
    collectBtn: 'COLLECT 💰',
    pressKeyHint: 'PRESS SPACE / ENTER OR CLICK ANYWHERE',

    // Wallet Modal
    walletTitle: '🪙 EUR Chip Wallet & Balance',
    walletDesc: 'Pure entertainment mode using virtual EUR (€) chips. Top up, reset, or set any custom balance anytime.',
    walletCurrentLabel: 'CURRENT BALANCE:',
    walletResetBtn: '↺ Reset to €10,000',
    walletCustomLabel: 'Set exact balance (€):',
    walletSetBtn: 'Set Balance',
    statusBalanceReset: (amt) => `BALANCE RESET TO ${amt}`,
    statusBalanceSet: (amt) => `BALANCE UPDATED: ${amt}`,
    statusBalanceAdded: (add, total) => `ADDED ${add} • BALANCE: ${total}`,

    // Cheat Drawer
    cheatHeader: '⚡ Force Next Spin Outcome',
    cheatHint: 'Select a test scenario below, then press SPIN to trigger it immediately:',
    cheatActiveNone: 'Active Queue: None (Fair RNG)',
    cheatActiveQueued: (label) => `Active Queue: ${label}`,
    cheatItems: {
      FREE_SPINS_4: '⚡ 4× Zeus Scatters (15 Free Spins)',
      SUPER_SCATTER_1: '🌩️ 1× Super Scatter + 3× Scatters (100× + FS)',
      SUPER_SCATTER_2: '🌩️ 2× Super Scatters + 2× Scatters (500× + FS)',
      SUPER_SCATTER_3: '💥 3× Super Scatters + 1× Scatter (5,000× + FS)',
      SUPER_SCATTER_4: '👑 4× Super Scatters (50,000× MAX WIN!)',
      ZEUS_500X: '🔥 Crown Hit + 100× & 500× Multiplier Orbs',
      MEGA_TUMBLE: '💎 3-Stage Cascade + Stacked Orbs',
      RETRIGGER_BONUS: '✨ +5 Free Spins Retrigger (During Bonus)'
    },

    // Paytable Modal
    paytableTitle: 'GATES OF OLYMPUS SUPER SCATTER™ — PAYTABLE & RULES',
    paytableNote: 'All symbol payouts below are calculated for your current base bet',
    paytableRulesHeading: 'GAME RULES & FEATURES',
    paytableRules: [
      '<strong>6×5 Pay Anywhere & Tumbles:</strong> Land <strong>8 or more</strong> matching symbols anywhere on the 6×5 grid to win. Winning symbols explode, remaining symbols fall down, and new symbols tumble in from above until no more wins form.',
      '<strong>Winged Multiplier Orbs (2×–500×):</strong> Random orbs (2×, 3×, 4×, 5×, 6×, 8×, 10×, 12×, 15×, 20×, 25×, 50×, 100×, 250×, 500×) drop in Base Game and Free Spins. After all tumbles end, all orbs on screen are summed and multiply the total tumble win.',
      '<strong>Super Scatter Instant Prizes:</strong> Appears on all reels in the Base Game. Combines with regular Zeus Scatters to trigger 15 Free Spins (4+ total Scatters) AND awards instant prizes: <strong>1 Super Scatter = 100×</strong>, <strong>2 = 500×</strong>, <strong>3 = 5,000×</strong>, <strong>4 = 50,000× MAX WIN!</strong>',
      '<strong>Free Spins & Persistent Total Multiplier:</strong> 4, 5, or 6 Scatters pay <strong>3×, 5×, or 100×</strong> and award <strong>15 Free Spins</strong>. Whenever a Multiplier Orb lands on a winning spin, its value is added to the non-resetting <strong>Total Multiplier</strong> and applied to the win! Land 3+ Scatters during the bonus for <strong>+5 extra Free Spins</strong>.',
      '<strong>Ante Bet (+50%) & Feature Buys:</strong> Toggle Ante Bet (+50% stake; payouts stay on base bet) to double bonus & Super Scatter odds. Buy regular Free Spins for <strong>100×</strong> or <strong>Super Free Spins for 500×</strong> (minimum <strong>10×</strong> multiplier orbs). Max win cap: <strong>50,000×</strong>.'
    ],
    symbols: {
      CROWN: 'Golden Crown',
      HOURGLASS: 'Olympian Hourglass',
      RING: 'Ruby Laurel Ring',
      CHALICE: 'Sapphire Chalice',
      GEM_RED: 'Red Ruby Gem',
      GEM_PURPLE: 'Purple Amethyst Gem',
      GEM_YELLOW: 'Yellow Topaz Gem',
      GEM_GREEN: 'Green Emerald Gem',
      GEM_BLUE: 'Blue Sapphire Gem',
      SCATTER: 'Zeus SCATTER',
      SUPER_SCATTER: 'Lightning SUPER SCATTER',
      MULTIPLIER: 'Winged Multiplier Orb'
    },
    scatterDesc: 'Appears on all reels. 4, 5, or 6 Scatters pay 3×, 5×, or 100× and trigger 15 Free Spins! 3+ Scatters during Free Spins award +5 extra spins.',
    superScatterDesc: 'Base Game only! Counts with regular Scatters to trigger Free Spins and instantly pays 100× (1), 500× (2), 5,000× (3), or 50,000× MAX WIN (4)!',
    multiplierDesc: 'Drops randomly on spins and tumbles with values 2× to 500× (10× to 500× in Super Free Spins). All orb values sum together at the end of a winning tumble!'
  },

  sk: {
    pageTitle: 'Gates of Olympus Super Scatter™ — Online Automat (EUR)',
    providerTag: 'PRAGMATIC PLAY POCTA • PIXIJS + THREE.JS 3D',
    gameTitle: 'Gates of Olympus Super Scatter™',
    chipsLabel: 'ŽETÓNY:',
    walletBtn: '🪙 Peňaženka / Reset',
    fx3dOn: '✨ 3D FX: ZAP',
    fx3dOff: '✨ 3D FX: VYP',
    fx3dNa: '✨ 3D FX: N/A',
    voiceOn: '⚡ Hlas Dia: ZAP',
    voiceOff: '⚡ Hlas Dia: VYP',
    cheatBtn: '⚡ Test / Vynútiť funkciu',
    langToggleTitle: 'Prepnúť jazyk (English / Slovenčina)',

    // Left controls
    buyFreeSpinsTop: 'KÚPIŤ',
    buyFreeSpinsTitle: 'VOĽNÉ TOČENIA',
    buySuperTop: 'KÚPIŤ',
    buySuperTitle: 'SUPER VOĽNÉ TOČENIA',
    buySuperSub: 'MIN 10× GULE',
    anteBetLabel: 'STÁVKA',
    anteDesc: 'DVOJNÁSOBNÁ ŠANCA NA BONUS',
    anteOn: 'ZAP',
    anteOff: 'VYP',
    totalMultiplierTitle: 'CELKOVÝ NÁSOBITEĽ',
    freeSpinsLeftTitle: 'VOĽNÉ TOČENIA',
    modeFreeSpins: '⚡ VOĽNÉ TOČENIA',
    modeSuperFreeSpins: '🔥 SUPER VOĽNÉ TOČENIA (10×+)',
    tumbleHistoryHeader: 'KASKÁDOVÉ VÝHRY',
    tumbleHistoryEmpty: 'Získajte 8+ kdekoľvek',

    // Top banner over reels
    topBannerDefault: 'VYHRAJTE AŽ 50 000× STÁVKY',
    topBannerTumbleWin: 'KASKÁDOVÁ VÝHRA',
    topBannerSuperScatter: 'SUPER SCATTER OKAMŽITÁ VÝHRA!',

    // Bottom Pragmatic HUD
    creditLabel: 'KREDIT',
    betLabel: 'STÁVKA',
    winLabel: 'VÝHRA',
    totalWinLabel: 'CELKOVÁ VÝHRA',
    freeSpinsHudLabel: 'ZOSTÁVAJÚCE VOĽNÉ TOČENIA',
    statusHoldSpace: 'PODRŽTE MEDZERNÍK PRE TURBO TOČENIE',
    statusSpinning: 'BRÁNY OLYMPU SA OTVÁRAJÚ...',
    statusInsufficient: 'NEDOSTATOČNÝ ZOSTATOK — DOBITE SI EUR ŽETÓNY HORE!',
    statusAnteOn: 'ANTE STÁVKA AKTÍVNA (+50%) — DVOJNÁSOBNÁ ŠANCA NA BONUS!',
    statusAnteOff: 'ANTE STÁVKA VYPNUTÁ — ŠTANDARDNÁ 20× STÁVKA',
    statusAudioMuted: 'ZVUK STLMENÝ',
    statusAudioOn: 'ZVUK ZAPNUTÝ',
    statusMusicOn: 'HUDBA OLYMPU ZAPNUTÁ',
    statusMusicOff: 'HUDBA OLYMPU VYPNUTÁ',
    statusVoiceOn: 'HLASOVÉ HLÁŠKY DIA ZAPNUTÉ',
    statusVoiceOff: 'HLASOVÉ HLÁŠKY DIA VYPNUTÉ',
    statusTurboOn: 'TURBO TOČENIE ZAPNUTÉ',
    statusTurboOff: 'TURBO TOČENIE VYPNUTÉ',
    statusSpeedNormal: 'RÝCHLOSŤ: NORMÁLNA',
    statusSpeedQuick: 'RÝCHLOSŤ: RÝCHLA',
    statusSpeedTurbo: 'RÝCHLOSŤ: TURBO',
    statusAutoplayOn: 'AUTOPLAY AKTÍVNY',
    statusAutoplayOff: 'AUTOPLAY ZASTAVENÝ',
    statusRetrigger: '+5 EXTRA VOĽNÝCH TOČENÍ!',
    turboBtn: '⚡ TURBO',
    speedNormalBtn: '▶ NORMÁLNA',
    speedQuickBtn: '⏩ RÝCHLA',
    speedTurboBtn: '⚡ TURBO',
    autoplayBtn: 'AUTOPLAY',
    autoplayStopBtn: 'ZASTAVIŤ',
    mobileHoldTurbo: 'PODRŽTE PRE TURBO',

    // Bet Popover
    betPopoverTitle: 'NÁSOBITEĽ STÁVKY: 20×',
    betPopoverAnteTitle: 'ANTE NÁSOBITEĽ STÁVKY: 30× (+50%)',
    betCoinsLabel: 'STÁVKA (MINCE)',
    coinValueLabel: 'HODNOTA MINCE',
    totalBetLabel: 'CELKOVÁ STÁVKA',
    maxBetBtn: 'MAX STÁVKA',

    // Intro Splash
    introHeadline: 'SUPER SCATTERY VYPLÁCAJÚ AŽ 50 000× OKAMŽITE',
    introMeta: '⚡ VYSOKÁ VOLATILITA 5/5 • 6×5 KDEKOĽVEK • GULE 2×–500× • MAX 50 000×',
    introPlayBtn: 'HRAŤ TERAZ',
    introDontShow: 'Nabudúce nezobrazovať',
    introFooter: 'GATES OF OLYMPUS SUPER SCATTER™ POCTA • VIRTUÁLNA EUR EDÍCIA',

    // Buy Modals
    buyFsModalTitle: 'KÚPIŤ VOĽNÉ TOČENIA',
    buyFsModalDesc: 'Okamžite spustite 15 Voľných točení so 4–6 garantovanými Scattermi Dia! Násobitele 2×–500× sa sčítavajú do trvalého Celkového násobiteľa.',
    buySuperModalTitle: 'KÚPIŤ SUPER VOĽNÉ TOČENIA',
    buySuperModalDesc: 'Spustite 15 SUPER Voľných točení so 4–6 Scattermi Dia! Každá násobiaca guľa má garantovanú hodnotu minimálne 10× (10× až 500×)!',
    btnCancel: 'ZRUŠIŤ',
    btnConfirm: 'KÚPIŤ TERAZ',

    // Free Spins Trigger / Super Scatter Splash
    fsTriggerBadge: 'GRATULUJEME!',
    fsTriggerWon: 'ZÍSKALI STE',
    fsTriggerSpinsWord: 'VOĽNÝCH TOČENÍ',
    fsTriggerSuperWord: 'SUPER VOĽNÝCH TOČENÍ',
    fsTriggerSub: 'Všetky násobiace gule pri výherných točeniach sa pripočítajú do trvalého CELKOVÉHO NÁSOBITEĽA!',
    fsTriggerSuperSub: 'SUPER REŽIM: Každá násobiaca guľa nesie minimálnu hodnotu 10× až 500×!',
    fsTriggerInstantPrize: 'SUPER SCATTER OKAMŽITÁ VÝHRA',
    fsTriggerStartBtn: 'VSTÚPIŤ NA OLYMP ⚡',

    // Celebration & Summary
    tierMax: 'MAXIMÁLNA VÝHRA!',
    tierMaxSub: '50 000× REKORD OLYMPU!',
    tierSensational: 'SENZAČNÁ VÝHRA!',
    tierSensationalSub: 'HNEV DIA SA PREBUDIL!',
    tierSuper: 'SUPER VÝHRA!',
    tierSuperSub: 'BOŽSKÝ ÚDER BLESKU!',
    tierMega: 'MEGA VÝHRA!',
    tierMegaSub: 'POKLAD HORY OLYMP!',
    tierBig: 'VEĽKÁ VÝHRA!',
    tierBigSub: 'POŽEHNANIE BOHOV!',
    bonusSummaryTitle: 'VOĽNÉ TOČENIA DOKONČENÉ!',
    bonusSummarySuperTitle: 'SUPER VOĽNÉ TOČENIA DOKONČENÉ!',
    bonusSummarySub: (spins, mult) => `Odohraných ${spins} Voľných točení • Konečný celkový násobiteľ: ${mult}×`,
    collectBtn: 'VYBRAŤ 💰',
    pressKeyHint: 'STLAČTE MEDZERNÍK / ENTER ALEBO KLIKNITE KAMKOĽVEK',

    // Wallet Modal
    walletTitle: '🪙 Správca EUR žetónov a zostatku',
    walletDesc: 'Hra je určená pre zábavu s virtuálnymi žetónmi v EUR (€). Kedykoľvek si doplňte alebo upravte zostatok.',
    walletCurrentLabel: 'AKTUÁLNY ZOSTATOK:',
    walletResetBtn: '↺ Reset na €10 000',
    walletCustomLabel: 'Nastaviť presný zostatok (€):',
    walletSetBtn: 'Nastaviť',
    statusBalanceReset: (amt) => `ZOSTATOK RESETOVANÝ NA ${amt}`,
    statusBalanceSet: (amt) => `NOVÝ ZOSTATOK: ${amt}`,
    statusBalanceAdded: (add, total) => `PRIDANÉ ${add} • ZOSTATOK: ${total}`,

    // Cheat Drawer
    cheatHeader: '⚡ Naplánovať výsledok ďalšieho točenia',
    cheatHint: 'Vyberte testovací scenár nižšie a stlačte TOČIŤ pre okamžité spustenie:',
    cheatActiveNone: 'Aktívna fronta: Žiadna (Normálne RNG)',
    cheatActiveQueued: (label) => `Aktívna fronta: ${label}`,
    cheatItems: {
      FREE_SPINS_4: '⚡ 4× Scatter Dia (15 Voľných točení)',
      SUPER_SCATTER_1: '🌩️ 1× Super Scatter + 3× Scatter (100× + FS)',
      SUPER_SCATTER_2: '🌩️ 2× Super Scatter + 2× Scatter (500× + FS)',
      SUPER_SCATTER_3: '💥 3× Super Scatter + 1× Scatter (5 000× + FS)',
      SUPER_SCATTER_4: '👑 4× Super Scatter (50 000× MAX VÝHRA!)',
      ZEUS_500X: '🔥 Výhra Koruny + 100× & 500× Násobiace gule',
      MEGA_TUMBLE: '💎 3-úrovňová kaskáda + naskladané gule',
      RETRIGGER_BONUS: '✨ +5 Voľných točení Retrigger (v Bonuse)'
    },

    // Paytable Modal
    paytableTitle: 'GATES OF OLYMPUS SUPER SCATTER™ — VÝPLATNÁ TABUĽKA A PRAVIDLÁ',
    paytableNote: 'Všetky výplaty nižšie platia pri vašej aktuálnej základnej stávke',
    paytableRulesHeading: 'PRAVIDLÁ HRY A FUNKCIE',
    paytableRules: [
      '<strong>6×5 Výplaty Kdekoľvek & Kaskády (Tumble):</strong> Získajte <strong>8 alebo viac</strong> rovnakých symbolov kdekoľvek na mriežke 6×5. Výherné symboly vybuchnú, zvyšné klesnú nadol a zhora dopadnú nové symboly, kým vznikajú ďalšie výhry.',
      '<strong>Okrídlené Násobiace Gule (2×–500×):</strong> Náhodné gule (2×, 3×, 4×, 5×, 6×, 8×, 10×, 12×, 15×, 20×, 25×, 50×, 100×, 250×, 500×) padajú v základnej hre aj vo Voľných točeniach. Po skončení kaskád sa hodnoty všetkých gúľ sčítajú a vynásobia celkovú výhru točenia.',
      '<strong>Okamžité Výhry Super Scatter:</strong> Objavuje sa v základnej hre a počíta sa spolu s bežnými Scattermi Dia (spolu 4+ spúšťa 15 Voľných točení) a okamžite vypláca: <strong>1 Super Scatter = 100×</strong>, <strong>2 = 500×</strong>, <strong>3 = 5 000×</strong>, <strong>4 = 50 000× MAX VÝHRA!</strong>',
      '<strong>Voľné Točenia & Celkový Násobiteľ:</strong> 4, 5 alebo 6 Scatterov vypláca <strong>3×, 5× alebo 100×</strong> a udeľuje <strong>15 Voľných točení</strong>. Kedykoľvek počas výherného točenia padne násobiaca guľa, pripočíta sa do neresetujúceho sa <strong>Celkového násobiteľa</strong>! 3+ Scattery v bonuse pridajú <strong>+5 Voľných točení</strong>.',
      '<strong>Ante Stávka (+50%) & Nákup Bonusu:</strong> Zapnutím Ante stávky (+50% vklad; výplaty ostávajú zo základnej stávky) zdvojnásobíte šancu na bonus. Kúpte Voľné točenia za <strong>100×</strong> alebo <strong>Super Voľné točenia za 500×</strong> (minimálne gule <strong>10×</strong>). Strop výhry: <strong>50 000×</strong>.'
    ],
    symbols: {
      CROWN: 'Zlatá koruna',
      HOURGLASS: 'Presýpacie hodiny',
      RING: 'Rubínový prsteň',
      CHALICE: 'Zafírový kalich',
      GEM_RED: 'Červený rubín',
      GEM_PURPLE: 'Fialový ametyst',
      GEM_YELLOW: 'Žltý topás',
      GEM_GREEN: 'Zelený smaragd',
      GEM_BLUE: 'Modrý zafír',
      SCATTER: 'Zeus SCATTER',
      SUPER_SCATTER: 'Bleskový SUPER SCATTER',
      MULTIPLIER: 'Okrídlená násobiaca guľa'
    },
    scatterDesc: 'Objavuje sa na všetkých valcoch. 4, 5 alebo 6 Scatterov vypláca 3×, 5× alebo 100× a spúšťa 15 Voľných točení! 3+ Scattery v bonuse udeľujú +5 extra točení.',
    superScatterDesc: 'Len v základnej hre! Spolu so Scattermi spúšťa Voľné točenia a okamžite vypláca 100× (1), 500× (2), 5 000× (3) alebo 50 000× MAX VÝHRU (4)!',
    multiplierDesc: 'Padá náhodne pri točeniach a kaskádach s hodnotou 2× až 500× (10× až 500× v Super Voľných točeniach). Všetky gule sa na konci výherného točenia sčítajú!'
  }
};

export class I18n {
  constructor() {
    this.lang = this._loadLang();
  }

  _loadLang() {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      if (saved === 'en' || saved === 'sk') return saved;
    } catch (_) {}
    return 'en';
  }

  setLang(lang) {
    this.lang = lang === 'sk' ? 'sk' : 'en';
    try {
      localStorage.setItem(STORAGE_LANG_KEY, this.lang);
    } catch (_) {}
    document.documentElement.lang = this.lang;
    return this.lang;
  }

  toggle() {
    return this.setLang(this.lang === 'en' ? 'sk' : 'en');
  }

  t(key, ...args) {
    const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
    const val = dict[key] ?? TRANSLATIONS.en[key] ?? key;
    return typeof val === 'function' ? val(...args) : val;
  }

  symbolName(id) {
    const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
    return dict.symbols?.[id] || TRANSLATIONS.en.symbols?.[id] || id;
  }

  cheatLabel(key) {
    const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
    return dict.cheatItems?.[key] || TRANSLATIONS.en.cheatItems?.[key] || key;
  }

  formatEuro(val) {
    const num = Number(val || 0);
    const fixed = num.toFixed(2);
    const [intPart, decPart] = fixed.split('.');
    if (this.lang === 'sk') {
      const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      return `€${grouped},${decPart}`;
    }
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `€${grouped}.${decPart}`;
  }

  formatEuroCompact(val) {
    const num = Number(val || 0);
    if (Math.abs(num - Math.round(num)) < 0.005) {
      const sep = this.lang === 'sk' ? ' ' : ',';
      const grouped = String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
      return `€${grouped}`;
    }
    return this.formatEuro(num);
  }
}
