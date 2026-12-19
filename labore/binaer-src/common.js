// Gemeinsamer 3D-Code des Binär-Labors: Ton, Texturen, Szene, Würfel (Bits), Platine mit Chip und Strompunkten.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

export const VALUES = [128, 64, 32, 16, 8, 4, 2, 1];
const SPACING = 1.3;
export const xOf = i => (i - 3.5) * SPACING;
export const DPR = Math.min(window.devicePixelRatio || 1, 2);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// ---------- Ton (WebAudio, startet erst nach Antippen, wegen iPad) ----------
let actx = null, soundOn = true;
export const setSound = v => { soundOn = v; };
export function audio() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state !== 'running') actx.resume?.();
  return actx;
}
// iPad/iPhone: Web Audio bleibt im Stumm-Modus still und startet erst nach einer Berührung.
// Darum beim ersten Antippen: Wiedergabe-Modus anfordern, einen stummen Ton spielen
// und eine stumme <audio>-Schleife starten (damit gilt die Seite als Medienwiedergabe).
let unlocked = false, keepAlive = null;
function silentWavUrl() {
  const n = 4410, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, t) => [...t].forEach((c, k) => v.setUint8(o + k, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
export function unlockAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  const a = audio();
  if (unlocked && a.state === 'running') return;
  try {
    const b = a.createBuffer(1, 1, 22050), src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); src.start(0);
    if (!keepAlive) { keepAlive = new Audio(silentWavUrl()); keepAlive.loop = true; keepAlive.setAttribute('playsinline', ''); }
    keepAlive.play?.().catch(() => {});
  } catch (e) {}
  if (a.state === 'running') unlocked = true;
}
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
  window.addEventListener(ev, () => { if (soundOn) unlockAudio(); }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && actx && unlocked) actx.resume?.(); });
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
export function playNeon(i, on) {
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
export function playBlock(i, on) {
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
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; return t;
}
export function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export const MONO = '"SF Mono", Menlo, Consolas, monospace';
export const ROUND = '"Avenir Next Rounded", "Avenir Next", Nunito, "Segoe UI", system-ui, sans-serif';
export function textTex(text, font, w = 512, h = 192) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = '#fff'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 6);
  });
}
export const glowTex = canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)');
  gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
});

// ---------- Basis-Szene ----------
export class BitScene {
  constructor(panel, opts) {
    this.panel = panel; this.opts = opts;
    this.canvas = panel.querySelector('canvas');
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
      // Kein WebGL (z. B. Vorschau-Fenster): Rest der Seite läuft weiter, Hinweis statt 3D-Bild.
      this.noGL = true;
      this.renderer = { setPixelRatio() {}, setSize() {}, render() {}, shadowMap: {} };
      const n = document.createElement('div'); n.className = 'nogl';
      n.innerHTML = '<b>Die 3D-Ansicht kann hier nicht angezeigt werden.</b><br>Bitte die Seite direkt in Safari oder Chrome öffnen:<br><a href="https://hellsy.github.io/binaer-labor/" target="_blank" rel="noopener">hellsy.github.io/binaer-labor</a>';
      panel.appendChild(n);
    }
    this.renderer.setPixelRatio(opts.pixelRatio ?? DPR);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100);
    this.bits = Array(8).fill(0);
    this.cubes = [];
    this.shown = 0;
    this.parallax = new THREE.Vector2();
    this.focusX = 0; this.zoom = 1; this.focusXT = 0; this.zoomT = 1;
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
    if (!this.numEl) return;
    const target = this.value();
    this.shown += (target - this.shown) * Math.min(1, dt * 10);
    if (Math.abs(target - this.shown) < 0.5) this.shown = target;
    this.numEl.textContent = Math.round(this.shown);
    this.binEl.innerHTML = this.bits.map((b, i) => `<span class="${b ? 'on' : ''}" style="--c:${this.opts.colors[i]}">${b}</span>`).join('');
  }
  updateCamera(t) {
    const sway = Math.sin(t * 0.25) * 0.35;
    const dir = new THREE.Vector3(sway * 0.06 + this.parallax.x * 0.12, (this.opts.tilt ?? 0.38) - this.parallax.y * 0.08, 1).normalize();
    const k = Math.min(1, (this._dt || 0.016) * 2.2);
    this.focusX += (this.focusXT - this.focusX) * k; this.zoom += (this.zoomT - this.zoom) * k;
    const look = this.opts.look.clone(); look.x += this.focusX;
    this.camera.position.copy(look).addScaledVector(dir, this.dist * this.zoom);
    this.camera.lookAt(look);
  }
  render() { (this.composer || this.renderer).render(this.scene, this.camera); }
}

// Würfel mit Klapp-Animation. Vorderseite zeigt "0", Rückseite "1"; beim Umklappen dreht er um die x-Achse.
export class Cube {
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
  setInstant(v) { this.target = this.ang = v ? Math.PI : 0; this.vel = 0; this.tp = 1; this.t0 = this.ang; this.jump = 1; }
  setAlpha(a) {
    this.alpha = a;
    for (const m of new Set(this.mesh.material)) { m.transparent = a < 0.999; m.opacity = a; m.depthWrite = a > 0.5; }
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

// ---------- C: Mischform (Klötze + Platine + Strompunkte) ----------
export function makeMix(panel, common, extra = {}) {
  const ambient = extra.ambient ?? true;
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
  // Chip-Anzeige: zeigt "BIT·CPU" oder die laufende Summe
  const scrCanvas = document.createElement('canvas'); scrCanvas.width = 512; scrCanvas.height = 160;
  const scrTex = new THREE.CanvasTexture(scrCanvas); scrTex.colorSpace = THREE.SRGBColorSpace;
  s.setScreen = (text, lcd = false) => {
    const g = scrCanvas.getContext('2d'); g.clearRect(0, 0, 512, 160);
    if (lcd) { g.fillStyle = '#1f4d3a'; rrect(g, 6, 6, 500, 148, 22); g.fill(); }
    g.fillStyle = lcd ? '#9dffc8' : '#f4efe6'; g.font = `800 ${lcd ? 104 : 96}px ${lcd ? MONO : ROUND}`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 86); scrTex.needsUpdate = true;
  };
  s.setScreen('BIT·CPU');
  const chipLab = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.55), new THREE.MeshBasicMaterial({ map: scrTex, transparent: true }));
  chipLab.rotation.x = -Math.PI / 2; chipLab.position.set(-0.15, 0.305, 2.45); scene.add(chipLab);
  s.chip = chip; s.chipPop = 0;
  // Hell/Dunkel: Hintergrund wie die Labor-Bühne, Platine im Dunkeln gedämpft
  s.setDark = (dk) => {
    scene.background = new THREE.Color(dk ? '#11161e' : '#f8f9fb');
    board.material.color.set(dk ? '#7d978a' : '#ffffff');
    floor.material.opacity = dk ? 0.4 : 0.13;
  };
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
    g.fillStyle = '#9a8d76'; g.fillText('0', w / 2, w / 2 + 8);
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
    const pad = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.1, 0.74, 3, 0.04), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.6 }));
    pad.position.set(xOf(i), 0.05, 1.08); pad.castShadow = true; scene.add(pad); cube.pad = pad; cube.padBase = new THREE.Color('#fffaf0');
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.56),
      new THREE.MeshBasicMaterial({ map: textTex(String(VALUES[i]), `900 ${VALUES[i] > 99 ? 150 : 172}px ${ROUND}`, 512, 240), transparent: true, color: '#4a4236' }));
    lab.rotation.x = -Math.PI / 2; lab.position.set(xOf(i), 0.104, 1.08); scene.add(lab); cube.label = lab;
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
  // Strom zurück zum Chip: trägt den Stellenwert als Schild mit, beim Ankommen wird addiert
  const back = [];
  s.spawnToChip = (i, onArrive) => {
    const ball = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ color: COLORS[i] }));
    const tagTex = canvasTex(256, 128, (g) => { g.fillStyle = COLORS[i]; rrect(g, 8, 8, 240, 112, 40); g.fill();
      g.fillStyle = '#fff'; g.font = `800 84px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+' + VALUES[i], 128, 70); });
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, depthTest: false })); tag.scale.set(0.9, 0.45, 1); tag.renderOrder = 5;
    scene.add(ball, tag);
    const pts = [[xOf(i), 0.5], [xOf(i), BUSZ], [0, BUSZ], [0, 2.3]];
    const segs = []; let total = 0;
    for (let k = 0; k < 3; k++) { const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); segs.push(l); total += l; }
    back.push({ i, ball, tag, pts, segs, total, d: 0, onArrive });
  };
  s.clearPulses = () => {
    for (const p of back) scene.remove(p.ball, p.tag); back.length = 0;
    for (const p of pulses) scene.remove(p.ball, p.halo); pulses.length = 0;
  };
  const grey = new THREE.Color('#4a4236'), white = new THREE.Color('#ffffff');
  s.update = (dt, t) => {
    let any = false;
    for (let k = back.length - 1; k >= 0; k--) {
      const p = back[k]; p.d += dt * 3.2;
      if (p.d >= p.total) { scene.remove(p.ball, p.tag); back.splice(k, 1); s.chipPop = 1; p.onArrive?.(); continue; }
      let d = p.d, seg = 0; while (d > p.segs[seg]) { d -= p.segs[seg]; seg++; }
      const a = p.pts[seg], b = p.pts[seg + 1], f = d / p.segs[seg];
      const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
      p.ball.position.set(x, 0.2, z); p.tag.position.set(x, 0.75, z);
    }
    s.chipPop = Math.max(0, s.chipPop - dt * 3);
    chip.scale.setScalar(1 + 0.06 * Math.sin(Math.PI * s.chipPop));
    s.cubes.forEach((c, i) => {
      c.update(dt);
      c.pop = Math.max(0, c.pop - dt * 4);
      c.pivot.scale.multiplyScalar(1 + 0.07 * Math.sin(Math.PI * c.pop));
      c.mats.side.color.copy(cream).lerp(c.col, c.on);
      c.label.material.color.copy(grey);
      c.pad.material.color.copy(c.padBase).lerp(c.col, c.on * 0.7);
      c.trace.color.copy(GOLD).lerp(c.col, s.bits[i] ? 0.85 : 0);
      if (s.bits[i]) { any = true; if (ambient) { emit[i] -= dt; if (emit[i] <= 0) { spawn(i); emit[i] = 0.55; } } } else emit[i] = 0.15;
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

