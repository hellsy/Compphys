// Look-Probe Binär-Labor: 8 Bit-Würfel in zwei Stilen (Neon-Rechenwerk, Spielzeug-Klötze).
// Wegwerf-Probe zum Vergleichen des Looks. Three.js, gebündelt mit esbuild in eine HTML-Datei.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const VALUES = [128, 64, 32, 16, 8, 4, 2, 1];
const SPACING = 1.3;
const xOf = i => (i - 3.5) * SPACING;
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// ---------- Ton (WebAudio, startet erst nach Antippen, wegen iPad) ----------
let actx = null, soundOn = true;
function audio() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
function playNeon(i, on) {
  if (!soundOn) return;
  const a = audio(), t = a.currentTime;
  const f = 220 * Math.pow(2, PENTA[7 - i] / 12) * (on ? 2 : 1);
  const o = a.createOscillator(), g = a.createGain(), flt = a.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(on ? f * 1.5 : f * 0.6, t + 0.12);
  flt.type = 'lowpass'; flt.frequency.setValueAtTime(on ? 600 : 2400, t);
  flt.frequency.exponentialRampToValueAtTime(on ? 4000 : 400, t + 0.15); flt.Q.value = 8;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  o.connect(flt).connect(g).connect(a.destination); o.start(t); o.stop(t + 0.3);
}
function playBlock(i, on) {
  if (!soundOn) return;
  const a = audio(), t = a.currentTime;
  const f = 392 * Math.pow(2, PENTA[7 - i] / 12) * (on ? 1 : 0.5);
  [1, 4.0].forEach((m, k) => {          // Marimba-artig: Grundton + Oberton
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.value = f * m;
    const peak = k === 0 ? 0.22 : 0.05, dec = k === 0 ? 0.45 : 0.08;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dec + 0.05);
  });
}

// ---------- Texturen ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; return t;
}
function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
const MONO = '"SF Mono", Menlo, Consolas, monospace';
const ROUND = '"Avenir Next Rounded", "Avenir Next", Nunito, "Segoe UI", system-ui, sans-serif';
function textTex(text, font, w = 512, h = 192) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = '#fff'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 6);
  });
}
const glowTex = canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)');
  gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
});

// ---------- Basis-Szene ----------
class BitScene {
  constructor(panel, opts) {
    this.panel = panel; this.opts = opts;
    this.canvas = panel.querySelector('canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(opts.pixelRatio ?? DPR);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100);
    this.bits = Array(8).fill(0);
    this.cubes = [];
    this.shown = 0;
    this.parallax = new THREE.Vector2();
    this.numEl = panel.querySelector('.num');
    this.binEl = panel.querySelector('.bin');
    this.raycaster = new THREE.Raycaster();
    this.setupInput();
    new ResizeObserver(() => this.resize()).observe(this.canvas.parentElement);
  }
  resize() {
    const box = this.canvas.parentElement.getBoundingClientRect();
    const w = Math.max(1, box.width), h = Math.max(1, box.height);
    this.renderer.setSize(w, h, false);
    if (this.composer) this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    // Kamera so weit weg, dass alle 8 Würfel (plus Rand) hineinpassen
    const vf = THREE.MathUtils.degToRad(this.camera.fov);
    const hf = 2 * Math.atan(Math.tan(vf / 2) * this.camera.aspect);
    const dW = (this.opts.halfWidth) / Math.tan(hf / 2);
    const dH = (this.opts.halfHeight) / Math.tan(vf / 2);
    this.dist = Math.max(dW, dH);
    this.camera.updateProjectionMatrix();
    this.onResize?.(w, h);
  }
  setupInput() {
    let down = null;
    this.canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
    this.canvas.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) return;
      const r = this.canvas.getBoundingClientRect();
      const p = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.raycaster.setFromCamera(p, this.camera);
      const hit = this.raycaster.intersectObjects(this.cubes.map(c => c.mesh), false)[0];
      if (hit) this.opts.onTap(hit.object.userData.index, this);
    });
    this.canvas.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = this.canvas.getBoundingClientRect();
      this.parallax.set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    });
    this.canvas.addEventListener('pointerleave', () => this.parallax.set(0, 0));
  }
  setBit(i, v, withSound = true) {
    if (this.bits[i] === v) return;
    this.bits[i] = v;
    this.cubes[i].kick();
    if (withSound) this.opts.sound(i, v);
  }
  value() { return this.bits.reduce((s, b, i) => s + b * VALUES[i], 0); }
  updateHud(dt) {
    const target = this.value();
    this.shown += (target - this.shown) * Math.min(1, dt * 10);
    if (Math.abs(target - this.shown) < 0.5) this.shown = target;
    this.numEl.textContent = Math.round(this.shown);
    this.binEl.innerHTML = this.bits.map((b, i) => `<span class="${b ? 'on' : ''}" style="--c:${this.opts.colors[i]}">${b}</span>`).join('');
  }
  updateCamera(t) {
    const sway = Math.sin(t * 0.25) * 0.35;
    const dir = new THREE.Vector3(sway * 0.06 + this.parallax.x * 0.12, (this.opts.tilt ?? 0.38) - this.parallax.y * 0.08, 1).normalize();
    const look = this.opts.look;
    this.camera.position.copy(look).addScaledVector(dir, this.dist);
    this.camera.lookAt(look);
  }
  render() { (this.composer || this.renderer).render(this.scene, this.camera); }
}

// Würfel mit Klapp-Animation. Vorderseite zeigt "0", Rückseite "1"; beim Umklappen dreht er um die x-Achse.
class Cube {
  constructor(index, mats, style) {
    this.index = index; this.style = style;
    this.pivot = new THREE.Group();
    this.pivot.position.set(xOf(index), 0.5, 0);
    const geo = new RoundedBoxGeometry(1, 1, 1, 5, style === 'blocks' ? 0.16 : 0.06);
    this.mesh = new THREE.Mesh(geo, mats.faces);
    this.mesh.userData.index = index;
    this.mesh.castShadow = true;
    this.pivot.add(this.mesh);
    this.mats = mats;
    this.ang = 0; this.vel = 0;      // Drehwinkel (0 = "0" vorne, PI = "1" vorne)
    this.target = 0;
    this.jump = 1;                   // 0..1 Sprungphase (1 = fertig)
    this.flash = 0;
  }
  kick() { this.target = this.target ? 0 : Math.PI; this.jump = 0; this.flash = 1; this.t0 = this.ang; this.tp = 0; }
  update(dt) {
    if (this.style === 'blocks') {
      // Feder: überschwingt leicht, wirkt wie ein weiches Spielzeug
      const k = 140, c = 13;
      this.vel += ((this.target - this.ang) * k - this.vel * c) * dt;
      this.ang += this.vel * dt;
      this.jump = Math.min(1, this.jump + dt / 0.42);
      const j = this.jump < 1 ? Math.sin(Math.PI * this.jump) : 0;
      this.pivot.position.y = 0.5 + j * 0.9;
      const land = this.jump >= 1 ? 0 : Math.max(0, (this.jump - 0.85) / 0.15);
      const squash = 1 - 0.12 * Math.sin(Math.PI * land);
      this.pivot.scale.set(1 + (1 - squash) * 0.5, squash, 1 + (1 - squash) * 0.5);
    } else {
      // Neon: präzise, kurz angehoben, gleichmäßig gedreht
      this.tp = Math.min(1, (this.tp ?? 1) + dt / 0.38);
      this.ang = this.t0 !== undefined ? this.t0 + (this.target - this.t0) * easeInOut(this.tp) : this.ang;
      this.pivot.position.y = 0.5 + Math.sin(Math.PI * this.tp) * 0.25;
    }
    this.mesh.rotation.x = -this.ang;
    this.flash = Math.max(0, this.flash - dt * 2.5);
    this.on = clamp(this.ang / Math.PI, 0, 1);
  }
}

// ---------- A: Neon-Rechenwerk ----------
function makeNeon(panel, common) {
  const CYAN = new THREE.Color('#29e6ff'), ORANGE = new THREE.Color('#ff9a2e');
  const s = new BitScene(panel, { ...common, halfWidth: 6.0, halfHeight: 2.6, tilt: 0.6, look: new THREE.Vector3(0, 0.4, 1.0),
    colors: Array(8).fill('#29e6ff'), sound: playNeon, pixelRatio: Math.min(DPR, 1.5) });
  const { scene, renderer } = s;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene.background = new THREE.Color('#03060d');
  scene.fog = new THREE.Fog('#03060d', 20, 50);

  scene.add(new THREE.AmbientLight('#4060a0', 0.35));
  const key = new THREE.DirectionalLight('#9fdfff', 0.6); key.position.set(-3, 6, 5); scene.add(key);

  // Spiegelboden, darüber halbdurchsichtiges Gitter
  const mirror = new Reflector(new THREE.PlaneGeometry(40, 40), {
    textureWidth: 1024, textureHeight: 1024, color: 0x4a505c, clipBias: 0.003 });
  mirror.rotation.x = -Math.PI / 2; scene.add(mirror);
  s.onResize = (w, h) => { mirror.getRenderTarget().setSize(Math.round(w * 0.6), Math.round(h * 0.6)); scene.fog.near = s.dist + 3; scene.fog.far = s.dist + 25; };
  const grid = canvasTex(512, 512, (g, w) => {
    g.fillStyle = 'rgba(3,6,13,0.78)'; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(41,230,255,0.10)'; g.lineWidth = 2;
    for (let k = 0; k <= 8; k++) { const p = k * w / 8; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, w); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
  });
  grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.repeat.set(20, 20);
  const gridMesh = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: grid, transparent: true, depthWrite: false }));
  gridMesh.rotation.x = -Math.PI / 2; gridMesh.position.y = 0.002; scene.add(gridMesh);

  // Würfel-Materialien
  const face = (digit, on) => canvasTex(256, 256, (g, w) => {
    g.fillStyle = on ? '#0b3a4a' : '#060d18'; g.fillRect(0, 0, w, w);
    g.strokeStyle = on ? '#7ff3ff' : '#1d5a78'; g.lineWidth = 10; rrect(g, 14, 14, w - 28, w - 28, 18); g.stroke();
    g.font = `bold 170px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#29e6ff'; g.shadowBlur = on ? 30 : 0;
    g.fillStyle = on ? '#e8fdff' : '#3a9ab8'; g.fillText(digit, w / 2, w / 2 + 10);
  });
  const t0 = face('0', false), t1 = face('1', true);
  t1.center.set(0.5, 0.5); t1.rotation = Math.PI;

  for (let i = 0; i < 8; i++) {
    const side = new THREE.MeshStandardMaterial({ color: '#07121e', roughness: 0.35, metalness: 0.4, emissive: CYAN, emissiveIntensity: 0 });
    const front = new THREE.MeshStandardMaterial({ map: t0, emissiveMap: t0, emissive: '#ffffff', emissiveIntensity: 1.0, roughness: 0.3, metalness: 0.2 });
    const back = new THREE.MeshStandardMaterial({ map: t1, emissiveMap: t1, emissive: '#ffffff', emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.2 });
    const cube = new Cube(i, { faces: [side, side, side, side, front, back], side }, 'neon');
    // leuchtende Kanten
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03)),
      new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.3 }));
    cube.mesh.add(edges); cube.edges = edges;
    // Hologramm-Beschriftung über dem Würfel
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.47),
      new THREE.MeshBasicMaterial({ map: textTex(String(VALUES[i]), `bold 120px ${MONO}`), transparent: true, depthWrite: false, color: '#3f9fbd' }));
    lab.position.set(xOf(i), 1.55, 0); scene.add(lab); cube.label = lab;
    // Schein unter dem Würfel
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: glowTex, color: CYAN, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    halo.rotation.x = -Math.PI / 2; halo.position.set(xOf(i), 0.01, 0); scene.add(halo); cube.halo = halo;
    scene.add(cube.pivot); s.cubes.push(cube);
  }

  // Chip und Leiterbahnen: Strom fließt vom Chip zu jedem eingeschalteten Würfel
  const chip = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.22, 0.8, 3, 0.04), new THREE.MeshStandardMaterial({ color: '#0a0f18', roughness: 0.4, metalness: 0.6 }));
  chip.position.set(0, 0.11, 2.6); scene.add(chip);
  const chipEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.22, 0.24, 0.82)), new THREE.LineBasicMaterial({ color: ORANGE }));
  chip.add(chipEdge);
  const chipLab = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: textTex('BIT·CPU', `bold 110px ${MONO}`), transparent: true, color: ORANGE }));
  chipLab.rotation.x = -Math.PI / 2; chipLab.position.set(0, 0.226, 2.6); scene.add(chipLab);
  for (let k = 0; k < 6; k++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.22), new THREE.MeshBasicMaterial({ color: ORANGE }));
    pin.position.set(-0.75 + k * 0.3, 0.02, 3.1); scene.add(pin);
  }
  const BUSZ = 1.5, Y = 0.006;
  const traceMat = () => new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.15, depthWrite: false });
  const strip = (x1, z1, x2, z2, mat) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len + 0.06, 0.06), mat);
    m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(z2 - z1, x2 - x1);
    m.position.set((x1 + x2) / 2, Y, (z1 + z2) / 2); scene.add(m); return m;
  };
  const busMat = traceMat(); strip(xOf(0), BUSZ, xOf(7), BUSZ, busMat); strip(0, 2.2, 0, BUSZ, busMat);
  s.cubes.forEach((c, i) => { c.trace = traceMat(); strip(xOf(i), BUSZ, xOf(i), 0.55, c.trace); });

  const pulses = [];
  const pulseMat = new THREE.SpriteMaterial({ map: glowTex, color: '#bff8ff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  function spawn(i) {
    const sp = new THREE.Sprite(pulseMat); sp.scale.setScalar(0.32); scene.add(sp);
    const pts = [[0, 2.2], [0, BUSZ], [xOf(i), BUSZ], [xOf(i), 0.55]];
    const segs = []; let total = 0;
    for (let k = 0; k < 3; k++) { const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); segs.push(l); total += l; }
    pulses.push({ sp, pts, segs, total, d: 0 });
  }
  const emit = Array(8).fill(0);

  // Leuchten (Bloom), halbe Auflösung spart Rechenzeit auf dem iPad
  s.composer = new EffectComposer(renderer);
  s.composer.setPixelRatio(Math.min(DPR, 1.5));
  s.composer.addPass(new RenderPass(scene, s.camera));
  s.composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 256), 0.75, 0.4, 0.5));
  s.composer.addPass(new OutputPass());

  s.update = (dt, t) => {
    let any = false;
    s.cubes.forEach((c, i) => {
      c.update(dt);
      const on = c.on; any ||= s.bits[i] === 1;
      c.mats.side.emissiveIntensity = 0.12 + on * 0.75 + c.flash * 0.6;
      c.edges.material.opacity = 0.55 + on * 0.45;
      c.edges.material.color.copy(CYAN).multiplyScalar(1 + on * 1.5 + c.flash);
      c.label.material.color.set('#3f9fbd').lerp(new THREE.Color('#9ff6ff').multiplyScalar(1.6), on);
      c.halo.material.opacity = on * 0.55 + c.flash * 0.4;
      c.trace.opacity = 0.12 + (s.bits[i] ? 0.55 + 0.15 * Math.sin(t * 6 + i) : 0);
      if (s.bits[i]) { emit[i] -= dt; if (emit[i] <= 0) { spawn(i); emit[i] = 0.32; } } else emit[i] = 0;
    });
    busMat.opacity = any ? 0.6 : 0.12;
    chipEdge.material.color.copy(ORANGE).multiplyScalar(any ? 1.6 + 0.4 * Math.sin(t * 4) : 0.7);
    for (let k = pulses.length - 1; k >= 0; k--) {
      const p = pulses[k]; p.d += dt * 5.5;
      if (p.d >= p.total) { scene.remove(p.sp); pulses.splice(k, 1); continue; }
      let d = p.d, seg = 0; while (d > p.segs[seg]) { d -= p.segs[seg]; seg++; }
      const a = p.pts[seg], b = p.pts[seg + 1], f = d / p.segs[seg];
      p.sp.position.set(a[0] + (b[0] - a[0]) * f, 0.06, a[1] + (b[1] - a[1]) * f);
    }
  };
  return s;
}

// ---------- B: Spielzeug-Klötze ----------
function makeBlocks(panel, common) {
  const COLORS = ['#ff6b6b', '#ff9f43', '#fecb3e', '#2ed59a', '#38c6f4', '#5b8cff', '#9b6bff', '#ff73c3'];
  const s = new BitScene(panel, { ...common, halfWidth: 6.1, halfHeight: 2.4, look: new THREE.Vector3(0, 0.6, 0.6),
    colors: COLORS, sound: playBlock });
  const { scene, renderer } = s;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene.background = new THREE.Color('#fbfaf7');

  scene.add(new THREE.HemisphereLight('#ffffff', '#e9dfcc', 2.0));
  const sun = new THREE.DirectionalLight('#fff6e8', 2.2);
  sun.position.set(-4, 9, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 30 });
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.13 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.2; floor.receiveShadow = true; scene.add(floor);
  // Holzbrett als Unterlage
  const wood = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#ecd9b6'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(160,120,70,${0.04 + Math.random() * 0.06})`; g.lineWidth = 1 + Math.random() * 3;
      const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 10 - Math.random() * 20, w * 0.7, y + 10 - Math.random() * 20, w, y); g.stroke(); }
  });
  const board = new THREE.Mesh(new RoundedBoxGeometry(11.4, 0.2, 2.6, 4, 0.08), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.8 }));
  board.position.set(0, -0.1, 0.55); board.receiveShadow = true; board.castShadow = true; scene.add(board);

  const cream = new THREE.Color('#fffaf0');
  const t0 = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, w);
    g.font = `bold 160px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#c9bfae'; g.fillText('0', w / 2, w / 2 + 8);
  });
  for (let i = 0; i < 8; i++) {
    const col = new THREE.Color(COLORS[i]);
    const t1 = canvasTex(256, 256, (g, w) => {
      g.fillStyle = COLORS[i]; g.fillRect(0, 0, w, w);
      g.font = `bold 160px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillText('1', w / 2 + 4, w / 2 + 14);
      g.fillStyle = '#ffffff'; g.fillText('1', w / 2, w / 2 + 8);
    });
    t1.center.set(0.5, 0.5); t1.rotation = Math.PI;
    const side = new THREE.MeshStandardMaterial({ color: cream.clone(), roughness: 0.5 });
    const front = new THREE.MeshStandardMaterial({ map: t0, roughness: 0.5 });
    const back = new THREE.MeshStandardMaterial({ map: t1, roughness: 0.5 });
    const cube = new Cube(i, { faces: [side, side, side, side, front, back], side }, 'blocks');
    cube.col = col;
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.55),
      new THREE.MeshBasicMaterial({ map: textTex(String(VALUES[i]), `800 150px ${ROUND}`), transparent: true, color: '#8a7f6c' }));
    lab.rotation.x = -Math.PI / 2; lab.position.set(xOf(i), 0.005, 1.2); scene.add(lab); cube.label = lab;
    scene.add(cube.pivot); s.cubes.push(cube);
  }
  const grey = new THREE.Color('#8a7f6c');
  s.update = (dt) => {
    s.cubes.forEach((c) => {
      c.update(dt);
      c.mats.side.color.copy(cream).lerp(c.col, c.on);
      c.label.material.color.copy(grey).lerp(c.col, c.on);
    });
  };
  return s;
}


// ---------- C: Mischform (Klötze + Platine + Strompunkte) ----------
function makeMix(panel, common) {
  const COLORS = ['#ff6b6b', '#ff9f43', '#fecb3e', '#2ed59a', '#38c6f4', '#5b8cff', '#9b6bff', '#ff73c3'];
  const s = new BitScene(panel, { ...common, halfWidth: 6.2, halfHeight: 2.9, tilt: 0.58, look: new THREE.Vector3(0, 0.35, 0.95),
    colors: COLORS, sound: playBlock });
  const { scene, renderer } = s;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene.background = new THREE.Color('#fbfaf7');
  scene.add(new THREE.HemisphereLight('#ffffff', '#e1e8dc', 2.0));
  const sun = new THREE.DirectionalLight('#fff6e8', 2.2);
  sun.position.set(-4, 9, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 30 });
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.13 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.2; floor.receiveShadow = true; scene.add(floor);

  // Spielzeug-Platine: mintgrün mit Lötpunkten
  const pcb = canvasTex(1024, 360, (g, w, h) => {
    g.fillStyle = '#c4e6d3'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(60,120,90,0.13)';
    for (let x = 12; x < w; x += 24) for (let y = 12; y < h; y += 24) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 6; rrect(g, 10, 10, w - 20, h - 20, 22); g.stroke();
  });
  const board = new THREE.Mesh(new RoundedBoxGeometry(11.4, 0.2, 3.8, 4, 0.08), new THREE.MeshStandardMaterial({ map: pcb, roughness: 0.7 }));
  board.position.set(0, -0.1, 1.0); board.receiveShadow = true; board.castShadow = true; scene.add(board);

  // Leiterbahnen (gold), Bus vorne, Abzweig zu jedem Klotz
  const GOLD = new THREE.Color('#e0b84f');
  const BUSZ = 1.8, Y = 0.008;
  const strip = (x1, z1, x2, z2, mat, wdt = 0.09) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len + wdt, wdt), mat);
    m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(z2 - z1, x2 - x1);
    m.position.set((x1 + x2) / 2, Y, (z1 + z2) / 2); m.receiveShadow = true; scene.add(m); return m;
  };
  const busMat = new THREE.MeshStandardMaterial({ color: GOLD.clone(), metalness: 0.5, roughness: 0.35 });
  strip(xOf(0), BUSZ, xOf(7), BUSZ, busMat); strip(0, 2.3, 0, BUSZ, busMat);
  // Chip
  const chip = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.3, 0.8, 4, 0.08), new THREE.MeshStandardMaterial({ color: '#3a3746', roughness: 0.45 }));
  chip.position.set(0, 0.15, 2.45); chip.castShadow = true; scene.add(chip);
  const chipLab = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: textTex('BIT·CPU', `800 120px ${ROUND}`), transparent: true, color: '#f4efe6' }));
  chipLab.rotation.x = -Math.PI / 2; chipLab.position.set(-0.15, 0.305, 2.45); scene.add(chipLab);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: '#555' }));
  led.position.set(0.95, 0.31, 2.45); scene.add(led);
  for (let k = 0; k < 7; k++) for (const z of [2.0, 2.9]) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.16), new THREE.MeshStandardMaterial({ color: '#c9ccd3', metalness: 0.7, roughness: 0.3 }));
    pin.position.set(-0.9 + k * 0.3, 0.03, z); pin.castShadow = true; scene.add(pin);
  }

  const cream = new THREE.Color('#fffaf0');
  const t0 = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, w);
    g.font = `bold 160px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#c9bfae'; g.fillText('0', w / 2, w / 2 + 8);
  });
  for (let i = 0; i < 8; i++) {
    const col = new THREE.Color(COLORS[i]);
    const t1 = canvasTex(256, 256, (g, w) => {
      g.fillStyle = COLORS[i]; g.fillRect(0, 0, w, w);
      g.font = `bold 160px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillText('1', w / 2 + 4, w / 2 + 14);
      g.fillStyle = '#ffffff'; g.fillText('1', w / 2, w / 2 + 8);
    });
    t1.center.set(0.5, 0.5); t1.rotation = Math.PI;
    const side = new THREE.MeshStandardMaterial({ color: cream.clone(), roughness: 0.5 });
    const front = new THREE.MeshStandardMaterial({ map: t0, roughness: 0.5 });
    const back = new THREE.MeshStandardMaterial({ map: t1, roughness: 0.5 });
    const cube = new Cube(i, { faces: [side, side, side, side, front, back], side }, 'blocks');
    cube.col = col; cube.pop = 0;
    cube.trace = new THREE.MeshStandardMaterial({ color: GOLD.clone(), metalness: 0.5, roughness: 0.35 });
    strip(xOf(i), BUSZ, xOf(i), 0.45, cube.trace);
    // Stellenwert auf einem kleinen Bauteil, durch das die Leitung läuft
    const pad = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.1, 0.6, 3, 0.04), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.6 }));
    pad.position.set(xOf(i), 0.05, 1.05); pad.castShadow = true; scene.add(pad);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.43),
      new THREE.MeshBasicMaterial({ map: textTex(String(VALUES[i]), `800 150px ${ROUND}`), transparent: true, color: '#8a7f6c' }));
    lab.rotation.x = -Math.PI / 2; lab.position.set(xOf(i), 0.104, 1.05); scene.add(lab); cube.label = lab;
    scene.add(cube.pivot); s.cubes.push(cube);
  }

  // Strompunkte: kleine leuchtende Kugeln in der Farbe des Ziel-Klotzes
  const pulses = [], emit = Array(8).fill(0.2);
  const ballGeo = new THREE.SphereGeometry(0.1, 16, 12);
  function spawn(i) {
    const ball = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ color: COLORS[i] }));
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: glowTex, color: COLORS[i], transparent: true, opacity: 0.55, depthWrite: false, depthTest: false }));
    halo.renderOrder = 2; halo.rotation.x = -Math.PI / 2; scene.add(ball, halo);
    const pts = [[0, 2.3], [0, BUSZ], [xOf(i), BUSZ], [xOf(i), 0.5]];
    const segs = []; let total = 0;
    for (let k = 0; k < 3; k++) { const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); segs.push(l); total += l; }
    pulses.push({ i, ball, halo, pts, segs, total, d: 0 });
  }
  const grey = new THREE.Color('#8a7f6c');
  s.update = (dt, t) => {
    let any = false;
    s.cubes.forEach((c, i) => {
      c.update(dt);
      c.pop = Math.max(0, c.pop - dt * 4);
      c.pivot.scale.multiplyScalar(1 + 0.07 * Math.sin(Math.PI * c.pop));
      c.mats.side.color.copy(cream).lerp(c.col, c.on);
      c.label.material.color.copy(grey).lerp(c.col, c.on);
      c.trace.color.copy(GOLD).lerp(c.col, s.bits[i] ? 0.85 : 0);
      if (s.bits[i]) { any = true; emit[i] -= dt; if (emit[i] <= 0) { spawn(i); emit[i] = 0.55; } } else emit[i] = 0.15;
    });
    led.material.color.set(any ? (Math.sin(t * 8) > 0 ? '#5dff9a' : '#2bb865') : '#555');
    for (let k = pulses.length - 1; k >= 0; k--) {
      const p = pulses[k]; p.d += dt * 4.2;
      if (p.d >= p.total || !s.bits[p.i]) {
        if (p.d >= p.total) s.cubes[p.i].pop = 1;
        scene.remove(p.ball, p.halo); p.ball.material.dispose(); p.halo.material.dispose(); pulses.splice(k, 1); continue;
      }
      let d = p.d, seg = 0; while (d > p.segs[seg]) { d -= p.segs[seg]; seg++; }
      const a = p.pts[seg], b = p.pts[seg + 1], f = d / p.segs[seg];
      const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
      p.ball.position.set(x, 0.2, z); p.halo.position.set(x, 0.12, z);
    }
  };
  return s;
}

// ---------- Steuerung ----------
let coupled = true;
const scenes = [];
function tap(i, from) {
  const v = from.bits[i] ? 0 : 1;
  (coupled ? scenes : [from]).forEach(s => s.setBit(i, v, s === from));
}
function setAll(bits, onlyScene, silent = false) {
  const targets = onlyScene ? [onlyScene] : scenes;
  bits.forEach((b, i) => setTimeout(() => targets.forEach((s, k) => s.setBit(i, b, !silent && (k === 0 || !!onlyScene))), i * 70));
}
const common = { onTap: tap };
const byId = id => document.getElementById(id);
if (byId('neon')) scenes.push(makeNeon(byId('neon'), common));
if (byId('blocks')) scenes.push(makeBlocks(byId('blocks'), common));
if (byId('mix')) scenes.push(makeMix(byId('mix'), common));

document.getElementById('random').onclick = () => {
  const n = 1 + Math.floor(Math.random() * 255);
  setAll(VALUES.map(v => (n & v) ? 1 : 0));
};
document.getElementById('reset').onclick = () => setAll(Array(8).fill(0));
const soundBtn = document.getElementById('sound');
soundBtn.onclick = () => { soundOn = !soundOn; soundBtn.textContent = soundOn ? '🔊 Ton an' : '🔈 Ton aus'; if (soundOn) audio(); };
const coupleBtn = document.getElementById('couple');
if (coupleBtn) coupleBtn.onclick = () => {
  coupled = !coupled; coupleBtn.textContent = coupled ? '🔗 Beide gekoppelt' : '⛓️‍💥 Getrennt';
  if (coupled) setAll(scenes[0].bits.slice(), scenes[1]);
};
document.querySelectorAll('.big').forEach(b => b.onclick = () => {
  const p = b.closest('.panel'); const on = !p.classList.contains('full');
  document.querySelectorAll('.panel').forEach(q => q.classList.remove('full'));
  document.body.classList.toggle('has-full', on);
  if (on) p.classList.add('full');
  b.textContent = on ? '✕ Zurück' : '⛶ Bild groß';
  document.querySelectorAll('.big').forEach(x => { if (x !== b) x.textContent = '⛶ Bild groß'; });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelector('.panel.full .big')?.click(); });

const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 1 / 20), t = clock.elapsedTime;
  for (const s of scenes) {
    if (s.panel.offsetParent === null) continue;   // ausgeblendet (andere Szene im Großbild)
    s.update(dt, t); s.updateHud(dt); s.updateCamera(t); s.render();
  }
  requestAnimationFrame(loop);
}
// Startzahl 42 zum Vergleichen
setTimeout(() => setAll(VALUES.map(v => (42 & v) ? 1 : 0), null, true), 400);
window.__probe = scenes;
loop();
