// Look-Probe Binär-Labor: 8 Bit-Würfel in drei Stilen (Neon-Rechenwerk, Spielzeug-Klötze, Mischform).
// Wegwerf-Probe zum Vergleichen des Looks. Three.js, gebündelt mit esbuild in eine HTML-Datei.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { VALUES, xOf, DPR, audio, setSound, playNeon, playBlock, canvasTex, rrect, MONO, ROUND, textTex, glowTex, BitScene, Cube, makeMix } from './common.js';
let soundOn = true;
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
soundBtn.onclick = () => { soundOn = !soundOn; setSound(soundOn); soundBtn.textContent = soundOn ? '🔊 Ton an' : '🔈 Ton aus'; if (soundOn) audio(); };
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
// zufällige Startzahl
const n0 = 9 + Math.floor(Math.random() * 247);
setTimeout(() => setAll(VALUES.map(v => (n0 & v) ? 1 : 0), null, true), 400);
window.__probe = scenes;
loop();
