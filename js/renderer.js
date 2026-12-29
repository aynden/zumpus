/**
 * Gates of Olympus Super Scatter™ — PixiJS v7 WebGL + Custom GLSL + GSAP v3 Renderer
 *
 * Authentic Pragmatic Play visual architecture:
 *  1. 6×5 ornate gold-framed dark crimson cabinet (Base Game) morphing smoothly into electric
 *     royal storm-violet marble during Free Spins / Super Free Spins.
 *  2. Staggered 6-column cascade drops, scatter anticipation glow beams, and snappy tumble physics:
 *     winning 8+ clusters glow, display EUR popups, shatter into gem shards, survivors fall under
 *     gravity, and fresh symbols tumble in from above.
 *  3. Winged Multiplier Orbs (2×–500×) with high-contrast blazing multiplier typography, jagged
 *     Zeus lightning bolts arcing from Zeus on the right into every orb, and luminous orb-value
 *     projectiles flying into the win banner / Free Spins Total Multiplier.
 */

import * as PIXI from './vendor/pixi.min.mjs';
import { GAME_CONFIG, SYMBOLS, ORB_TEXTURES } from './config.js';

export class OlympusRenderer {
  constructor(canvas, audio, vfx3d = null, i18n = null) {
    this.canvas = canvas;
    this.audio = audio;
    this.vfx3d = vfx3d;
    this.i18n = i18n;

    this.width = 1140;
    this.height = 820;
    this.cols = GAME_CONFIG.COLS;
    this.rows = GAME_CONFIG.ROWS;

    this.padX = 34;
    this.padY = 30;
    this.gridW = this.width - this.padX * 2;
    this.gridH = this.height - this.padY * 2;
    this.cellW = this.gridW / this.cols;
    this.cellH = this.gridH / this.rows;

    this.app = new PIXI.Application({
      view: this.canvas,
      width: this.width,
      height: this.height,
      backgroundAlpha: 0,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: false
    });
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';

    this.root = new PIXI.Container();
    this.app.stage.addChild(this.root);

    // Layer 1: Cabinet interior panels (crimson -> storm violet) + shimmer shader
    this.backLayer = new PIXI.Container();
    this.root.addChild(this.backLayer);

    // Layer 2: Anticipation column glow beams (behind symbols)
    this.anticipationLayer = new PIXI.Container();
    this.root.addChild(this.anticipationLayer);

    // Layer 3: Clipped 6×5 symbols container
    this.reelsLayer = new PIXI.Container();
    this.root.addChild(this.reelsLayer);

    this.reelsMask = new PIXI.Graphics();
    this.reelsMask.beginFill(0xffffff);
    this.reelsMask.drawRoundedRect(this.padX, this.padY, this.gridW, this.gridH, 10);
    this.reelsMask.endFill();
    this.root.addChild(this.reelsMask);
    this.reelsLayer.mask = this.reelsMask;

    // Layer 4: Ornate sculpted golden cabinet frame & corner horns
    this.frameLayer = new PIXI.Container();
    this.root.addChild(this.frameLayer);

    // Layer 5: Unclipped breakout VFX (lightning bolts, shattering shards, flying orb values, win popups)
    this.fxLayer = new PIXI.Container();
    this.root.addChild(this.fxLayer);

    this.lightningGfx = new PIXI.Graphics();
    this.fxLayer.addChild(this.lightningGfx);

    this.textures = {};
    this.grid = null;
    this.cellNodes = Array.from({ length: this.cols }, () => new Array(this.rows).fill(null));
    this.anticipationBeams = [];
    this.baseColsGfx = [];
    this.bonusColsGfx = [];

    this.isFreeSpins = false;
    this.bonusMix = 0;

    this.particles = [];
    this.floatingPopups = [];
    this.activeLightning = [];
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.elapsed = 0;

    this.stageShimmerFilter = null;
  }

  cellCenterX(col) {
    return this.padX + col * this.cellW + this.cellW * 0.5;
  }

  cellCenterY(row) {
    return this.padY + row * this.cellH + this.cellH * 0.5;
  }

  _toScreenNorm(px, py) {
    if (this.vfx3d) {
      return this.vfx3d.canvasCoordsToScreenNorm(this.canvas, px, py, this.width, this.height);
    }
    return { nx: px / this.width, ny: py / this.height };
  }

  setFreeSpinsMode(active) {
    this.isFreeSpins = Boolean(active);
    if (this.vfx3d) this.vfx3d.setFreeSpinsMode(active);
  }

  _initShaders() {
    const frag = `
      varying vec2 vTextureCoord;
      uniform sampler2D uSampler;
      uniform float uTime;
      uniform float uBonusMix;

      void main(void) {
        vec4 base = texture2D(uSampler, vTextureCoord);
        float beam = pow(max(0.0, sin(vTextureCoord.x * 5.0 + vTextureCoord.y * 1.4 - uTime * 0.55)), 3.0);
        vec3 warmGold = vec3(1.0, 0.78, 0.35) * beam * 0.08;
        vec3 electricStorm = vec3(0.32, 0.78, 1.0) * beam * 0.14;
        vec3 glow = mix(warmGold, electricStorm, uBonusMix);
        gl_FragColor = vec4(base.rgb + glow * base.a, base.a);
      }
    `;
    try {
      this.stageShimmerFilter = new PIXI.Filter(undefined, frag, { uTime: 0, uBonusMix: 0 });
    } catch (err) {
      console.warn('Shimmer filter fallback:', err);
    }
  }

  async loadAssets() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const toLoad = [];
    for (const sym of Object.values(SYMBOLS)) {
      if (sym.image && sym.id !== 'MULTIPLIER') {
        toLoad.push({ key: sym.id, url: sym.image });
      }
    }
    for (const [orbKey, url] of Object.entries(ORB_TEXTURES)) {
      toLoad.push({ key: orbKey, url });
    }

    await Promise.all(
      toLoad.map(
        item =>
          new Promise(resolve => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              this.textures[item.key] = PIXI.Texture.from(img);
              resolve();
            };
            img.onerror = () => {
              console.warn('Failed to load texture:', item.url);
              resolve();
            };
            img.src = item.url;
          })
      )
    );

    this._generateSparkTexture();
    this._initShaders();
    this._buildOlympusCabinet();
  }

  _generateSparkTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,230,120,0.88)');
    g.addColorStop(1, 'rgba(255,160,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 30, 0, Math.PI * 2);
    ctx.fill();
    this.textures.SPARK = PIXI.Texture.from(c);
  }

  _buildOlympusCabinet() {
    const drawBoltWatermark = (gfx, cx, cy, scale, color, alpha) => {
      gfx.beginFill(color, alpha);
      gfx.moveTo(cx + 10 * scale, cy - 42 * scale);
      gfx.lineTo(cx - 20 * scale, cy + 4 * scale);
      gfx.lineTo(cx - 2 * scale, cy + 4 * scale);
      gfx.lineTo(cx - 12 * scale, cy + 44 * scale);
      gfx.lineTo(cx + 22 * scale, cy - 6 * scale);
      gfx.lineTo(cx + 3 * scale, cy - 6 * scale);
      gfx.closePath();
      gfx.endFill();
    };

    // 1. Interior velvet crimson (Base) & deep storm indigo (Free Spins) panels with lightning watermarks
    for (let c = 0; c < this.cols; c++) {
      const rx = this.padX + c * this.cellW;
      const cx = rx + this.cellW * 0.5;

      const baseCol = new PIXI.Graphics();
      baseCol.beginFill(c % 2 === 0 ? 0x570a0f : 0x4b070c, 0.98);
      baseCol.drawRect(rx, this.padY, this.cellW, this.gridH);
      baseCol.endFill();
      // Authentic subtle diagonal lightning-bolt watermarks inside each crimson reel column
      for (let r = 0; r < 4; r++) {
        const wy = this.padY + 92 + r * 185 + (c % 2 === 0 ? 0 : 42);
        drawBoltWatermark(baseCol, cx, wy, 1.35, 0x2d0306, 0.34);
      }
      this.backLayer.addChild(baseCol);
      this.baseColsGfx.push(baseCol);

      const bonusCol = new PIXI.Graphics();
      bonusCol.beginFill(c % 2 === 0 ? 0x260c4b : 0x1e083d, 0.98);
      bonusCol.drawRect(rx, this.padY, this.cellW, this.gridH);
      bonusCol.endFill();
      for (let r = 0; r < 4; r++) {
        const wy = this.padY + 92 + r * 185 + (c % 2 === 0 ? 0 : 42);
        drawBoltWatermark(bonusCol, cx, wy, 1.35, 0x56c8ff, 0.14);
      }
      bonusCol.alpha = 0;
      this.backLayer.addChild(bonusCol);
      this.bonusColsGfx.push(bonusCol);

      // Anticipation glow beam per column
      const beam = new PIXI.Graphics();
      beam.beginFill(0xffe166, 0.24);
      beam.drawRect(rx + 2, this.padY, this.cellW - 4, this.gridH);
      beam.endFill();
      beam.lineStyle(4, 0x56e8ff, 0.88);
      beam.drawRect(rx + 3, this.padY + 2, this.cellW - 6, this.gridH - 4);
      beam.alpha = 0;
      this.anticipationLayer.addChild(beam);
      this.anticipationBeams.push(beam);
    }

    // Inner top & bottom cabinet recess vignette for authentic temple depth
    const innerShadow = new PIXI.Graphics();
    innerShadow.beginFill(0x0d0204, 0.42);
    innerShadow.drawRect(this.padX, this.padY, this.gridW, 24);
    innerShadow.drawRect(this.padX, this.padY + this.gridH - 26, this.gridW, 26);
    innerShadow.endFill();
    this.backLayer.addChild(innerShadow);

    if (this.stageShimmerFilter) {
      this.backLayer.filters = [this.stageShimmerFilter];
    }

    // 2. Razor-sharp golden vertical dividers between the 6 columns
    const dividers = new PIXI.Graphics();
    for (let c = 1; c < this.cols; c++) {
      const dx = this.padX + c * this.cellW;
      dividers.lineStyle(3, 0x240406, 0.72);
      dividers.moveTo(dx, this.padY + 4);
      dividers.lineTo(dx, this.padY + this.gridH - 4);
      dividers.lineStyle(1.4, 0xefc050, 0.78);
      dividers.moveTo(dx, this.padY + 4);
      dividers.lineTo(dx, this.padY + this.gridH - 4);
    }
    this.frameLayer.addChild(dividers);

    // 3. Sculpted 24K golden Olympian outer frame with sleek horned corner spears
    const frame = new PIXI.Graphics();
    // Outer deep bronze shadow outline
    frame.lineStyle(18, 0x472102, 1);
    frame.drawRoundedRect(this.padX - 6, this.padY - 6, this.gridW + 12, this.gridH + 12, 12);
    // Main gleaming 24K gold bar
    frame.lineStyle(12, 0xe2a224, 1);
    frame.drawRoundedRect(this.padX - 6, this.padY - 6, this.gridW + 12, this.gridH + 12, 12);
    // Bright metallic gold specular ridge
    frame.lineStyle(3.5, 0xfff5b8, 0.96);
    frame.drawRoundedRect(this.padX - 7, this.padY - 7, this.gridW + 14, this.gridH + 14, 13);
    // Inner dark gold recessed lip
    frame.lineStyle(2.5, 0x5d2804, 0.95);
    frame.drawRoundedRect(this.padX + 1, this.padY + 1, this.gridW - 2, this.gridH - 2, 8);

    // Sculpted spear-horn corner ornaments (top-left, top-right, bottom-left, bottom-right)
    const drawCornerWing = (x, y, sx, sy) => {
      frame.lineStyle(3, 0x472102, 1);
      frame.beginFill(0xf7bd36, 1);
      frame.moveTo(x - sx * 16, y - sy * 16);
      frame.lineTo(x + sx * 58, y - sy * 4);
      frame.lineTo(x + sx * 24, y + sy * 13);
      frame.lineTo(x + sx * 9, y + sy * 50);
      frame.lineTo(x - sx * 10, y + sy * 22);
      frame.closePath();
      frame.endFill();

      frame.lineStyle(2.2, 0xfff8c8, 0.96);
      frame.moveTo(x - sx * 7, y - sy * 7);
      frame.lineTo(x + sx * 42, y - sy * 1);
      frame.moveTo(x - sx * 7, y - sy * 7);
      frame.lineTo(x + sx * 4, y + sy * 36);
    };

    drawCornerWing(this.padX - 6, this.padY - 6, 1, 1);
    drawCornerWing(this.padX + this.gridW + 6, this.padY - 6, -1, 1);
    drawCornerWing(this.padX - 6, this.padY + this.gridH + 6, 1, -1);
    drawCornerWing(this.padX + this.gridW + 6, this.padY + this.gridH + 6, -1, -1);

    this.frameLayer.addChild(frame);
  }

  /**
   * Builds a single PixiJS symbol display node (regular symbol, Zeus Scatter, Super Scatter, or Winged Multiplier Orb)
   */
  _createCellNode(cell) {
    const container = new PIXI.Container();
    container._cell = cell;

    // Grounded soft dark shadow underneath each symbol for crisp 3D polish off the crimson velvet
    const dropShadow = new PIXI.Graphics();
    dropShadow.beginFill(0x160204, 0.42);
    dropShadow.drawEllipse(0, this.cellH * 0.24, this.cellW * 0.34, this.cellH * 0.16);
    dropShadow.endFill();
    container.addChild(dropShadow);

    // Subtle win highlight aura (hidden until winning)
    const winAura = new PIXI.Graphics();
    const auraColor = cell.id === 'SUPER_SCATTER' ? 0x4be8ff : 0xffdf5e;
    winAura.beginFill(auraColor, 0.30);
    winAura.drawRoundedRect(-this.cellW * 0.46, -this.cellH * 0.46, this.cellW * 0.92, this.cellH * 0.92, 14);
    winAura.endFill();
    winAura.lineStyle(4, auraColor, 0.96);
    winAura.drawRoundedRect(-this.cellW * 0.46, -this.cellH * 0.46, this.cellW * 0.92, this.cellH * 0.92, 14);
    winAura.alpha = 0;
    container.addChild(winAura);
    container._winAura = winAura;

    let tex = null;
    if (cell.id === 'MULTIPLIER') {
      const tierKey = cell.orbTier?.key || 'ORB_GREEN';
      tex = this.textures[tierKey] || this.textures.ORB_RED;
    } else {
      tex = this.textures[cell.id];
    }

    const maxW = this.cellW * (cell.id === 'MULTIPLIER' ? 0.97 : 0.93);
    const maxH = this.cellH * (cell.id === 'MULTIPLIER' ? 0.97 : 0.93);

    if (tex) {
      const sprite = new PIXI.Sprite(tex);
      sprite.anchor.set(0.5);
      const sc = Math.min(maxW / tex.width, maxH / tex.height);
      sprite.scale.set(sc);
      container.addChild(sprite);
      container._sprite = sprite;
    }

    // Dynamic blazing multiplier typography overlaid right over the Winged Orb core!
    if (cell.id === 'MULTIPLIER' && cell.orbValue) {
      const valStr = `${cell.orbValue}x`;
      const fontSize = cell.orbValue >= 100 ? 35 : cell.orbValue >= 10 ? 39 : 44;
      const textStyle = new PIXI.TextStyle({
        fontFamily: '"Cinzel", "Rubik", "Arial Black", serif',
        fontSize,
        fontWeight: '900',
        fill: ['#ffffff', '#fff29c', '#ffae19'],
        fillGradientType: 0,
        stroke: '#240702',
        strokeThickness: 7,
        dropShadow: true,
        dropShadowColor: cell.orbValue >= 100 ? '#ff3b30' : '#000000',
        dropShadowBlur: 8,
        dropShadowDistance: 2
      });
      const label = new PIXI.Text(valStr, textStyle);
      label.anchor.set(0.5);
      label.y = 4;
      container.addChild(label);
      container._orbLabel = label;
    }

    // Electric halo pulse marker for Super Scatters
    if (cell.id === 'SUPER_SCATTER') {
      const ring = new PIXI.Graphics();
      ring.lineStyle(3.5, 0x56ecff, 0.9);
      ring.drawCircle(0, 0, Math.min(this.cellW, this.cellH) * 0.45);
      container.addChildAt(ring, 0);
      container._superRing = ring;
    }

    return container;
  }

  /**
   * Immediately renders a static 6×5 grid (initial load)
   */
  setGrid(grid) {
    this.grid = grid;
    this.reelsLayer.removeChildren();
    this.cellNodes = Array.from({ length: this.cols }, () => new Array(this.rows).fill(null));

    for (let c = 0; c < this.cols; c++) {
      for (let r = 0; r < this.rows; r++) {
        const node = this._createCellNode(grid[c][r]);
        node.x = this.cellCenterX(c);
        node.y = this.cellCenterY(r);
        this.reelsLayer.addChild(node);
        this.cellNodes[c][r] = node;
      }
    }
  }

  /**
   * Animates clearing the previous grid and dropping the new 6×5 grid column by column.
   * Fires Zeus's dramatic plasma lightning throw ONLY on newly landed Multiplier Orbs (matching the real game!).
   */
  async animateSpinDrop(initialGrid, { speedFactor = 1.5, turbo = false, zeusPreSpinOrbs = [], onZeusPreSpin = null } = {}) {
    const speed = speedFactor ?? (turbo ? 0.50 : 1.5);
    const isFast = speed <= 0.6;

    // 1. Drop old symbols swiftly out through bottom
    const exitPromises = [];
    for (let c = 0; c < this.cols; c++) {
      for (let r = 0; r < this.rows; r++) {
        const oldNode = this.cellNodes[c][r];
        if (!oldNode) continue;
        // Detach from cellNodes immediately so the PIXI ticker never animates a node once destroyed
        this.cellNodes[c][r] = null;
        window.gsap.killTweensOf(oldNode);
        if (oldNode.scale) window.gsap.killTweensOf(oldNode.scale);
        exitPromises.push(
          new Promise(resolve => {
            window.gsap.to(oldNode, {
              y: oldNode.y + this.gridH + 140,
              duration: 0.21 * speed,
              delay: c * 0.026 * speed,
              ease: 'power2.in',
              onComplete: () => {
                if (!oldNode.destroyed) {
                  oldNode.destroy({ children: true });
                }
                resolve();
              }
            });
          })
        );
      }
    }
    await Promise.all(exitPromises);

    this.reelsLayer.removeChildren();
    this.grid = initialGrid;
    this.cellNodes = Array.from({ length: this.cols }, () => new Array(this.rows).fill(null));

    // 1.5. Zeus Pre-Spin Blessing: if Zeus decides to place multiplier orb(s) BEFORE the spin starts,
    // he raises his hand, speaks, and blasts them onto the empty board before the reels cascade around them!
    const preSpinKeys = new Set();
    if (zeusPreSpinOrbs && zeusPreSpinOrbs.length > 0) {
      for (const orb of zeusPreSpinOrbs) {
        preSpinKeys.add(`${orb.col},${orb.row}`);
      }
      if (onZeusPreSpin) onZeusPreSpin(zeusPreSpinOrbs);
      await this.spawnZeusPreSpinOrbs(initialGrid, zeusPreSpinOrbs, { speedFactor: speed });
    }

    // 2. Cascade new 6 columns in from above with smooth weighty marble settle & Scatter Anticipation
    let scattersSeen = 0;
    let riserStarted = false;

    for (let c = 0; c < this.cols; c++) {
      const anticipateThisCol = scattersSeen >= 3 && !isFast;
      if (anticipateThisCol) {
        if (!riserStarted) {
          riserStarted = true;
          this.audio?.startAnticipationRiser();
        }
        window.gsap.to(this.anticipationBeams[c], { alpha: 1, duration: 0.18 });
      }

      const colPromises = [];
      let colHasScatter = false;
      let colHasSuper = false;
      let colMaxOrb = 0;

      for (let r = this.rows - 1; r >= 0; r--) {
        // Skip slots already blessed & occupied by Zeus's pre-spin multiplier orbs
        if (preSpinKeys.has(`${c},${r}`)) continue;

        const cell = initialGrid[c][r];
        const node = this._createCellNode(cell);
        const targetX = this.cellCenterX(c);
        const targetY = this.cellCenterY(r);
        node.x = targetX;
        node.y = targetY - this.gridH - 110 - (this.rows - 1 - r) * 26;
        this.reelsLayer.addChild(node);
        this.cellNodes[c][r] = node;

        if (cell.id === 'SCATTER') colHasScatter = true;
        if (cell.id === 'SUPER_SCATTER') colHasSuper = true;
        if (cell.id === 'MULTIPLIER' && cell.orbValue > colMaxOrb) {
          colMaxOrb = cell.orbValue;
        }

        const fallDur = (anticipateThisCol ? 0.42 : 0.25) * speed;
        const rowDelay = (this.rows - 1 - r) * 0.022 * speed;

        colPromises.push(
          new Promise(resolve => {
            const tl = window.gsap.timeline({ delay: rowDelay, onComplete: resolve });
            tl.to(node, { y: targetY + 7, duration: fallDur, ease: 'power3.in' })
              .to(node, { y: targetY, duration: 0.085 * speed, ease: 'sine.out' });
          })
        );
      }

      if (anticipateThisCol) {
        await Promise.all(colPromises);
        window.gsap.to(this.anticipationBeams[c], { alpha: 0, duration: 0.24 });
      } else {
        await new Promise(r => setTimeout(r, Math.round(92 * speed)));
      }

      if (colHasScatter || colHasSuper) scattersSeen++;

      this.audio?.playReelDrop(c, {
        hasScatter: colHasScatter,
        hasSuperScatter: colHasSuper,
        scatterCount: scattersSeen,
        orbValue: colMaxOrb
      });

      if (colHasSuper) {
        const sRow = initialGrid[c].findIndex(x => x.id === 'SUPER_SCATTER');
        if (sRow >= 0) {
          this.triggerShake(11, 0.28);
          this._spawnBurst(this.cellCenterX(c), this.cellCenterY(sRow), 0x4be8ff, 26);
        }
      } else if (colHasScatter) {
        const sRow = initialGrid[c].findIndex(x => x.id === 'SCATTER');
        if (sRow >= 0) {
          const shakeAmp = Math.min(9, 3 + scattersSeen * 1.5);
          this.triggerShake(shakeAmp, 0.20);
          this._spawnBurst(this.cellCenterX(c), this.cellCenterY(sRow), 0xffd740, 12 + scattersSeen * 4);
        }
      }

      if (c === this.cols - 1 && !anticipateThisCol) {
        await Promise.all(colPromises);
      }
    }

    if (riserStarted) {
      this.audio?.stopAnticipationRiser();
    }
    this.anticipationBeams.forEach(b => (b.alpha = 0));
  }

  /**
   * Zeus Pre-Spin Orb Summon:
   * Fires twin crackling lightning bolts + plasma meteor from Zeus's hand onto the empty grid,
   * materializing each Winged Multiplier Orb in place BEFORE the spin reels drop around them!
   */
  async spawnZeusPreSpinOrbs(initialGrid, preSpinOrbs, { speedFactor = 1.5 } = {}) {
    if (!preSpinOrbs || preSpinOrbs.length === 0) return;
    const speed = Math.min(1.25, Math.max(0.48, speedFactor));
    const zeusOriginX = this.width + 72;
    const zeusOriginY = this.height * 0.35;

    for (let i = 0; i < preSpinOrbs.length; i++) {
      const orb = preSpinOrbs[i];
      const cell = initialGrid[orb.col]?.[orb.row];
      if (!cell) continue;

      const tx = this.cellCenterX(orb.col);
      const ty = this.cellCenterY(orb.row);
      const colorHex = orb.value >= 50 ? 0xffd740 : 0x56ecff;

      // Twin crackling lightning bolts + plasma meteor comet from Zeus
      this.spawnLightningBolt(zeusOriginX, zeusOriginY, tx, ty, colorHex, 0.44 * speed);
      this.spawnLightningBolt(zeusOriginX, zeusOriginY + 12, tx, ty, 0xffffff, 0.28 * speed);

      const comet = new PIXI.Graphics();
      comet.beginFill(0xffffff, 0.95);
      comet.drawCircle(0, 0, 14);
      comet.endFill();
      comet.beginFill(colorHex, 0.55);
      comet.drawCircle(0, 0, 28);
      comet.endFill();
      comet.x = zeusOriginX - 24;
      comet.y = zeusOriginY;
      this.fxLayer.addChild(comet);

      await new Promise(resolve => {
        window.gsap.to(comet, {
          x: tx,
          y: ty,
          duration: 0.20 * speed,
          ease: 'power2.in',
          onComplete: () => {
            comet.destroy();
            resolve();
          }
        });
      });

      // Shockwave impact + materialize Winged Multiplier Orb right on the board
      const ring = new PIXI.Graphics();
      ring.lineStyle(5, colorHex, 0.95);
      ring.drawCircle(0, 0, 18);
      ring.x = tx;
      ring.y = ty;
      this.fxLayer.addChild(ring);
      window.gsap.to(ring.scale, { x: 4.8, y: 4.8, duration: 0.36 * speed, ease: 'power2.out' });
      window.gsap.to(ring, { alpha: 0, duration: 0.36 * speed, ease: 'power2.out', onComplete: () => ring.destroy() });

      this._spawnBurst(tx, ty, orb.tier?.color || colorHex, 24);
      this.triggerShake(orb.value >= 50 ? 11 : 6, 0.22);
      this.audio?.playZeusLightning(orb.value);

      if (this.vfx3d) {
        const norm = this._toScreenNorm(tx, ty);
        this.vfx3d.spawnShockwave(norm.nx, norm.ny, orb.tier?.color || 0x56e4ff, orb.value >= 50 ? 3.8 : 2.6);
        if (orb.value >= 25) {
          this.vfx3d.burstBolts(norm.nx, norm.ny, 6, 1.05);
        }
      }

      const node = this._createCellNode(cell);
      node.x = tx;
      node.y = ty;
      this.reelsLayer.addChild(node);
      this.cellNodes[orb.col][orb.row] = node;

      window.gsap.fromTo(
        node.scale,
        { x: 0.12, y: 0.12 },
        { x: 1, y: 1, duration: 0.38 * speed, ease: 'elastic.out(1, 0.5)' }
      );

      if (i < preSpinOrbs.length - 1) {
        await new Promise(r => setTimeout(r, 120 * speed));
      }
    }

    // Brief dramatic beat so the player sees Zeus's orbs glowing on the board before the reels cascade in
    await new Promise(r => setTimeout(r, 180 * speed));
  }

  /**
   * Dramatic Zeus Plasma Lightning Throw animation (modeled on real Gates of Olympus):
   * Fires a blazing cyan/gold plasma meteor + twin jagged lightning bolts from Zeus's raised hand
   * straight into each NEWLY landed Multiplier Orb, erupting with an expanding shockwave ring!
   */
  async fireZeusOrbThrow(newOrbs, { speedFactor = 1.5 } = {}) {
    if (!newOrbs || newOrbs.length === 0) return;
    const speed = Math.min(1.35, Math.max(0.48, speedFactor));
    const zeusOriginX = this.width + 72;
    const zeusOriginY = this.height * 0.35;

    for (let i = 0; i < newOrbs.length; i++) {
      const orb = newOrbs[i];
      const tx = this.cellCenterX(orb.col);
      const ty = this.cellCenterY(orb.row);
      const colorHex = orb.value >= 50 ? 0xffd740 : 0x56ecff;

      // 1. Twin jagged crackling plasma lightning arcs from Zeus's raised hand
      this.spawnLightningBolt(zeusOriginX, zeusOriginY, tx, ty, colorHex, 0.44 * speed);
      this.spawnLightningBolt(zeusOriginX, zeusOriginY + 12, tx, ty, 0xffffff, 0.28 * speed);

      // 2. Blazing energy meteor comet arcing from Zeus's hand directly onto the orb
      const comet = new PIXI.Graphics();
      comet.beginFill(0xffffff, 0.95);
      comet.drawCircle(0, 0, 14);
      comet.endFill();
      comet.beginFill(colorHex, 0.55);
      comet.drawCircle(0, 0, 28);
      comet.endFill();
      comet.x = zeusOriginX - 24;
      comet.y = zeusOriginY;
      this.fxLayer.addChild(comet);

      await new Promise(resolve => {
        window.gsap.to(comet, {
          x: tx,
          y: ty,
          duration: 0.20 * speed,
          ease: 'power2.in',
          onComplete: () => {
            comet.destroy();
            resolve();
          }
        });
      });

      // 3. Impact explosion: expanding plasma shockwave ring + orb ignition pop + 3D thunder shockwave
      const ring = new PIXI.Graphics();
      ring.lineStyle(5, colorHex, 0.95);
      ring.drawCircle(0, 0, 18);
      ring.x = tx;
      ring.y = ty;
      this.fxLayer.addChild(ring);
      window.gsap.to(ring.scale, { x: 4.8, y: 4.8, duration: 0.36 * speed, ease: 'power2.out' });
      window.gsap.to(ring, { alpha: 0, duration: 0.36 * speed, ease: 'power2.out', onComplete: () => ring.destroy() });

      this._spawnBurst(tx, ty, orb.tier?.color || colorHex, 24);
      this.triggerShake(orb.value >= 50 ? 11 : 6, 0.22);
      this.audio?.playZeusLightning(orb.value);

      if (this.vfx3d) {
        const norm = this._toScreenNorm(tx, ty);
        this.vfx3d.spawnShockwave(norm.nx, norm.ny, orb.tier?.color || 0x56e4ff, orb.value >= 50 ? 3.8 : 2.6);
        if (orb.value >= 25) {
          this.vfx3d.burstBolts(norm.nx, norm.ny, 6, 1.05);
        }
      }

      const node = this.cellNodes[orb.col]?.[orb.row];
      if (node) {
        window.gsap.fromTo(
          node.scale,
          { x: 1.42, y: 1.42 },
          { x: 1, y: 1, duration: 0.34 * speed, ease: 'elastic.out(1, 0.5)' }
        );
      }

      if (i < newOrbs.length - 1) {
        await new Promise(r => setTimeout(r, 120 * speed));
      }
    }

    await new Promise(r => setTimeout(r, 140 * speed));
  }

  /**
   * Animates a single Tumble step:
   *  1. Highlight winning 8+ clusters + floating EUR popups + live Tumble History callback
   *  2. Shatter winning symbols into sparkling colored shards
   *  3. Gravity-drop surviving symbols & orbs (WITHOUT re-zapping existing orbs!)
   *  4. Cascade fresh symbols from top & fire Zeus's throw ONLY on brand-new Multiplier Orbs!
   */
  async animateTumbleStep(step, { speedFactor = 1.5, turbo = false, onClusterWin = null, onNewOrbs = null } = {}) {
    const speed = speedFactor ?? (turbo ? 0.55 : 1.5);

    // 1. Pulse winning clusters & show per-cluster EUR popup
    this.audio?.playTumbleWin(step.stepIndex);
    const winningNodes = [];

    for (const cluster of step.clusters) {
      if (onClusterWin) onClusterWin(cluster);

      let sumX = 0;
      let sumY = 0;
      for (const pos of cluster.positions) {
        const node = this.cellNodes[pos.col]?.[pos.row];
        if (node) {
          winningNodes.push({ node, col: pos.col, row: pos.row, color: SYMBOLS[cluster.symbolId]?.color || '#ffd740' });
          if (node._winAura) node._winAura.alpha = 1;
          window.gsap.to(node.scale, {
            x: 1.15,
            y: 1.15,
            duration: 0.19 * speed,
            yoyo: true,
            repeat: 1,
            ease: 'sine.inOut'
          });
        }
        sumX += this.cellCenterX(pos.col);
        sumY += this.cellCenterY(pos.row);
      }

      const cx = sumX / cluster.positions.length;
      const cy = sumY / cluster.positions.length;
      const labelText = this.i18n ? this.i18n.formatEuro(cluster.payout) : `€${cluster.payout.toFixed(2)}`;
      this.spawnFloatingPopup(cx, cy, labelText, '#ffe875', 34);
    }

    await new Promise(r => setTimeout(r, 420 * speed));

    // 2. Shatter winning cells into colored gem shards + 3D gold sparks
    const explodePromises = winningNodes.map(({ node, col, row, color }) => {
      const px = this.cellCenterX(col);
      const py = this.cellCenterY(row);
      const colorNum = parseInt(color.replace('#', ''), 16) || 0xffd740;
      this._spawnBurst(px, py, colorNum, 10);
      if (this.vfx3d && Math.random() < 0.35) {
        const norm = this._toScreenNorm(px, py);
        this.vfx3d.burstSparks(norm.nx, norm.ny, 4, 0.7);
      }

      this.cellNodes[col][row] = null;
      return new Promise(resolve => {
        window.gsap.to(node, {
          alpha: 0,
          duration: 0.22 * speed,
          ease: 'power2.in',
          onComplete: () => {
            window.gsap.killTweensOf(node);
            if (node.scale) window.gsap.killTweensOf(node.scale);
            if (!node.destroyed) {
              node.destroy({ children: true });
            }
            resolve();
          }
        });
        window.gsap.to(node.scale, {
          x: 1.38,
          y: 1.38,
          duration: 0.22 * speed,
          ease: 'power2.out'
        });
      });
    });

    await Promise.all(explodePromises);

    // 3. Reconstruct cellNodes via gravity moves + top spawns
    const nextNodes = Array.from({ length: this.cols }, () => new Array(this.rows).fill(null));
    const dropPromises = [];
    const newlySpawnedOrbs = [];

    for (const colDrop of step.columnDrops) {
      const c = colDrop.col;

      // Move surviving nodes smoothly downward (existing orbs keep their node & are NOT re-zapped!)
      for (const mv of colDrop.moves) {
        const survivingNode = this.cellNodes[c][mv.fromRow];
        if (!survivingNode) continue;
        nextNodes[c][mv.toRow] = survivingNode;
        const targetY = this.cellCenterY(mv.toRow);
        if (mv.fromRow !== mv.toRow) {
          dropPromises.push(
            new Promise(resolve => {
              const tl = window.gsap.timeline({ onComplete: resolve });
              tl.to(survivingNode, {
                y: targetY + 5,
                duration: (0.20 + (mv.toRow - mv.fromRow) * 0.035) * speed,
                ease: 'power3.in'
              }).to(survivingNode, {
                y: targetY,
                duration: 0.075 * speed,
                ease: 'sine.out'
              });
            })
          );
        }
      }

      // Drop fresh newly spawned symbols from above
      for (const sp of colDrop.spawns) {
        const node = this._createCellNode(sp.cell);
        const targetY = this.cellCenterY(sp.toRow);
        node.x = this.cellCenterX(c);
        node.y = this.padY - (sp.spawnOrder + 1) * this.cellH - 35;
        this.reelsLayer.addChild(node);
        nextNodes[c][sp.toRow] = node;

        if (sp.cell.id === 'MULTIPLIER') {
          newlySpawnedOrbs.push({
            col: c,
            row: sp.toRow,
            value: sp.cell.orbValue,
            uid: sp.cell.uid,
            tier: sp.cell.orbTier
          });
        }

        dropPromises.push(
          new Promise(resolve => {
            const tl = window.gsap.timeline({ delay: c * 0.022 * speed, onComplete: resolve });
            tl.to(node, {
              y: targetY + 6,
              duration: (0.26 + sp.spawnOrder * 0.04) * speed,
              ease: 'power3.in'
            }).to(node, {
              y: targetY,
              duration: 0.08 * speed,
              ease: 'sine.out'
            });
          })
        );
      }
    }

    this.cellNodes = nextNodes;
    this.grid = step.gridAfter;

    await Promise.all(dropPromises);
    // Marble refill thud (without duplicating lightning SFX here)
    this.audio?.playTumbleRefill(0);

    // Fire Zeus's lightning throw ONLY on brand-new orbs that just dropped in this tumble!
    // (Zeus fires ALL orbs - new and existing - at the end of the tumble sequence.)
  }

  /**
   * Winged Multiplier Orb Value Collection at the end of a winning tumble sequence:
   * Orbs were ALREADY fired up by Zeus when they landed — so here they pulse cleanly and launch
   * their glowing multiplier values into the top win banner (or left Ionic Total Multiplier plaque)
   * WITHOUT re-zapping existing orbs again!
   */
  async animateMultiplierCollection(finalOrbs, { isFreeSpins = false, speedFactor = 1.5, turbo = false, onOrbCollected = null, onZeusFire = null } = {}) {
    if (!finalOrbs || finalOrbs.length === 0) return;
    const speed = Math.min(1.35, Math.max(0.48, speedFactor ?? (turbo ? 0.55 : 1.35)));

    // 0. Zeus hurls lightning at EVERY orb on the board (including ones from earlier tumbles)
    if (onZeusFire) onZeusFire(finalOrbs);
    await this.fireZeusOrbThrow(finalOrbs, { speedFactor: speed });

    // 1. Brief golden pulse on every orb on the grid (no redundant lightning re-zap!)
    for (const orb of finalOrbs) {
      const node = this.cellNodes[orb.col]?.[orb.row];
      if (node) {
        window.gsap.to(node.scale, {
          x: 1.24,
          y: 1.24,
          duration: 0.16 * speed,
          yoyo: true,
          repeat: 1,
          ease: 'sine.inOut'
        });
      }
    }

    await new Promise(r => setTimeout(r, 180 * speed));

    // 2. Fly glowing orb-value badges up to the top win banner (or left Total Multiplier in Free Spins)
    const destX = isFreeSpins ? 45 : this.width * 0.5;
    const destY = isFreeSpins ? 185 : 22;

    const flyPromises = finalOrbs.map((orb, idx) => {
      return new Promise(resolve => {
        const sx = this.cellCenterX(orb.col);
        const sy = this.cellCenterY(orb.row);

        const badge = new PIXI.Text(`${orb.value}×`, new PIXI.TextStyle({
          fontFamily: '"Cinzel", "Rubik", "Arial Black", serif',
          fontSize: 44,
          fontWeight: '900',
          fill: ['#ffffff', '#fff08a', '#ff9f1a'],
          stroke: '#2b0603',
          strokeThickness: 8,
          dropShadow: true,
          dropShadowColor: '#56e8ff',
          dropShadowBlur: 12
        }));
        badge.anchor.set(0.5);
        badge.x = sx;
        badge.y = sy;
        this.fxLayer.addChild(badge);

        window.gsap.to(badge, {
          x: destX,
          y: destY,
          duration: 0.44 * speed,
          delay: idx * 0.10 * speed,
          ease: 'power2.inOut',
          onComplete: () => {
            this._spawnBurst(destX, destY, 0xffe46b, 18);
            this.audio?.playOrbImpact(orb.value);
            if (onOrbCollected) onOrbCollected(orb.value);
            badge.destroy();
            resolve();
          }
        });
        window.gsap.to(badge.scale, {
          x: 1.35,
          y: 1.35,
          duration: 0.22 * speed,
          delay: idx * 0.08 * speed,
          yoyo: true,
          repeat: 1
        });
      });
    });

    await Promise.all(flyPromises);
    this.triggerShake(10, 0.28);
  }

  /**
   * Dramatic Scatter / Super Scatter Trigger Celebration on the Reels
   */
  async animateScatterTrigger(positions, { hasSuperScatter = false, turbo = false } = {}) {
    const speed = turbo ? 0.55 : 1.0;
    const zeusOriginX = this.width + 65;
    const zeusOriginY = this.height * 0.40;

    for (const pos of positions) {
      const tx = this.cellCenterX(pos.col);
      const ty = this.cellCenterY(pos.row);
      const isSuper = pos.cell?.id === 'SUPER_SCATTER';

      this.spawnLightningBolt(zeusOriginX, zeusOriginY, tx, ty, isSuper ? 0x4be8ff : 0xffdf66, 0.55 * speed);
      this._spawnBurst(tx, ty, isSuper ? 0x4be8ff : 0xffd740, isSuper ? 32 : 20);

      const node = this.cellNodes[pos.col]?.[pos.row];
      if (node) {
        if (node._winAura) node._winAura.alpha = 1;
        window.gsap.to(node.scale, {
          x: 1.28,
          y: 1.28,
          duration: 0.28 * speed,
          yoyo: true,
          repeat: 2,
          ease: 'sine.inOut'
        });
      }

      if (this.vfx3d) {
        const norm = this._toScreenNorm(tx, ty);
        this.vfx3d.spawnShockwave(norm.nx, norm.ny, isSuper ? 0x4be8ff : 0xffd740, isSuper ? 4.5 : 3.2);
        if (isSuper) {
          this.vfx3d.burstBolts(norm.nx, norm.ny, 10, 1.2);
        }
      }
    }

    this.triggerShake(hasSuperScatter ? 16 : 10, 0.45);
    await new Promise(r => setTimeout(r, (hasSuperScatter ? 950 : 720) * speed));
  }

  spawnLightningBolt(x1, y1, x2, y2, color = 0x56ecff, duration = 0.42) {
    this.activeLightning.push({ x1, y1, x2, y2, color, life: 0, maxLife: duration });
  }

  spawnFloatingPopup(x, y, text, color = '#ffe875', fontSize = 34) {
    const label = new PIXI.Text(text, new PIXI.TextStyle({
      fontFamily: '"Cinzel", "Rubik", "Arial Black", serif',
      fontSize,
      fontWeight: '900',
      fill: ['#ffffff', color],
      stroke: '#240502',
      strokeThickness: 7,
      dropShadow: true,
      dropShadowColor: '#000000',
      dropShadowBlur: 8
    }));
    label.anchor.set(0.5);
    label.x = x;
    label.y = y;
    this.fxLayer.addChild(label);
    this.floatingPopups.push({ node: label, life: 0, maxLife: 0.95, vy: -58 });
  }

  _spawnBurst(x, y, colorHex, count = 14) {
    const sparkTex = this.textures.SPARK;
    if (!sparkTex) return;
    for (let i = 0; i < count; i++) {
      const sp = new PIXI.Sprite(sparkTex);
      sp.anchor.set(0.5);
      sp.x = x;
      sp.y = y;
      sp.tint = colorHex;
      const sc = 0.25 + Math.random() * 0.45;
      sp.scale.set(sc);
      this.fxLayer.addChild(sp);

      const angle = Math.random() * Math.PI * 2;
      const spd = 95 + Math.random() * 240;
      this.particles.push({
        sprite: sp,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        gravity: 340,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.35,
        baseScale: sc
      });
    }
  }

  triggerShake(magnitude = 8, duration = 0.24) {
    this.shakeMag = Math.max(this.shakeMag, magnitude);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  startLoop() {
    this.app.ticker.add(delta => {
      const dt = Math.min(0.05, delta / 60);
      this.elapsed += dt;

      // Smooth Base Crimson <-> Free Spins Storm Violet crossfade
      const targetMix = this.isFreeSpins ? 1 : 0;
      this.bonusMix += (targetMix - this.bonusMix) * Math.min(1, dt * 4.5);
      for (const col of this.bonusColsGfx) col.alpha = this.bonusMix;

      if (this.stageShimmerFilter) {
        this.stageShimmerFilter.uniforms.uTime = this.elapsed;
        this.stageShimmerFilter.uniforms.uBonusMix = this.bonusMix;
      }

      // Subtle living pulse on Super Scatters & Multiplier Orbs
      for (let c = 0; c < this.cols; c++) {
        for (let r = 0; r < this.rows; r++) {
          const node = this.cellNodes[c][r];
          if (!node || node.destroyed) continue;
          if (node._superRing && !node._superRing.destroyed && node._superRing.transform) {
            const p = 0.96 + Math.sin(this.elapsed * 7 + c) * 0.08;
            node._superRing.scale.set(p);
            node._superRing.alpha = 0.55 + Math.sin(this.elapsed * 9 + r) * 0.35;
          }
        }
      }

      // Screen shake
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        const decay = this.shakeTime > 0 ? this.shakeMag * Math.min(1, this.shakeTime * 5) : 0;
        this.root.x = (Math.random() - 0.5) * 2 * decay;
        this.root.y = (Math.random() - 0.5) * 2 * decay;
      } else {
        this.root.x = 0;
        this.root.y = 0;
        this.shakeMag = 0;
      }

      // Render jagged Zeus lightning bolts
      this.lightningGfx.clear();
      for (let i = this.activeLightning.length - 1; i >= 0; i--) {
        const b = this.activeLightning[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          this.activeLightning.splice(i, 1);
          continue;
        }
        const alpha = Math.max(0, 1 - b.life / b.maxLife);
        const segs = 10;
        const pts = [{ x: b.x1, y: b.y1 }];
        for (let s = 1; s < segs; s++) {
          const t = s / segs;
          const jitter = (1 - Math.abs(t - 0.5) * 1.6) * 44;
          pts.push({
            x: b.x1 + (b.x2 - b.x1) * t + (Math.random() - 0.5) * jitter,
            y: b.y1 + (b.y2 - b.y1) * t + (Math.random() - 0.5) * jitter
          });
        }
        pts.push({ x: b.x2, y: b.y2 });

        // Outer electric glow
        this.lightningGfx.lineStyle(12, b.color, alpha * 0.42);
        this.lightningGfx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) this.lightningGfx.lineTo(pts[k].x, pts[k].y);

        // White-hot plasma core
        this.lightningGfx.lineStyle(4, 0xffffff, alpha);
        this.lightningGfx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) this.lightningGfx.lineTo(pts[k].x, pts[k].y);
      }

      // Update burst particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.sprite.destroy();
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.sprite.x += p.vx * dt;
        p.sprite.y += p.vy * dt;
        const f = 1 - p.life / p.maxLife;
        p.sprite.alpha = f;
        p.sprite.scale.set(p.baseScale * f);
      }

      // Update floating EUR win popups
      for (let i = this.floatingPopups.length - 1; i >= 0; i--) {
        const fp = this.floatingPopups[i];
        fp.life += dt;
        if (fp.life >= fp.maxLife) {
          fp.node.destroy();
          this.floatingPopups.splice(i, 1);
          continue;
        }
        fp.node.y += fp.vy * dt;
        fp.vy *= 0.94;
        const t = fp.life / fp.maxLife;
        fp.node.alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
      }
    });
  }
}
