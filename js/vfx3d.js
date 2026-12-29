/**
 * Gates of Olympus Super Scatter™ — Real-Time Three.js 3D Olympian VFX & Lighting Engine
 *
 * Layered transparently above the PixiJS v7 WebGL 6×5 cabinet for AAA 3D effects:
 *  1. Warm 24K Golden Olympus studio PMREM environment + ACES Filmic Tone Mapping.
 *  2. InstancedMesh 3D Golden Drachma Coins embossed with Zeus's Lightning Bolt (procedural diffuse + bump map).
 *  3. InstancedMesh 3D Sculpted Golden-Electric Lightning Bolts bursting on Super Scatters, 50×+ Orbs & Big Wins.
 *  4. 3D Rotating Olympian Sunburst Medallion & Floating Golden Crown during Big / Mega / Super / Sensational / Max Wins.
 *  5. Drifting sunlit Olympus golden motes (Base Game) shifting into electric cyan storm sparks (Free Spins).
 */

import * as THREE from './vendor/three.module.min.js';

const MAX_COINS = 190;
const MAX_BOLTS = 44;
const MAX_SPARKS = 150;

export class OlympusThreeVFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.enabled = true;
    this.isFreeSpins = false;
    this.isDisposed = false;

    this.mouseX = 0;
    this.mouseY = 0;
    this.camOffsetX = 0;
    this.camOffsetY = 0;

    this.fountainActive = false;
    this.fountainIntensity = 1.0;
    this.fountainAccumulator = 0;

    this.trophyActive = false;
    this.trophyScale = 0;
    this.trophyTargetScale = 0;

    this.activeShockwaves = [];
    this.coins = [];
    this.bolts = [];
    this.sparks = [];

    try {
      this._initRenderer();
      this._initLightingAndEnv();
      this._initAmbientMotes();
      this._initCoinPool();
      this._initBoltPool();
      this._initSparkPool();
      this._initCelebrationTrophy();
      this._bindResizeAndParallax();
      this._startLoop();
    } catch (err) {
      console.warn('OlympusThreeVFX WebGL fallback (gracefully disabled):', err);
      this.enabled = false;
    }
  }

  _initRenderer() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    this.camera.position.set(0, 0, 18);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(w, h, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.28;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.clock = new THREE.Clock();
  }

  _initLightingAndEnv() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x1f0d28);

    const panels = [
      { pos: [0, 12, 8],   rot: [Math.PI / 2, 0, 0],  size: [22, 10], color: 0xfff8df, intensity: 4.8 },
      { pos: [-13, 5, 8],  rot: [0, Math.PI / 3, 0],  size: [12, 12], color: 0xffd75e, intensity: 3.6 },
      { pos: [13, 5, 8],   rot: [0, -Math.PI / 3, 0], size: [12, 12], color: 0x6ce8ff, intensity: 3.4 },
      { pos: [0, -10, 6],  rot: [-Math.PI / 2, 0, 0], size: [22, 10], color: 0xc97b12, intensity: 2.2 },
      { pos: [0, 2, -12],  rot: [0, 0, 0],            size: [18, 12], color: 0xffb833, intensity: 2.8 }
    ];

    for (const cfg of panels) {
      const geo = new THREE.PlaneGeometry(cfg.size[0], cfg.size[1]);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(cfg.color).multiplyScalar(cfg.intensity),
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...cfg.pos);
      mesh.rotation.set(...cfg.rot);
      envScene.add(mesh);
    }

    this.envRenderTarget = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    this.ambientLight = new THREE.AmbientLight(0xfff1d6, 0.72);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5d6, 2.6);
    this.sunLight.position.set(6, 12, 14);
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x4be3ff, 1.45);
    this.rimLight.position.set(10, -4, 9);
    this.scene.add(this.rimLight);

    this.goldPointLight = new THREE.PointLight(0xffcb3d, 3.2, 32);
    this.goldPointLight.position.set(0, 2, 9);
    this.scene.add(this.goldPointLight);
  }

  /**
   * Procedural 24K Gold Olympus Drachma Coin texture + bump map embossed with Zeus's Lightning Bolt
   */
  _createOlympusCoinTextures() {
    const size = 256;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = size;
    diffCanvas.height = size;
    const ctx = diffCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d');

    const cx = size / 2;
    const cy = size / 2;

    const grad = ctx.createRadialGradient(cx - 26, cy - 26, 12, cx, cy, size / 2);
    grad.addColorStop(0, '#FFF8C4');
    grad.addColorStop(0.38, '#FFD740');
    grad.addColorStop(0.78, '#D68D0A');
    grad.addColorStop(1, '#8A4F00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#707070';
    bctx.fillRect(0, 0, size, size);

    // Outer raised coin rim
    ctx.strokeStyle = '#FFF099';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.stroke();

    bctx.strokeStyle = '#FFFFFF';
    bctx.lineWidth = 16;
    bctx.beginPath();
    bctx.arc(cx, cy, 114, 0, Math.PI * 2);
    bctx.stroke();

    // Recessed inner temple ring
    ctx.strokeStyle = '#9E5D00';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.stroke();

    bctx.strokeStyle = '#383838';
    bctx.lineWidth = 6;
    bctx.beginPath();
    bctx.arc(cx, cy, 92, 0, Math.PI * 2);
    bctx.stroke();

    // Greek perimeter studs
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const dx = cx + Math.cos(a) * 103;
      const dy = cy + Math.sin(a) * 103;
      ctx.fillStyle = '#FFF6B8';
      ctx.beginPath();
      ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
      ctx.fill();

      bctx.fillStyle = '#FFFFFF';
      bctx.beginPath();
      bctx.arc(dx, dy, 4, 0, Math.PI * 2);
      bctx.fill();
    }

    // Embossed Zeus Lightning Bolt in center
    const drawBolt = (c, fill, stroke) => {
      c.save();
      c.fillStyle = fill;
      c.strokeStyle = stroke;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(cx + 14, cy - 64);
      c.lineTo(cx - 34, cy + 8);
      c.lineTo(cx - 2, cy + 8);
      c.lineTo(cx - 18, cy + 66);
      c.lineTo(cx + 36, cy - 10);
      c.lineTo(cx + 4, cy - 10);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    };

    drawBolt(ctx, '#FFF7BA', '#9A5B00');
    drawBolt(bctx, '#FFFFFF', '#D8D8D8');

    const map = new THREE.CanvasTexture(diffCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    return { map, bumpMap };
  }

  _initCoinPool() {
    const { map, bumpMap } = this._createOlympusCoinTextures();
    const coinGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.11, 24, 1);
    coinGeo.rotateX(Math.PI / 2);

    const faceMat = new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.045,
      color: 0xffe27a,
      metalness: 0.92,
      roughness: 0.16
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xffb71c,
      metalness: 0.96,
      roughness: 0.22
    });

    this.coinMesh = new THREE.InstancedMesh(coinGeo, [edgeMat, faceMat, faceMat], MAX_COINS);
    this.coinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coinMesh.frustumCulled = false;
    this.scene.add(this.coinMesh);

    this._dummy = new THREE.Object3D();
    for (let i = 0; i < MAX_COINS; i++) {
      this.coins.push({
        active: false, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, scale: 1, life: 0, maxLife: 2.4
      });
      this._dummy.position.set(0, -99, 0);
      this._dummy.scale.set(0, 0, 0);
      this._dummy.updateMatrix();
      this.coinMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.coinMesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * 3D Extruded Golden-Electric Lightning Bolts (InstancedMesh)
   */
  _initBoltPool() {
    const shape = new THREE.Shape();
    shape.moveTo(0.14, 0.56);
    shape.lineTo(-0.30, -0.04);
    shape.lineTo(-0.02, -0.04);
    shape.lineTo(-0.18, -0.58);
    shape.lineTo(0.32, 0.06);
    shape.lineTo(0.04, 0.06);
    shape.closePath();

    const boltGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.10,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 2
    });
    boltGeo.center();

    const boltMat = new THREE.MeshStandardMaterial({
      color: 0x7ef2ff,
      emissive: 0x1ca8ff,
      emissiveIntensity: 0.85,
      metalness: 0.72,
      roughness: 0.14
    });

    this.boltMesh = new THREE.InstancedMesh(boltGeo, boltMat, MAX_BOLTS);
    this.boltMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.boltMesh.frustumCulled = false;
    this.scene.add(this.boltMesh);

    for (let i = 0; i < MAX_BOLTS; i++) {
      this.bolts.push({
        active: false, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, scale: 1, life: 0, maxLife: 2.1
      });
      this._dummy.position.set(0, -99, 0);
      this._dummy.scale.set(0, 0, 0);
      this._dummy.updateMatrix();
      this.boltMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.boltMesh.instanceMatrix.needsUpdate = true;
  }

  _initSparkPool() {
    const sparkGeo = new THREE.OctahedronGeometry(0.14, 0);
    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0xffe878,
      emissive: 0xffae00,
      emissiveIntensity: 1.65,
      metalness: 0.6,
      roughness: 0.15
    });

    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
    this.sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparkMesh.frustumCulled = false;
    this.scene.add(this.sparkMesh);

    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparks.push({
        active: false, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0,
        scale: 1, life: 0, maxLife: 1.0, gravity: -11
      });
      this._dummy.position.set(0, -99, 0);
      this._dummy.scale.set(0, 0, 0);
      this._dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
  }

  _initAmbientMotes() {
    this.ambientGroup = new THREE.Group();
    this.scene.add(this.ambientGroup);
    this.ambientMotes = [];

    const moteGeo = new THREE.SphereGeometry(1, 10, 10);
    this.sunMoteMat = new THREE.MeshBasicMaterial({
      color: 0xfff5cc,
      transparent: true,
      opacity: 0.34
    });
    this.stormMoteMat = new THREE.MeshStandardMaterial({
      color: 0x6ce8ff,
      emissive: 0x2ec4ff,
      emissiveIntensity: 1.6,
      transparent: true,
      opacity: 0.0
    });

    for (let i = 0; i < 36; i++) {
      const isStorm = i >= 18;
      const mesh = new THREE.Mesh(moteGeo, isStorm ? this.stormMoteMat : this.sunMoteMat);
      const rad = isStorm ? 0.06 + Math.random() * 0.08 : 0.05 + Math.random() * 0.09;
      mesh.scale.setScalar(rad);
      const m = {
        mesh,
        isStorm,
        baseX: (Math.random() - 0.5) * 26,
        y: (Math.random() - 0.5) * 16,
        z: -4 + Math.random() * 7.5,
        speed: 0.48 + Math.random() * 1.35,
        wobbleSpeed: 1.0 + Math.random() * 2.2,
        wobbleAmp: 0.35 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2
      };
      mesh.position.set(m.baseX, m.y, m.z);
      this.ambientGroup.add(mesh);
      this.ambientMotes.push(m);
    }
  }

  _initCelebrationTrophy() {
    this.trophyGroup = new THREE.Group();
    this.trophyGroup.position.set(0, 0.3, 1.5);
    this.trophyGroup.scale.setScalar(0.0001);
    this.trophyGroup.visible = false;
    this.scene.add(this.trophyGroup);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd54a, emissive: 0x703e00, emissiveIntensity: 0.45, metalness: 0.95, roughness: 0.14
    });
    const brightGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfff0a3, emissive: 0xffb300, emissiveIntensity: 0.65, metalness: 0.92, roughness: 0.1
    });
    const electricMat = new THREE.MeshStandardMaterial({
      color: 0x56e4ff, emissive: 0x00a2ff, emissiveIntensity: 0.95, metalness: 0.4, roughness: 0.12
    });
    const medallionMat = new THREE.MeshStandardMaterial({
      color: 0x3b0b2e, emissive: 0x1c051a, emissiveIntensity: 0.55, metalness: 0.62, roughness: 0.3,
      transparent: true, opacity: 0.88
    });

    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 64), medallionMat);
    disc.position.z = -1.25;
    this.trophyGroup.add(disc);

    this.outerStarGroup = new THREE.Group();
    const rayGeo = new THREE.ConeGeometry(0.46, 5.4, 4);
    for (let i = 0; i < 16; i++) {
      const ray = new THREE.Mesh(rayGeo, i % 2 === 0 ? goldMat : brightGoldMat);
      const angle = (i / 16) * Math.PI * 2;
      ray.position.set(Math.cos(angle) * 2.58, Math.sin(angle) * 2.58, -1.6);
      ray.rotation.z = angle - Math.PI / 2;
      this.outerStarGroup.add(ray);
    }
    this.trophyGroup.add(this.outerStarGroup);

    this.innerRingGroup = new THREE.Group();
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.26, 0.14, 16, 64), goldMat);
    ring1.position.z = -1.18;
    this.innerRingGroup.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.74, 0.08, 12, 64), electricMat);
    ring2.position.z = -1.35;
    this.innerRingGroup.add(ring2);

    const studGeo = new THREE.OctahedronGeometry(0.18, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const stud = new THREE.Mesh(studGeo, i % 2 === 0 ? electricMat : brightGoldMat);
      stud.position.set(Math.cos(a) * 3.26, Math.sin(a) * 3.26, -1.08);
      this.innerRingGroup.add(stud);
    }
    this.trophyGroup.add(this.innerRingGroup);

    this.crownGroup = new THREE.Group();
    this.crownGroup.position.set(0, 3.28, 0.25);

    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.88, 0.52, 24, 1, true), goldMat);
    crownBand.material.side = THREE.DoubleSide;
    this.crownGroup.add(crownBand);

    const crownRim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 12, 28), brightGoldMat);
    crownRim.rotation.x = Math.PI / 2;
    crownRim.position.y = -0.24;
    this.crownGroup.add(crownRim);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 5), goldMat);
      spike.position.set(Math.cos(a) * 0.92, 0.52, Math.sin(a) * 0.92);
      spike.rotation.z = -Math.cos(a) * 0.2;
      spike.rotation.x = Math.sin(a) * 0.2;
      this.crownGroup.add(spike);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), i % 2 === 0 ? electricMat : brightGoldMat);
      orb.position.set(Math.cos(a) * 1.0, 0.9, Math.sin(a) * 1.0);
      this.crownGroup.add(orb);
    }
    this.trophyGroup.add(this.crownGroup);
  }

  _bindResizeAndParallax() {
    window.addEventListener('resize', () => {
      if (!this.enabled || this.isDisposed) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    });

    window.addEventListener('pointermove', e => {
      if (!this.enabled) return;
      this.mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      this.mouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
    });
  }

  screenNormToWorld(nx, ny, targetZ = 0) {
    const ndcX = nx * 2 - 1;
    const ndcY = -(ny * 2 - 1);
    const vec = new THREE.Vector3(ndcX, ndcY, 0.5);
    vec.unproject(this.camera);
    const dir = vec.sub(this.camera.position).normalize();
    const dist = (targetZ - this.camera.position.z) / dir.z;
    return this.camera.position.clone().add(dir.multiplyScalar(dist));
  }

  canvasCoordsToScreenNorm(slotCanvas, px, py, logicalW = 1140, logicalH = 820) {
    if (!slotCanvas) return { nx: 0.5, ny: 0.5 };
    const rect = slotCanvas.getBoundingClientRect();
    const screenX = rect.left + (px / logicalW) * rect.width;
    const screenY = rect.top + (py / logicalH) * rect.height;
    return {
      nx: screenX / window.innerWidth,
      ny: screenY / window.innerHeight
    };
  }

  setFreeSpinsMode(active) {
    this.isFreeSpins = active;
    if (!this.enabled) return;
    if (this.goldPointLight) {
      this.goldPointLight.color.setHex(active ? 0x56d8ff : 0xffd24d);
      this.goldPointLight.intensity = active ? 4.4 : 3.0;
    }
  }

  burstCoins(nx = 0.5, ny = 0.55, count = 24, power = 1.0) {
    if (!this.enabled) return;
    const origin = this.screenNormToWorld(nx, ny, 2.0);
    let spawned = 0;

    for (let i = 0; i < MAX_COINS && spawned < count; i++) {
      const c = this.coins[i];
      if (!c.active) {
        c.active = true;
        c.x = origin.x + (Math.random() - 0.5) * 0.8;
        c.y = origin.y + (Math.random() - 0.5) * 0.5;
        c.z = origin.z + (Math.random() - 0.5) * 1.4;
        const angle = (Math.random() - 0.5) * Math.PI * 0.95;
        c.vx = Math.sin(angle) * (4.5 + Math.random() * 5.0) * power;
        c.vy = (7.2 + Math.random() * 6.8) * power;
        c.vz = (1.5 + Math.random() * 4.5) * power;
        c.rx = Math.random() * Math.PI * 2;
        c.ry = Math.random() * Math.PI * 2;
        c.rz = Math.random() * Math.PI * 2;
        c.vrx = (Math.random() - 0.5) * 14;
        c.vry = (Math.random() - 0.5) * 16;
        c.vrz = (Math.random() - 0.5) * 10;
        c.scale = 0.72 + Math.random() * 0.45;
        c.life = 0;
        c.maxLife = 1.8 + Math.random() * 1.1;
        spawned++;
      }
    }
    this.burstSparks(nx, ny, Math.min(22, Math.ceil(count * 0.7)), power);
  }

  burstBolts(nx = 0.5, ny = 0.55, count = 10, power = 1.0) {
    if (!this.enabled) return;
    const origin = this.screenNormToWorld(nx, ny, 2.2);
    let spawned = 0;

    for (let i = 0; i < MAX_BOLTS && spawned < count; i++) {
      const b = this.bolts[i];
      if (!b.active) {
        b.active = true;
        b.x = origin.x + (Math.random() - 0.5) * 0.9;
        b.y = origin.y + (Math.random() - 0.5) * 0.5;
        b.z = origin.z + (Math.random() - 0.5) * 1.2;
        const angle = (Math.random() - 0.5) * Math.PI * 0.95;
        b.vx = Math.sin(angle) * (4.4 + Math.random() * 5.2) * power;
        b.vy = (6.8 + Math.random() * 6.4) * power;
        b.vz = (1.2 + Math.random() * 4.0) * power;
        b.rx = Math.random() * Math.PI * 2;
        b.ry = Math.random() * Math.PI * 2;
        b.rz = Math.random() * Math.PI * 2;
        b.vrx = (Math.random() - 0.5) * 10;
        b.vry = (Math.random() - 0.5) * 12;
        b.vrz = (Math.random() - 0.5) * 12;
        b.scale = 0.8 + Math.random() * 0.5;
        b.life = 0;
        b.maxLife = 1.85 + Math.random() * 0.9;
        spawned++;
      }
    }
  }

  burstSparks(nx = 0.5, ny = 0.5, count = 18, power = 1.0) {
    if (!this.enabled) return;
    const origin = this.screenNormToWorld(nx, ny, 2.5);
    let spawned = 0;

    for (let i = 0; i < MAX_SPARKS && spawned < count; i++) {
      const s = this.sparks[i];
      if (!s.active) {
        s.active = true;
        s.x = origin.x;
        s.y = origin.y;
        s.z = origin.z;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const spd = (4 + Math.random() * 8) * power;
        s.vx = Math.sin(phi) * Math.cos(theta) * spd;
        s.vy = Math.abs(Math.cos(phi)) * spd + 2.5;
        s.vz = Math.sin(phi) * Math.sin(theta) * spd * 0.6;
        s.scale = 0.6 + Math.random() * 0.9;
        s.life = 0;
        s.maxLife = 0.6 + Math.random() * 0.55;
        s.gravity = -11;
        spawned++;
      }
    }
  }

  spawnShockwave(nx = 0.5, ny = 0.5, colorHex = 0x56e4ff, maxScale = 4.4) {
    if (!this.enabled) return;
    const pos = this.screenNormToWorld(nx, ny, 2.2);
    const geo = new THREE.TorusGeometry(0.85, 0.028, 12, 48);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    this.scene.add(mesh);

    this.activeShockwaves.push({
      mesh,
      life: 0,
      maxLife: 0.45,
      maxScale
    });
  }

  startCelebration(intensity = 1.0) {
    if (!this.enabled) return;
    this.fountainActive = true;
    this.fountainIntensity = intensity;
    this.trophyActive = true;
    this.trophyTargetScale = 1.0;
    if (this.trophyGroup) this.trophyGroup.visible = true;
    this.canvas.classList.add('celebration-active');

    this.burstCoins(0.22, 0.78, 24, 1.25);
    this.burstCoins(0.78, 0.78, 24, 1.25);
    this.burstBolts(0.22, 0.78, 8, 1.25);
    this.burstBolts(0.78, 0.78, 8, 1.25);
    this.spawnShockwave(0.5, 0.5, 0xffd700, 5.5);
    this.spawnShockwave(0.5, 0.5, 0x56e4ff, 4.2);
  }

  stopCelebration() {
    this.fountainActive = false;
    this.trophyActive = false;
    this.trophyTargetScale = 0;
    this.canvas.classList.remove('celebration-active');
  }

  _startLoop() {
    let idleSkip = 0;
    const animate = () => {
      if (this.isDisposed) return;
      requestAnimationFrame(animate);
      if (!this.enabled) return;

      const hasActiveFx =
        this.fountainActive ||
        this.trophyActive ||
        this.trophyScale > 0.005 ||
        this.activeShockwaves.length > 0 ||
        this.coins.some(c => c.active) ||
        this.bolts.some(b => b.active) ||
        this.sparks.some(s => s.active);

      if (!hasActiveFx) {
        idleSkip = (idleSkip + 1) % 3;
        if (idleSkip !== 0) return;
      }

      const dt = Math.min(0.05, this.clock.getDelta());
      const now = this.clock.elapsedTime;
      this._update(dt, now);
      this.renderer.render(this.scene, this.camera);
    };
    requestAnimationFrame(animate);
  }

  _update(dt, now) {
    this.camOffsetX += (this.mouseX * 0.42 - this.camOffsetX) * Math.min(1, dt * 4);
    this.camOffsetY += (this.mouseY * 0.28 - this.camOffsetY) * Math.min(1, dt * 4);
    this.camera.position.x = this.camOffsetX;
    this.camera.position.y = this.camOffsetY;
    this.camera.lookAt(0, 0, 0);

    const targetStorm = this.isFreeSpins ? 0.85 : 0.0;
    this.stormMoteMat.opacity += (targetStorm - this.stormMoteMat.opacity) * Math.min(1, dt * 3);
    const targetSun = this.isFreeSpins ? 0.06 : 0.34;
    this.sunMoteMat.opacity += (targetSun - this.sunMoteMat.opacity) * Math.min(1, dt * 3);

    for (const m of this.ambientMotes) {
      m.y += m.speed * dt;
      if (m.y > 9.5) {
        m.y = -9.5;
        m.baseX = (Math.random() - 0.5) * 26;
      }
      m.mesh.position.x = m.baseX + Math.sin(now * m.wobbleSpeed + m.phase) * m.wobbleAmp;
      m.mesh.position.y = m.y;
    }

    if (this.fountainActive) {
      this.fountainAccumulator += dt * 34 * this.fountainIntensity;
      while (this.fountainAccumulator >= 1) {
        this.fountainAccumulator -= 1;
        const fromLeft = Math.random() < 0.5;
        const nx = fromLeft ? 0.14 + Math.random() * 0.12 : 0.74 + Math.random() * 0.12;
        this.burstCoins(nx, 0.96, 2, 1.22 + Math.random() * 0.28);
        if (Math.random() < 0.26) {
          this.burstBolts(nx, 0.96, 1, 1.18 + Math.random() * 0.25);
        }
      }
    }

    if (this.trophyGroup && (this.trophyActive || this.trophyScale > 0.005)) {
      this.trophyScale += (this.trophyTargetScale - this.trophyScale) * Math.min(1, dt * 6.5);
      this.trophyGroup.scale.setScalar(Math.max(0.0001, this.trophyScale));
      this.outerStarGroup.rotation.z = now * 0.45;
      this.innerRingGroup.rotation.z = -now * 0.65;
      this.innerRingGroup.rotation.x = Math.sin(now * 1.4) * 0.15;
      this.crownGroup.rotation.y = now * 1.8;
      this.crownGroup.position.y = 3.28 + Math.sin(now * 3.2) * 0.16;
      if (!this.trophyActive && this.trophyScale <= 0.01) {
        this.trophyGroup.visible = false;
      }
    }

    // Update 3D Coins
    let coinsDirty = false;
    for (let i = 0; i < MAX_COINS; i++) {
      const c = this.coins[i];
      if (!c.active) continue;
      coinsDirty = true;
      c.life += dt;
      c.vy -= 18.5 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.rx += c.vrx * dt;
      c.ry += c.vry * dt;
      c.rz += c.vrz * dt;
      if (c.life >= c.maxLife || c.y < -12) {
        c.active = false;
        this._dummy.position.set(0, -99, 0);
        this._dummy.scale.set(0, 0, 0);
      } else {
        const fade = c.life > c.maxLife * 0.78 ? 1 - (c.life - c.maxLife * 0.78) / (c.maxLife * 0.22) : 1;
        this._dummy.position.set(c.x, c.y, c.z);
        this._dummy.rotation.set(c.rx, c.ry, c.rz);
        this._dummy.scale.setScalar(c.scale * Math.max(0.01, fade));
      }
      this._dummy.updateMatrix();
      this.coinMesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (coinsDirty) this.coinMesh.instanceMatrix.needsUpdate = true;

    // Update 3D Lightning Bolts
    let boltsDirty = false;
    for (let i = 0; i < MAX_BOLTS; i++) {
      const b = this.bolts[i];
      if (!b.active) continue;
      boltsDirty = true;
      b.life += dt;
      b.vy -= 16.5 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rx += b.vrx * dt;
      b.ry += b.vry * dt;
      b.rz += b.vrz * dt;
      if (b.life >= b.maxLife || b.y < -12) {
        b.active = false;
        this._dummy.position.set(0, -99, 0);
        this._dummy.scale.set(0, 0, 0);
      } else {
        const fade = b.life > b.maxLife * 0.75 ? 1 - (b.life - b.maxLife * 0.75) / (b.maxLife * 0.25) : 1;
        this._dummy.position.set(b.x, b.y, b.z);
        this._dummy.rotation.set(b.rx, b.ry, b.rz);
        this._dummy.scale.setScalar(b.scale * Math.max(0.01, fade));
      }
      this._dummy.updateMatrix();
      this.boltMesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (boltsDirty) this.boltMesh.instanceMatrix.needsUpdate = true;

    // Update 3D Sparks
    let sparksDirty = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      sparksDirty = true;
      s.life += dt;
      s.vy += s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        this._dummy.position.set(0, -99, 0);
        this._dummy.scale.set(0, 0, 0);
      } else {
        const fade = 1 - s.life / s.maxLife;
        this._dummy.position.set(s.x, s.y, s.z);
        this._dummy.rotation.set(s.life * 8, s.life * 6, 0);
        this._dummy.scale.setScalar(s.scale * fade);
      }
      this._dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (sparksDirty) this.sparkMesh.instanceMatrix.needsUpdate = true;

    // Update Shockwaves
    for (let i = this.activeShockwaves.length - 1; i >= 0; i--) {
      const sw = this.activeShockwaves[i];
      sw.life += dt;
      const t = sw.life / sw.maxLife;
      if (t >= 1) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        this.activeShockwaves.splice(i, 1);
      } else {
        const eased = 1 - Math.pow(1 - t, 3);
        sw.mesh.scale.setScalar(0.35 + eased * sw.maxScale);
        sw.mesh.material.opacity = (1 - t) * 0.88;
      }
    }
  }
}
