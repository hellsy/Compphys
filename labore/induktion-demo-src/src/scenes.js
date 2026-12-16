/* Die drei 3D-Aufbauten. Jede Szene: group, view (Kamera), pick (anklick- und ziehbare Teile), update(). */
import * as THREE from "three";
import { MAT, CABLE, socket, socketPoint, cable, meter, supply, label, arrow, canvasTexture, FONT, MONO, roundRect } from "./kit.js";
import { M1, R2, M3, MAT as RMAT, RG, m3Field, clamp } from "./physics.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ===================== Versuch 1: Magnet und Spule ===================== */
export function sceneMagnet() {
  const grp = new THREE.Group();
  const yA = 0.105;
  // Grundplatte und Stützen
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.13), MAT.housingLight);
  base.position.set(0, 0.006, 0); base.castShadow = base.receiveShadow = true;
  grp.add(base);
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.045, 0.03), MAT.former);
    post.position.set(s * 0.066, 0.012 + 0.0225, 0); post.castShadow = true;
    grp.add(post);
  }
  // Spulenkörper (offenes Rohr) mit Flanschen
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.124, 40, 1, true), MAT.former);
  tube.rotation.z = Math.PI / 2; tube.position.y = yA;
  grp.add(tube);
  const flangeGeo = new THREE.RingGeometry(0.03, 0.058, 48);
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.008, 48, 1, true), MAT.former);
    f.rotation.z = Math.PI / 2; f.position.set(s * 0.066, yA, 0); f.castShadow = true;
    const face1 = new THREE.Mesh(flangeGeo, MAT.former); face1.rotation.y = Math.PI / 2; face1.position.set(s * 0.066 + 0.004, yA, 0);
    const face2 = new THREE.Mesh(flangeGeo, MAT.former); face2.rotation.y = -Math.PI / 2; face2.position.set(s * 0.066 - 0.004, yA, 0);
    grp.add(f, face1, face2);
  }
  // Wicklung als Kupferwendel (Windungszahl wird angedeutet)
  let coil = null;
  const buildCoil = (N) => {
    if (coil) { grp.remove(coil); coil.geometry.dispose(); }
    const turns = N <= 300 ? 16 : N <= 600 ? 24 : 34, layers = N <= 300 ? 1 : N <= 600 ? 2 : 3;
    const pts = [];
    for (let L = 0; L < layers; L++) {
      const r = 0.0335 + L * 0.0062, dir = L % 2 ? -1 : 1;
      for (let i = 0; i <= turns * 32; i++) {
        const u = i / (turns * 32), a = u * turns * Math.PI * 2;
        const x = dir * (-0.058 + 0.116 * u);
        pts.push(V(x, yA + r * Math.cos(a), r * Math.sin(a)));
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    coil = new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length, Math.min(0.0029, 0.058 / turns), 8, false), MAT.copper);
    coil.castShadow = true;
    coil.userData.curve = curve;
    grp.add(coil);
  };
  buildCoil(M1.N);
  // Buchsen auf der Grundplatte
  const sR = socket(MAT.red), sB = socket(MAT.black);
  sR.position.set(0.045, 0.012, 0.045); sB.position.set(0.08, 0.012, 0.045);
  grp.add(sR, sB);
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xc4733a, metalness: 0.7, roughness: 0.4 });
  for (const [x0, s] of [[-0.058, sR], [0.058, sB]]) {
    const c = new THREE.CatmullRomCurve3([V(x0, yA - 0.04, 0.02), V(x0 * 0.9, 0.03, 0.04), V(s.position.x, 0.02, s.position.z - 0.012)]);
    const w = new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.0012, 6), wireMat);
    grp.add(w);
  }
  // Magnet
  const mag = new THREE.Group();
  const mkHalf = (col, letter) => {
    const t = canvasTexture(256, 128, (g, w, h) => {
      g.fillStyle = col; g.fillRect(0, 0, w, h);
      g.fillStyle = "#ffffff"; g.font = `800 96px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(letter, w / 2, h / 2 + 6);
    });
    const plain = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.15 });
    const lab = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.15 });
    return new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.022), [plain, plain, lab, plain, lab, lab]);
  };
  const halfN = mkHalf("#c8202a", "N"), halfS = mkHalf("#1f8a4c", "S");
  halfN.castShadow = halfS.castShadow = true;
  mag.add(halfN, halfS);
  // Unsichtbare, größere Greiffläche für den Finger
  mag.add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.06), new THREE.MeshBasicMaterial({ visible: false })));
  mag.position.y = yA;
  grp.add(mag);
  const hint = label("Magnet ziehen", { color: "#ffffff", bg: "rgba(24,32,45,0.78)", size: 0.024, weight: 600 });
  grp.add(hint);
  // Messgerät
  const mtr = meter();
  mtr.position.set(0.34, 0, -0.2); mtr.rotation.y = -0.42;
  grp.add(mtr);
  const cR = cable(CABLE.red), cB = cable(CABLE.black);
  grp.add(cR, cB);
  // Strom in der Spule (Punkte entlang der Wendel) und Pole
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a });
  const dots = [];
  for (let i = 0; i < 40; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 10, 8), dotMat); dots.push(d); grp.add(d); }
  const poleL = label("N", { color: "#fff", bg: "#c8202a", size: 0.035 }), poleR = label("S", { color: "#fff", bg: "#1f8a4c", size: 0.035 });
  poleL.position.set(-0.09, yA + 0.085, 0); poleR.position.set(0.09, yA + 0.085, 0);
  grp.add(poleL, poleR);

  let cabled = false, lastN = M1.N;
  const S = {
    group: grp,
    view: { pos: V(-0.02, 0.33, 0.62), target: V(0.05, 0.125, -0.07) },
    scope: mtr.userData.scope, narrowZoom: 0.85,
    drag: [{ obj: mag, axis: "x", get: () => M1.xm, set: (x) => { M1.target = clamp(x, M1.xmin, M1.xmax); }, start: () => { M1.drag = true; M1.osc = false; M1.auto = null; M1.touched = true; M1.Umax = 0; }, end: () => { M1.drag = false; } }],
    click: [],
    update(opt) {
      if (!cabled) {
        grp.updateMatrixWorld(true);
        cR.userData.connect(socketPoint(sR), socketPoint(mtr.userData.sockets.red), 0.05);
        cB.userData.connect(socketPoint(sB), socketPoint(mtr.userData.sockets.black), 0.08);
        cabled = true;
      }
      if (M1.N !== lastN) { buildCoil(M1.N); lastN = M1.N; }
      mag.position.x = M1.xm;
      halfN.position.x = M1.pol * 0.025; halfS.position.x = -M1.pol * 0.025;
      hint.visible = !M1.touched; hint.position.set(M1.xm, yA + 0.045, 0);
      mtr.userData.setRange(M1.range); mtr.userData.setTh(M1.th);
      const rel = M1.U / M1.range;
      const showDots = opt.dots && Math.abs(rel) > 0.03;
      dots.forEach((d, i) => {
        d.visible = showDots;
        if (showDots && coil) { const u = ((((i / dots.length + M1.dotPh * 0.08) % 1) + 1) % 1); d.position.copy(coil.userData.curve.getPointAt(u)); }
      });
      // U > 0: dΦ/dt > 0, induziertes Feld nach links → links Nordpol
      const showP = opt.poles && Math.abs(rel) > 0.03;
      poleL.visible = poleR.visible = showP;
      if (showP) {
        poleL.userData.set(rel > 0 ? "N" : "S", "#fff", rel > 0 ? "#c8202a" : "#1f8a4c");
        poleR.userData.set(rel > 0 ? "S" : "N", "#fff", rel > 0 ? "#1f8a4c" : "#c8202a");
        poleL.material.opacity = poleR.material.opacity = clamp(Math.abs(rel) * 2.5, 0.35, 1);
      }
    },
  };
  return S;
}

/* ===================== Versuch 2: Thomsonscher Ring ===================== */
export function sceneRing() {
  const grp = new THREE.Group();
  const baseH = 0.05, coilH = 0.16, coilTop = baseH + coilH, coreW = 0.036;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, baseH, 0.2), MAT.housing);
  base.position.y = baseH / 2; base.castShadow = base.receiveShadow = true;
  grp.add(base);
  const coilTex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = "#b8662f"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) { g.fillStyle = "rgba(255,210,160,0.35)"; g.fillRect(0, y, w, 3); g.fillStyle = "rgba(60,25,5,0.35)"; g.fillRect(0, y + 5, w, 2); }
  });
  const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, coilH, 64), [new THREE.MeshStandardMaterial({ map: coilTex, metalness: 0.6, roughness: 0.38 }), MAT.former, MAT.former]);
  coil.position.y = baseH + coilH / 2; coil.castShadow = true;
  grp.add(coil);
  const capGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.008, 64);
  for (const y of [baseH + 0.004, coilTop - 0.002]) { const c = new THREE.Mesh(capGeo, MAT.former); c.position.y = y; grp.add(c); }
  const coreTex = canvasTexture(64, 512, (g, w, h) => {
    g.fillStyle = "#8f98a3"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x, 0, 1, h); }
  });
  const coreLen = coilH + RG.zc + 0.01;
  const core = new THREE.Mesh(new THREE.BoxGeometry(coreW, coreLen, coreW), new THREE.MeshStandardMaterial({ map: coreTex, metalness: 0.7, roughness: 0.42 }));
  core.position.y = baseH + coreLen / 2; core.castShadow = true;
  grp.add(core);
  // Ring
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xc3cad3, metalness: 0.9, roughness: 0.25 });
  let ring = null, ringKind = "";
  const buildRing = () => {
    const kind = R2.mat === "slit" ? "slit" : "full";
    if (kind === ringKind) return;
    if (ring) { grp.remove(ring); ring.geometry.dispose(); }
    ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0065, 20, 72, kind === "slit" ? Math.PI * 2 - 0.22 : Math.PI * 2), ringMat);
    ring.rotation.x = Math.PI / 2; ring.castShadow = true;
    grp.add(ring); ringKind = kind;
  };
  buildRing();
  // Maßstab hinter dem Aufbau
  const rulerTex = canvasTexture(256, 2048, (g, w, h) => {
    g.fillStyle = "#f4efe2"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1a1f29"; g.textAlign = "left"; g.textBaseline = "middle";
    for (let k = 0; k <= 100; k++) {
      const y = h - 20 - k * (h - 40) / 100;
      const L = k % 10 === 0 ? 90 : k % 5 === 0 ? 60 : 30;
      g.fillRect(0, y - (k % 10 === 0 ? 2 : 1), L, k % 10 === 0 ? 4 : 2);
      if (k % 10 === 0) { g.font = `700 52px ${FONT}`; g.fillText(String(k), 104, y); }
    }
    g.font = `600 40px ${FONT}`; g.fillText("cm", 170, h - 20 - 5 * (h - 40) / 100);
  });
  const rulerH = 1.0 * 2048 / (2048 - 40);
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.06, rulerH, 0.01), [MAT.housingLight, MAT.housingLight, MAT.housingLight, MAT.housingLight, new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.8 }), MAT.housingLight]);
  ruler.position.set(0.15, coilTop + rulerH / 2 - 20 / 2048 * rulerH, -0.07);
  ruler.castShadow = true;
  const rulerFoot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.08), MAT.housing);
  rulerFoot.position.set(0.15, 0.006, -0.07);
  const rulerPost = new THREE.Mesh(new THREE.BoxGeometry(0.02, coilTop, 0.01), MAT.housingLight);
  rulerPost.position.set(0.15, coilTop / 2, -0.07);
  grp.add(ruler, rulerFoot, rulerPost);
  const maxMark = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.003, 0.014), new THREE.MeshBasicMaterial({ color: 0xe0561b }));
  const maxLab = label("max", { color: "#ffffff", bg: "#e0561b", size: 0.032, weight: 700 });
  grp.add(maxMark, maxLab);
  // Netzgerät und Kabel
  const sup = supply();
  sup.position.set(0.42, 0, 0.02); sup.rotation.y = -0.6;
  grp.add(sup);
  const sR = socket(MAT.red), sB = socket(MAT.black);
  sR.position.set(0.08, baseH, 0.07); sB.position.set(0.108, baseH, 0.07);
  grp.add(sR, sB);
  const cR = cable(CABLE.red), cB = cable(CABLE.black);
  grp.add(cR, cB);
  // Pfeile für Magnetfelder
  const aCoil = arrow(0x18865a, 0.005), aRing = arrow(0xe0561b, 0.005);
  const lCoil = label("B Spule", { color: "#18865a", bg: "rgba(255,255,255,0.9)", size: 0.034 });
  const lRing = label("B Ring", { color: "#e0561b", bg: "rgba(255,255,255,0.9)", size: 0.034 });
  grp.add(aCoil, aRing, lCoil, lRing);
  // Nebel beim gekühlten Ring
  const fogMat = new THREE.SpriteMaterial({ color: 0xdfeeff, transparent: true, opacity: 0.35, depthWrite: false });
  const fog = [];
  for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(fogMat.clone()); s.scale.setScalar(0.025); fog.push(s); grp.add(s); }
  let cabled = false;
  const tmp = new THREE.Color();
  const S = {
    group: grp,
    view: { pos: V(0.52, 0.46, 1.08), target: V(0.13, 0.3, 0.04) },
    drag: [],
    click: [{ obj: sup.userData.hit, fn: () => S.onSwitch && S.onSwitch() }],
    narrowZoom: 0.85,
    ringWorld: () => V(0, coilTop + R2.z + 0.0065, 0),
    update(opt) {
      if (!cabled) {
        grp.updateMatrixWorld(true);
        cR.userData.connect(socketPoint(sR), socketPoint(sup.userData.sockets.red), 0.04);
        cB.userData.connect(socketPoint(sB), socketPoint(sup.userData.sockets.black), 0.06);
        cabled = true;
      }
      buildRing();
      ring.position.set(0, coilTop + R2.z + 0.0065, 0);
      ring.rotation.z = R2.mat === "slit" ? -Math.PI / 2 - 0.11 : 0;
      const m = RMAT[R2.mat];
      const warm = clamp((R2.T - 30) / 150, 0, 1), cold = clamp(-R2.T / 150, 0, 1);
      tmp.setHex(m.col).lerp(new THREE.Color(0xff5a1f), warm * 0.7).lerp(new THREE.Color(0xdcebff), cold * 0.6);
      ringMat.color.copy(tmp);
      ringMat.emissive.setHex(0xff3300); ringMat.emissiveIntensity = clamp((R2.T - 80) / 300, 0, 0.6);
      sup.userData.set(R2.on, (R2.ac ? "~ " : "= ") + R2.I0.toFixed(1).replace(".", ",") + " A");
      // Maximalhöhe
      const showMax = R2.zmax > 0.01 && R2.zmax <= 1.0;
      maxMark.visible = maxLab.visible = showMax;
      if (showMax) {
        maxMark.position.set(0.15, coilTop + R2.zmax, -0.063);
        maxLab.position.set(0.27, coilTop + R2.zmax, -0.063);
        maxLab.userData.set("max " + Math.round(R2.zmax * 100) + " cm", "#ffffff", "#e0561b");
      }
      // Pfeile
      const rel = R2.I / 10, relR = R2.Ir / 600;
      const show = opt.arrows;
      aCoil.visible = lCoil.visible = show && Math.abs(rel) > 0.02;
      aRing.visible = lRing.visible = show && Math.abs(relR) > 0.03;
      if (aCoil.visible) {
        const L = clamp(Math.abs(rel), 0, 1) * 0.12, y0 = baseH + coilH / 2;
        aCoil.userData.set(V(-0.11, y0 - Math.sign(rel) * L / 2, 0.04), V(0, Math.sign(rel), 0), L);
        lCoil.position.set(-0.17, y0, 0.04);
      }
      if (aRing.visible) {
        const L = clamp(Math.abs(relR), 0, 1) * 0.1, y0 = coilTop + R2.z;
        aRing.userData.set(V(-0.075, y0 - Math.sign(relR) * L / 2, 0.04), V(0, Math.sign(relR), 0), L);
        lRing.position.set(-0.13, y0 + 0.03, 0.04);
      }
      const now = performance.now() / 1000;
      fog.forEach((s, i) => {
        s.visible = cold > 0.2;
        const ph = (now * 0.6 + i / fog.length) % 1, a = i * 2.4;
        s.position.set(Math.cos(a) * 0.04, coilTop + R2.z - ph * 0.06, Math.sin(a) * 0.04);
        s.material.opacity = 0.4 * cold * (1 - ph); s.scale.setScalar(0.015 + ph * 0.03);
      });
    },
  };
  return S;
}

/* ===================== Versuch 3: Leiter im Magnetfeld ===================== */
export function sceneRails() {
  const grp = new THREE.Group();
  const railY = 0.068, gapTop = 0.14, poleD = 0.28, poleW = 2 * M3.half, yokeZ = -0.2;
  // Elektromagnet: unterer und oberer Polschuh, Joch hinten, Spule am Joch
  const lowP = new THREE.Mesh(new THREE.BoxGeometry(poleW, 0.045, poleD), MAT.iron);
  lowP.position.set(0, 0.0225, 0); lowP.castShadow = lowP.receiveShadow = true;
  const ironGlass = MAT.iron.clone(); ironGlass.transparent = true; ironGlass.opacity = 0.5; ironGlass.depthWrite = false;
  const upP = new THREE.Mesh(new THREE.BoxGeometry(poleW, 0.04, poleD), ironGlass);
  upP.position.set(0, gapTop + 0.02, 0); upP.castShadow = true;
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.1), MAT.iron); armL.position.set(0, 0.0225, yokeZ + 0.02);
  const armU = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.1), MAT.iron); armU.position.set(0, gapTop + 0.02, yokeZ + 0.02);
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, gapTop + 0.04, 0.05), MAT.iron); yoke.position.set(0, (gapTop + 0.04) / 2, yokeZ);
  for (const o of [armL, armU, yoke]) o.castShadow = true;
  const emCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.08, 48), MAT.copper);
  emCoil.position.set(0, 0.045 + 0.0475, yokeZ); emCoil.castShadow = true;
  grp.add(lowP, upP, armL, armU, yoke, emCoil);
  const poleTag = (y) => {
    const t = canvasTexture(256, 128, () => {});
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.03), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
    m.position.set(-poleW / 2 + 0.04, y, poleD / 2 + 0.0008);
    m.userData.set = (txt, col) => redrawTag(t, txt, col);
    grp.add(m); return m;
  };
  const tagU = poleTag(gapTop + 0.02), tagL = poleTag(0.0225);
  // Isolierte Schienenhalter und Schienen
  const postGeo = new THREE.BoxGeometry(0.04, railY - 0.004, 0.06);
  const posts = [];
  for (const x of [-0.45, 0.45]) for (const s of [-1, 1]) {
    const p = new THREE.Mesh(postGeo, MAT.plastic); p.castShadow = true; p.userData.x = x; p.userData.s = s; posts.push(p); grp.add(p);
  }
  const railGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.92, 20);
  const rails = [-1, 1].map(() => { const r = new THREE.Mesh(railGeo, MAT.brass); r.rotation.z = Math.PI / 2; r.castShadow = true; grp.add(r); return r; });
  const sockets = [socket(MAT.red), socket(MAT.black)];
  sockets.forEach((s) => grp.add(s));
  // Stab mit Griff
  const rod = new THREE.Group();
  const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 1, 24), MAT.copper);
  rodMesh.rotation.x = Math.PI / 2; rodMesh.castShadow = true;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.11, 20), MAT.black);
  grip.rotation.x = Math.PI / 2; grip.castShadow = true;
  const gripHit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.4), new THREE.MeshBasicMaterial({ visible: false }));
  rod.add(rodMesh, grip, gripHit);
  rod.position.y = railY + 0.0095;
  grp.add(rod);
  const hint = label("Stab am Griff ziehen", { color: "#ffffff", bg: "rgba(24,32,45,0.78)", size: 0.026, weight: 600 });
  grp.add(hint);
  // Feldpfeile zwischen den Polschuhen
  const fArrows = [];
  for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 1; iz++) {
    const a = arrow(0x18865a, 0.0028); a.userData.p = V(ix * 0.06, 0, iz * 0.09);
    a.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; } });
    fArrows.push(a); grp.add(a);
  }
  // Ladungen, Strompunkte, Kraft- und Geschwindigkeitspfeil
  const qP = label("+", { color: "#ffffff", bg: "#c8202a", size: 0.034 }), qM = label("−", { color: "#ffffff", bg: "#2b52c4", size: 0.034 });
  grp.add(qP, qM);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0x2b6bff });
  const dots = [0, 1, 2, 3, 4].map(() => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 10, 8), dotMat); grp.add(d); return d; });
  const aF = arrow(0xe0561b, 0.0055), aV = arrow(0x2b52c4, 0.004);
  const lF = label("F", { color: "#e0561b", size: 0.035 }), lV = label("v", { color: "#2b52c4", size: 0.035 });
  grp.add(aF, aV, lF, lV);
  // Messgerät / Netzgerät links
  const mtr = meter(); mtr.position.set(-0.68, 0, -0.06); mtr.rotation.y = 0.5;
  const sup = supply(); sup.position.set(-0.66, 0, 0.0); sup.rotation.y = 0.55;
  grp.add(mtr, sup);
  const cR = cable(CABLE.red), cB = cable(CABLE.black);
  grp.add(cR, cB);
  let geomKey = "";
  const S = {
    group: grp,
    view: { pos: V(-0.2, 0.52, 1.02), target: V(-0.2, 0.06, -0.03) },
    scope: mtr.userData.scope,
    drag: [{ obj: gripHit, axis: "x", get: () => M3.x, set: (x) => { M3.target = clamp(x, M3.xmin, M3.xmax); }, start: () => { M3.drag = true; M3.auto = null; M3.touched = true; }, end: () => { M3.drag = false; } }],
    click: [{ obj: sup.userData.hit, fn: () => S.onSwitch && S.onSwitch() }],
    update(opt) {
      const l = M3.l, motor = M3.setup === "motor";
      const key = l + motor;
      if (key !== geomKey) {
        geomKey = key;
        posts.forEach((p) => p.position.set(p.userData.x, (railY - 0.004) / 2, p.userData.s * l / 2));
        rails.forEach((r, i) => r.position.set(0, railY, (i ? 1 : -1) * l / 2));
        // Buchsen auf den linken Haltern: rot hinten, schwarz vorn
        sockets[0].position.set(-0.45, railY - 0.004, -l / 2);
        sockets[1].position.set(-0.45, railY - 0.004, l / 2);
        rodMesh.scale.set(1, l + 0.03, 1);
        grip.position.set(0, 0, l / 2 + 0.015 + 0.055);
        gripHit.scale.set(1, 1, (l + 0.2) / 0.4); gripHit.position.z = 0.05;
        mtr.visible = !motor; sup.visible = motor;
        grp.updateMatrixWorld(true);
        const dev = motor ? sup : mtr;
        cR.userData.connect(socketPoint(sockets[0]), socketPoint(dev.userData.sockets.red), 0.04);
        cB.userData.connect(socketPoint(sockets[1]), socketPoint(dev.userData.sockets.black), 0.05);
      }
      rod.position.x = M3.x;
      hint.visible = !M3.touched; hint.position.set(M3.x, railY + 0.05, l / 2 + 0.1);
      mtr.userData.setRange(M3.range); mtr.userData.setTh(M3.th);
      sup.userData.set(M3.Ion, "= " + (M3.Ion ? M3.I : 0).toFixed(1).replace(".", ",") + " A");
      tagU.userData.set(M3.bs > 0 ? "N" : "S", M3.bs > 0 ? "#c8202a" : "#1f8a4c");
      tagL.userData.set(M3.bs > 0 ? "S" : "N", M3.bs > 0 ? "#1f8a4c" : "#c8202a");
      const yMid = (0.045 + gapTop) / 2;
      fArrows.forEach((a) => {
        a.visible = opt.field;
        if (opt.field) { const L = 0.07 * clamp(M3.B / 0.5, 0.3, 1); a.userData.set(V(a.userData.p.x, yMid + M3.bs * L / 2, a.userData.p.z), V(0, -M3.bs, 0), L); }
      });
      // Ladungstrennung (Messgerät): U > 0 heißt hinteres Ende positiv
      const rel = M3.U / M3.range;
      const showQ = !motor && opt.charges && Math.abs(rel) > 0.02;
      qP.visible = qM.visible = showQ;
      if (showQ) {
        const back = V(M3.x, railY + 0.03, -l / 2 + 0.008), front = V(M3.x, railY + 0.03, l / 2 - 0.008);
        qP.position.copy(rel > 0 ? back : front); qM.position.copy(rel > 0 ? front : back);
        const s = 0.026 + clamp(Math.abs(rel), 0, 1) * 0.02; qP.scale.set(s * 2, s, 1); qM.scale.set(s * 2, s, 1);
      }
      // Strom im Stab (Netzgerät): Is = +1 von hinten nach vorn
      const showI = motor && M3.Ion;
      dots.forEach((d, i) => {
        d.visible = showI;
        if (showI) { const u = ((((i / dots.length + M3.dotPh * 0.25 * M3.Is) % 1) + 1) % 1); d.position.set(M3.x, railY + 0.0095, -l / 2 + u * l); }
      });
      const yA = railY + 0.04;
      if (motor && Math.abs(M3.F) > 1e-4) {
        const L = clamp(Math.abs(M3.F) * 0.6, 0.03, 0.14);
        aF.userData.set(V(M3.x, yA, 0), V(Math.sign(M3.F), 0, 0), L); lF.visible = true;
        lF.position.set(M3.x + Math.sign(M3.F) * (L + 0.02), yA, 0);
      } else { aF.visible = false; lF.visible = false; }
      if (Math.abs(M3.v) > 0.01) {
        const L = clamp(Math.abs(M3.v) * 0.06, 0.03, 0.12);
        aV.userData.set(V(M3.x, railY + 0.012, l / 2 + 0.03), V(Math.sign(M3.v), 0, 0), L); lV.visible = true;
        lV.position.set(M3.x + Math.sign(M3.v) * (L + 0.018), railY + 0.012, l / 2 + 0.03);
      } else { aV.visible = false; lV.visible = false; }
    },
  };
  return S;
}
function redrawTag(t, txt, col) {
  if (t.userData.last === txt) return; t.userData.last = txt;
  const { canvas, g } = t.userData;
  g.fillStyle = col; g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = "#ffffff"; g.font = `800 96px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(txt, canvas.width / 2, canvas.height / 2 + 6);
  t.needsUpdate = true;
}
