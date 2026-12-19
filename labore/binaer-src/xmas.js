/* Weihnachts-Modus für das Binär-Labor: Nachthimmel, Schnee, Geschenkband an den Klötzen,
   Lichterkette (acht große Birnen zeigen die Bits), zwei Tannenbäume, Glitzer-Explosion und Glockenklänge.
   Schnee: Teilchen fallen mit 0,35 bis 0,8 Einheiten pro Sekunde und pendeln seitlich (Sinus). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { xOf, canvasTex, glowTex, audio } from './common.js';

export function makeXmas(S) {
  const scene = S.scene, root = new THREE.Group(); root.visible = false; scene.add(root);
  const COLORS = S.opts.colors;

  // Nachthimmel mit Sternen
  const sky = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#081420'); gr.addColorStop(0.6, '#12293a'); gr.addColorStop(1, '#1a3d36');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 140; k++) {
      const x = Math.random() * w, y = Math.random() * h * 0.7, r = Math.random() * 1.3 + 0.3;
      g.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.6})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  });

  // Schnee
  const N = 700, pos = new Float32Array(N * 3), spd = new Float32Array(N), ph = new Float32Array(N);
  const reset = (k, top) => {
    pos[3 * k] = (Math.random() - 0.5) * 22; pos[3 * k + 1] = top ? 6 + Math.random() * 2 : Math.random() * 8 - 0.5;
    pos[3 * k + 2] = Math.random() * 10 - 5; spd[k] = 0.35 + Math.random() * 0.45; ph[k] = Math.random() * 6.3;
  };
  for (let k = 0; k < N; k++) reset(k, false);
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flake = canvasTex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ map: flake, size: 0.13, transparent: true, depthWrite: false, opacity: 0.95 }));
  root.add(snow);

  // Geschenkband und Schleife an jedem Klotz (dreht beim Umklappen mit)
  const gold = new THREE.MeshStandardMaterial({ color: '#d4a62a', metalness: 0.55, roughness: 0.3 });
  const ribbons = S.cubes.map((c) => {
    const mat = gold.clone(), g = new THREE.Group();
    g.add(new THREE.Mesh(new RoundedBoxGeometry(1.035, 1.035, 0.2, 3, 0.17), mat));
    for (const sgn of [1, -1]) {
      for (const a of [1, -1]) {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 18), mat);
        loop.scale.set(1.35, 0.8, 1); loop.position.set(a * 0.13, sgn * 0.56, 0); loop.rotation.set(sgn * 0.5, 0, a * 0.45 * sgn); g.add(loop);
      }
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), mat); knot.position.set(0, sgn * 0.55, 0); g.add(knot);
    }
    g.visible = false; c.mesh.add(g); return { g, mat, c };
  });

  // Lichterkette hinter den Klötzen: acht große Birnen über den Bits, dazwischen kleine, die funkeln
  const wirePts = [];
  for (let k = 0; k <= 60; k++) { const x = -5.6 + 11.2 * k / 60; wirePts.push(new THREE.Vector3(x, 1.45 + 0.16 * Math.cos(x / 1.3 * Math.PI * 2) - 0.1, -0.7)); }
  root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({ color: '#1d4d2b' })));
  const wireY = (x) => 1.45 + 0.16 * Math.cos(x / 1.3 * Math.PI * 2) - 0.1;
  const bulbs = [], glass = new THREE.Color('#ffe2a8');
  const mkBulb = (x, r, big, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: '#555' }));
    m.scale.y = 1.35; m.position.set(x, wireY(x) - r * 1.1, -0.7);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    halo.scale.setScalar(big ? 1.1 : 0.45); halo.position.copy(m.position); root.add(m, halo);
    bulbs.push({ m, halo, big, i, ph: Math.random() * 6.3, col: new THREE.Color(big ? COLORS[i] : ['#ff4d4d', '#ffd23f', '#3ddc84', '#4da3ff'][bulbs.length % 4]) });
  };
  for (let i = 0; i < 8; i++) mkBulb(xOf(i), 0.13, true, i);
  for (let i = 0; i < 7; i++) mkBulb((xOf(i) + xOf(i + 1)) / 2, 0.06, false, -1);

  // Zwei kleine Tannenbäume vorne in den Ecken der Platine
  const tree = (x) => {
    const g = new THREE.Group(), green = new THREE.MeshStandardMaterial({ color: '#1f7a46', roughness: 0.8, flatShading: true });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.25, 8), new THREE.MeshStandardMaterial({ color: '#7a4a2a' }));
    trunk.position.y = 0.12; g.add(trunk);
    [[0.55, 0.6, 0.45], [0.43, 0.5, 0.8], [0.3, 0.42, 1.1]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), green); c.position.y = y; c.castShadow = true; g.add(c); });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); star.position.y = 1.4; g.add(star);
    ['#ff4d4d', '#4da3ff', '#ffd23f', '#ff73c3', '#ff4d4d'].forEach((c, k) => {
      const a = k * 2.4, y = 0.45 + (k % 3) * 0.28, r = 0.5 - (k % 3) * 0.12;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: c })); b.position.set(Math.cos(a) * r * 0.8, y, Math.sin(a) * r * 0.8 + 0.1); g.add(b);
    });
    g.position.set(x, 0, 2.5); g.scale.setScalar(0.9); g.userData.star = star; root.add(g); return g;
  };
  const trees = [tree(-5.15), tree(5.15)];

  // Glitzer-Explosion (z. B. wenn der Geschenke-Tresor aufgeht)
  const sparks = [];
  const sparkGeo = new THREE.PlaneGeometry(0.12, 0.12);
  function burst(x = 0, y = 1.5, z = 0.5, n = 90) {
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: ['#ffd23f', '#ff4d4d', '#ffffff', '#3ddc84', '#4da3ff'][k % 5], side: THREE.DoubleSide, transparent: true }));
      m.position.set(x, y, z); scene.add(m);
      const a = Math.random() * 6.3, e = Math.random() * 1.2 + 0.3, v = 3 + Math.random() * 3;
      sparks.push({ m, v: new THREE.Vector3(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v + 2, Math.sin(a) * Math.cos(e) * v * 0.6), life: 1.6 + Math.random() * 0.6, spin: Math.random() * 8 });
    }
  }

  let on = false, saved = null;
  const X = {
    get on() { return on; },
    set(v) {
      on = v; root.visible = v; ribbons.forEach((r) => (r.g.visible = v));
      if (v) { saved = scene.background; scene.background = sky; } else if (saved) { scene.background = saved; saved = null; }
    },
    // nach setDark aufrufen, damit der Nachthimmel bleibt
    keepSky() { if (on) { saved = scene.background; scene.background = sky; } },
    burst,
    update(dt, t) {
      for (let k = sparks.length - 1; k >= 0; k--) {
        const s = sparks[k]; s.life -= dt; s.v.y -= 6 * dt;
        s.m.position.addScaledVector(s.v, dt); s.m.rotation.set(t * s.spin, t * s.spin * 0.7, 0); s.m.material.opacity = Math.min(1, s.life);
        if (s.life <= 0) { scene.remove(s.m); s.m.material.dispose(); sparks.splice(k, 1); }
      }
      if (!on) return;
      for (let k = 0; k < N; k++) {
        pos[3 * k + 1] -= spd[k] * dt; pos[3 * k] += Math.sin(t * 0.8 + ph[k]) * 0.15 * dt;
        if (pos[3 * k + 1] < -0.3) reset(k, true);
      }
      snowGeo.attributes.position.needsUpdate = true;
      for (const b of bulbs) {
        const tw = Math.max(0, Math.sin(t * 2.2 + b.ph));
        if (b.big && !S.bits[b.i]) {          // Bit 0: warmweiß, leise glimmend
          b.m.material.color.copy(glass).multiplyScalar(0.55 + 0.2 * tw);
          b.halo.material.color.copy(glass); b.halo.material.opacity = 0.18 + 0.12 * tw;
        } else {
          const lit = b.big ? 1 : 0.45 + 0.55 * tw;
          b.m.material.color.copy(b.col).multiplyScalar(0.35 + 0.65 * lit);
          b.halo.material.color.copy(b.col); b.halo.material.opacity = (b.big ? 0.95 : 0.6) * lit;
        }
      }
      ribbons.forEach((r) => { const a = r.c.alpha ?? 1; r.mat.transparent = a < 0.999; r.mat.opacity = a; });
      trees.forEach((g, k) => { g.userData.star.rotation.y = t * 1.5 + k; g.userData.star.scale.setScalar(1 + 0.15 * Math.sin(t * 4 + k)); });
    },
  };
  return X;
}

// Glocken: Sinus mit Obertönen, langsam ausklingend
export function bell(freq, t0, len = 1.2, vol = 0.12) {
  const a = audio(), t = a.currentTime + t0;
  [[1, 1], [2.76, 0.35], [5.4, 0.12]].forEach(([m, v]) => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.value = freq * m;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len / m ** 0.3);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + 0.1);
  });
}
// „Jingle Bells“ (traditionell, gemeinfrei): E E E · E E E · E G C D E
export function jingleMelody() {
  const E = 659.3, G = 784, C = 523.3, D = 587.3;
  [[E, 0], [E, 0.18], [E, 0.36], [E, 0.72], [E, 0.9], [E, 1.08], [E, 1.44], [G, 1.62], [C, 1.8], [D, 2.0], [E, 2.2]]
    .forEach(([f, t]) => bell(f, t, t === 2.2 ? 1.6 : 0.7, 0.1));
}
// Schellen: kurzes, hohes Rauschen
export function sleigh(vol = 0.05) {
  const a = audio(), len = 0.18, buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, 3) * (1 + Math.sin(k / 9));
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'highpass'; f.frequency.value = 5500; g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination); src.start();
}
