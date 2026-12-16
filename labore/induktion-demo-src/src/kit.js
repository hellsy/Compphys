/* 3D-Bausteine: Materialien, Buchsen, Kabel mit Bananensteckern, Messgerät, Netzgerät, Pfeile, Beschriftungen. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
export const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

export const MAT = {
  copper: new THREE.MeshStandardMaterial({ color: 0xc4733a, metalness: 0.85, roughness: 0.32 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a75a, metalness: 0.9, roughness: 0.3 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x8c949e, metalness: 0.75, roughness: 0.45 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xcfd4da, metalness: 0.9, roughness: 0.22 }),
  housing: new THREE.MeshStandardMaterial({ color: 0x39424f, metalness: 0.1, roughness: 0.55 }),
  housingLight: new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 0.05, roughness: 0.6 }),
  plastic: new THREE.MeshStandardMaterial({ color: 0x2b313a, metalness: 0.05, roughness: 0.6 }),
  former: new THREE.MeshStandardMaterial({ color: 0x5b6b80, metalness: 0.05, roughness: 0.55, side: THREE.DoubleSide }),
  red: new THREE.MeshStandardMaterial({ color: 0xc8202a, metalness: 0.05, roughness: 0.45 }),
  black: new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: 0.05, roughness: 0.5 }),
  wood: new THREE.MeshStandardMaterial({ color: 0xc89d6a, metalness: 0.0, roughness: 0.75 }),
  hole: new THREE.MeshBasicMaterial({ color: 0x050505 }),
};
export const CABLE = { red: 0xc8202a, black: 0x1b1d22 };

export function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData = { canvas: c, g };
  return t;
}
export function redraw(tex, draw) {
  const { canvas, g } = tex.userData;
  g.clearRect(0, 0, canvas.width, canvas.height);
  draw(g, canvas.width, canvas.height);
  tex.needsUpdate = true;
}

/* Beschriftung, die immer zur Kamera zeigt */
export function label(text, { color = "#ffffff", bg = null, size = 0.03, weight = 700, font = FONT } = {}) {
  const tex = canvasTexture(1024, 128, () => {});
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false });
  const s = new THREE.Sprite(mat);
  s.renderOrder = 10;
  s.userData.set = (t, col = color, b = bg) => {
    if (s.userData.txt === t + col + b) return;
    s.userData.txt = t + col + b;
    redraw(tex, (g, w, h) => {
      g.font = `${weight} 64px ${font}`;
      const tw = Math.min(w - 8, g.measureText(t).width + (b ? 40 : 0));
      if (b) { g.fillStyle = b; roundRect(g, (w - tw) / 2, 22, tw, 84, 20); g.fill(); }
      g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(t, w / 2, h / 2 + 3);
    });
  };
  s.userData.set(text);
  s.scale.set(size * 8, size, 1);
  s.userData.size = (h) => s.scale.set(h * 8, h, 1);
  return s;
}
export function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }

/* Dicker Pfeil: set(Ursprung, Richtung, Länge) */
export function arrow(color, radius = 0.004) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.1, roughness: 0.4, emissive: color, emissiveIntensity: 0.25 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), mat);
  const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.6, radius * 7, 16), mat);
  grp.add(shaft, head);
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  grp.userData.set = (o, dir, len) => {
    if (len < 0.004) { grp.visible = false; return; }
    grp.visible = true;
    const d = dir.clone().normalize();
    q.setFromUnitVectors(up, d);
    grp.position.copy(o); grp.quaternion.copy(q);
    const hl = Math.min(radius * 7, len * 0.5);
    shaft.scale.set(1, len - hl, 1); shaft.position.set(0, (len - hl) / 2, 0);
    head.position.set(0, len - hl / 2, 0); head.scale.setScalar(hl / (radius * 7));
  };
  return grp;
}

/* 4-mm-Buchse, Öffnung zeigt entlang +y der Gruppe */
export function socket(colorMat) {
  const g = new THREE.Group();
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 6), MAT.steel);
  nut.position.y = 0.002;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0072, 0.012, 24), colorMat);
  collar.position.y = 0.010;
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0005, 16), MAT.hole);
  hole.position.y = 0.0163;
  g.add(nut, collar, hole);
  g.userData.top = new THREE.Vector3(0, 0.016, 0);
  return g;
}
export function socketPoint(sock) {
  sock.updateWorldMatrix(true, false);
  const p = sock.userData.top.clone().applyMatrix4(sock.matrixWorld);
  const n = new THREE.Vector3(0, 1, 0).transformDirection(sock.matrixWorld);
  return { p, n };
}

/* Kabel mit Bananensteckern zwischen zwei Buchsen */
export function cable(colorHex) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.0, roughness: 0.55 });
  const plugMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.05, roughness: 0.35 });
  const mk = () => {
    const p = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0055, 0.03, 20), plugMat);
    body.position.y = 0.015 + 0.004;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0062, 0.012, 20), plugMat);
    grip.position.y = 0.04;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.008, 12), MAT.steel);
    pin.position.y = 0.0;
    p.add(body, grip, pin);
    return p;
  };
  const pa = mk(), pb = mk();
  grp.add(pa, pb);
  let tube = null;
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  grp.userData.connect = (A, B, sag = 0.06) => {
    for (const [pl, S] of [[pa, A], [pb, B]]) {
      q.setFromUnitVectors(up, S.n); pl.quaternion.copy(q); pl.position.copy(S.p).addScaledVector(S.n, 0.002);
    }
    const a0 = A.p.clone().addScaledVector(A.n, 0.045), a1 = A.p.clone().addScaledVector(A.n, 0.085);
    const b0 = B.p.clone().addScaledVector(B.n, 0.045), b1 = B.p.clone().addScaledVector(B.n, 0.085);
    const mid = a1.clone().add(b1).multiplyScalar(0.5);
    mid.y = Math.max(0.006, Math.min(a1.y, b1.y) - sag);
    const m1 = a1.clone().lerp(mid, 0.5); m1.y = Math.max(0.006, m1.y - sag * 0.4);
    const m2 = b1.clone().lerp(mid, 0.5); m2.y = Math.max(0.006, m2.y - sag * 0.4);
    const curve = new THREE.CatmullRomCurve3([a0, a1, m1, mid, m2, b1, b0], false, "centripetal");
    if (tube) { grp.remove(tube); tube.geometry.dispose(); }
    tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.0028, 10, false), mat);
    tube.castShadow = true;
    grp.add(tube);
  };
  return grp;
}

/* Demonstrations-Messgerät (Drehspulinstrument, Nullpunkt in der Mitte) */
export function meter() {
  const grp = new THREE.Group();
  const W = 0.30, H = 0.315, D = 0.09;
  const box = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, 0.012), MAT.housing);
  box.position.set(0, H / 2, 0); box.castShadow = true; box.receiveShadow = true;
  grp.add(box);
  // Skalenblatt
  const dialTex = canvasTexture(1024, 600, () => {});
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.03, 0.145), new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.7 }));
  dial.position.set(0, H - 0.015 - 0.0725, D / 2 + 0.0008);
  grp.add(dial);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.03, 0.145), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.05, metalness: 0, clearcoat: 1 }));
  glass.position.copy(dial.position); glass.position.z += 0.006;
  grp.add(glass);
  // Zeiger (Drehpunkt unten in der Mitte des Skalenblatts)
  const pivotY = dial.position.y - 0.0725 + 0.016;
  const piv = new THREE.Group();
  piv.position.set(0, pivotY, D / 2 + 0.003);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.112, 0.0008), new THREE.MeshBasicMaterial({ color: 0xc0261c }));
  needle.position.y = 0.056;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 24), MAT.black);
  hub.rotation.x = Math.PI / 2;
  piv.add(needle, hub);
  grp.add(piv);
  // Kleiner Oszilloskop-Bildschirm unter der Skala: zeigt U(t) live
  const scopeTex = canvasTexture(768, 232, (g, w, h) => { g.fillStyle = "#0c1712"; g.fillRect(0, 0, w, h); });
  const scope = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.03, 0.082), new THREE.MeshBasicMaterial({ map: scopeTex, toneMapped: false }));
  scope.position.set(0, 0.109, D / 2 + 0.0008);
  grp.add(scope);
  // Frontleiste mit Buchsen
  const panelTex = canvasTexture(512, 96, (g, w, h) => {
    g.fillStyle = "#2c333d"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#d8dde4"; g.font = `600 30px ${FONT}`; g.textBaseline = "middle"; g.textAlign = "left";
    g.fillText("Spannungsmesser", 24, h / 2);
    g.textAlign = "center"; g.font = `700 30px ${FONT}`;
    g.fillText("+", w * 0.70, 26); g.fillText("COM", w * 0.86, 26);
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.03, 0.054), new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.7 }));
  panel.position.set(0, 0.036, D / 2 + 0.0008);
  grp.add(panel);
  const sr = socket(MAT.red), sb = socket(MAT.black);
  for (const [s, fx] of [[sr, 0.70], [sb, 0.86]]) {
    s.rotation.x = Math.PI / 2;
    s.position.set(-W / 2 + 0.015 + (W - 0.03) * fx, 0.026, D / 2);
    grp.add(s);
  }
  // Füße, leicht nach hinten gekippt aufgestellt
  grp.rotation.x = -0.12;
  let range = null;
  grp.userData = {
    sockets: { red: sr, black: sb },
    scope: scopeTex,
    setTh(th) { piv.rotation.z = -th * 50 * Math.PI / 180; },
    setRange(r) {
      if (r === range) return; range = r;
      redraw(dialTex, (g, w, h) => drawDial(g, w, h, r));
    },
  };
  grp.userData.setRange(0.1);
  return grp;
}
function drawDial(g, w, h, range) {
  g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, w, h);
  const px = w / 2, py = h - 40, r = h * 0.70, amax = 50 * Math.PI / 180;
  g.lineWidth = 10; g.globalAlpha = 0.28;
  g.strokeStyle = "#c0392b"; g.beginPath(); g.arc(px, py, r - 18, -Math.PI / 2 - amax, -Math.PI / 2); g.stroke();
  g.strokeStyle = "#2b52c4"; g.beginPath(); g.arc(px, py, r - 18, -Math.PI / 2, -Math.PI / 2 + amax); g.stroke();
  g.globalAlpha = 1;
  g.strokeStyle = "#1a1f29"; g.lineWidth = 4;
  g.beginPath(); g.arc(px, py, r, -Math.PI / 2 - amax, -Math.PI / 2 + amax); g.stroke();
  const R = range * 1000;
  for (let i = -20; i <= 20; i++) {
    const a = -Math.PI / 2 + i / 20 * amax, major = i % 5 === 0;
    const r2 = r + (major ? 34 : 18);
    g.lineWidth = major ? 4 : 2;
    g.beginPath(); g.moveTo(px + Math.cos(a) * r, py + Math.sin(a) * r); g.lineTo(px + Math.cos(a) * r2, py + Math.sin(a) * r2); g.stroke();
    if (major) {
      g.fillStyle = "#1a1f29"; g.font = `600 38px ${MONO}`; g.textAlign = "center"; g.textBaseline = "middle";
      const v = Math.round(i / 20 * R);
      g.fillText(v === 0 ? "0" : (v > 0 ? "+" + v : "−" + (-v)), px + Math.cos(a) * (r2 + 34), py + Math.sin(a) * (r2 + 30));
    }
  }
  g.fillStyle = "#3a4352"; g.font = `700 50px ${FONT}`; g.textAlign = "center";
  g.fillText("mV", px, py - r * 0.42);
  g.font = `500 30px ${FONT}`; g.fillStyle = "#5a6476";
  g.fillText(`Messbereich ±${R} mV`, px, py - r * 0.42 + 52);
}

/* Netzgerät mit Anzeige, Kippschalter und Buchsen */
export function supply() {
  const grp = new THREE.Group();
  const W = 0.26, H = 0.13, D = 0.18;
  const box = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, 0.01), MAT.housing);
  box.position.set(0, H / 2, 0); box.castShadow = true; box.receiveShadow = true;
  grp.add(box);
  const faceTex = canvasTexture(1024, 512, (g, w, h) => {
    g.fillStyle = "#323a46"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#d8dde4"; g.font = `700 52px ${FONT}`; g.textBaseline = "top"; g.textAlign = "left";
    g.fillText("Netzgerät", 40, 28);
    g.font = `600 34px ${FONT}`; g.textAlign = "center";
    g.fillText("EIN", w * 0.79, 70); g.fillText("AUS", w * 0.79, 420);
    g.fillText("+", w * 0.30, 330); g.fillText("−", w * 0.46, 330);
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.01, H - 0.01), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.7 }));
  face.position.set(0, H / 2, D / 2 + 0.0008);
  grp.add(face);
  const dispTex = canvasTexture(512, 160, () => {});
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.036), new THREE.MeshBasicMaterial({ map: dispTex, toneMapped: false }));
  disp.position.set(-W / 2 + 0.008 + 0.0575 + 0.012, H * 0.62, D / 2 + 0.0015);
  grp.add(disp);
  // Kippschalter (anklickbar)
  const swBase = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.008), MAT.black);
  swBase.position.set(W * 0.29, H * 0.5, D / 2 + 0.004);
  const lever = new THREE.Group();
  lever.position.set(W * 0.29, H * 0.5, D / 2 + 0.008);
  const lev = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.034, 0.016), MAT.red);
  lev.position.y = 0.012; lev.castShadow = true;
  lever.add(lev);
  grp.add(swBase, lever);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.05), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.copy(lever.position);
  grp.add(hit);
  const sr = socket(MAT.red), sb = socket(MAT.black);
  for (const [s, fx] of [[sr, 0.30], [sb, 0.46]]) {
    s.rotation.x = Math.PI / 2;
    s.position.set(-W / 2 + 0.005 + (W - 0.01) * fx, H * 0.22, D / 2);
    grp.add(s);
  }
  let last = "";
  grp.userData = {
    sockets: { red: sr, black: sb }, hit,
    set(on, txt) {
      lever.rotation.x = on ? -0.5 : 0.5;
      lev.material = on ? MAT.red : MAT.black;
      const key = on + txt;
      if (key === last) return; last = key;
      redraw(dispTex, (g, w, h) => {
        g.fillStyle = "#08130c"; g.fillRect(0, 0, w, h);
        g.fillStyle = on ? "#5df59a" : "#1f5a37"; g.font = `500 104px ${MONO}`; g.textBaseline = "middle"; g.textAlign = "right";
        g.fillText(txt, w - 24, h / 2 + 6);
      });
    },
  };
  grp.userData.set(false, "0,0 A");
  return grp;
}

/* Holztisch */
export function table(w = 2.4, d = 1.3) {
  const tex = canvasTexture(1024, 512, (g, W, H) => {
    g.fillStyle = "#c79b67"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) {
      const y = Math.random() * H;
      g.strokeStyle = `rgba(${90 + Math.random() * 40},${55 + Math.random() * 30},${25},${0.06 + Math.random() * 0.08})`;
      g.lineWidth = 1 + Math.random() * 3;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= W; x += 64) g.lineTo(x, y + Math.sin(x / 140 + i) * 4);
      g.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 1);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
  m.position.y = -0.02; m.receiveShadow = true;
  return m;
}
