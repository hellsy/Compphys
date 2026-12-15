// Learning video (visual journey, sequel to "The Riemann Hypothesis – a visual journey"):
// The Geometry of the Primes – why a surface made of integers might prove the Riemann hypothesis.
//
// Built with the video-baukasten (hellsy/video-baukasten):
//   python3 ../video-baukasten/audio.py voice primes-geometry/journey/primes_geometry.js
//   node ../video-baukasten/baukasten.js primes-geometry/journey/primes_geometry.js
//   python3 ../video-baukasten/audio.py mix primes-geometry/journey/primes_geometry.js
//
// Everything shown is computed, no integrator is involved (there is no time evolution):
//   * points of the curve y^2 = x^3 + x + 1 modulo p, counted exactly with a table of squares (all primes < 2000, p ≠ 2, 31)
//   * the zeros of its zeta function: roots of T^2 - a T + p with a = p + 1 - #points (closed formula)
//   * the quadratic form deg(m - nF) = m^2 - a m n + p n^2 as a live surface
//   * the first 300 zeta zeros (mpmath, make_zeros.py) and the sum of cos(γ t) over them (peaks at log p^k)
// The torus pictures of the product C × C are schematic (the real surface has four real dimensions).

// first 300 zeta zeros (imaginary parts), computed with mpmath by make_zeros.py
const ZEROS = [14.1347,21.0220,25.0109,30.4249,32.9351,37.5862,40.9187,43.3271,48.0052,49.7738,52.9703,56.4462,59.3470,60.8318,65.1125,67.0798,69.5464,72.0672,75.7047,77.1448,79.3374,82.9104,84.7355,87.4253,88.8091,92.4919,94.6513,95.8706,98.8312,101.3179,103.7255,105.4466,107.1686,111.0295,111.8747,114.3202,116.2267,118.7908,121.3701,122.9468,124.2568,127.5167,129.5787,131.0877,133.4977,134.7565,138.1160,139.7362,141.1237,143.1118,146.0010,147.4228,150.0535,150.9253,153.0247,156.1129,157.5976,158.8500,161.1890,163.0307,165.5371,167.1844,169.0945,169.9120,173.4115,174.7542,176.4414,178.3774,179.9165,182.2071,184.8745,185.5988,187.2289,189.4162,192.0267,193.0797,195.2654,196.8765,198.0153,201.2648,202.4936,204.1897,205.3947,207.9063,209.5765,211.6909,213.3479,214.5470,216.1695,219.0676,220.7149,221.4307,224.0070,224.9833,227.4214,229.3374,231.2502,231.9872,233.6934,236.5242,237.7698,239.5555,241.0492,242.8233,244.0709,247.1370,248.1020,249.5737,251.0149,253.0700,255.3063,256.3807,258.6104,259.8744,260.8051,263.5739,265.5579,266.6150,267.9219,269.9704,271.4941,273.4596,275.5875,276.4520,278.2507,279.2293,282.4651,283.2112,284.8360,286.6674,287.9119,289.5799,291.8463,293.5584,294.9654,295.5733,297.9793,299.8403,301.6493,302.6968,304.8644,305.7289,307.2195,310.1095,311.1651,312.4278,313.9853,315.4756,317.7348,318.8531,321.1601,322.1446,323.4670,324.8629,327.4439,329.0331,329.9532,331.4745,333.6454,334.2114,336.8419,338.3400,339.8582,341.0423,342.0549,344.6617,346.3479,347.2727,349.3163,350.4084,351.8786,353.4889,356.0176,357.1513,357.9527,359.7438,361.2894,363.3313,364.7360,366.2127,367.9936,368.9684,370.0509,373.0619,373.8649,375.8259,376.3241,378.4367,379.8730,381.4845,383.4435,384.9561,385.8613,387.2229,388.8461,391.4561,392.2451,393.4277,395.5829,396.3819,397.9187,399.9851,401.8392,402.8619,404.2364,405.1344,407.5815,408.9472,410.5139,411.9723,413.2627,415.0188,415.4552,418.3877,419.8614,420.6438,422.0767,423.7166,425.0699,427.2088,428.1279,430.3287,431.3013,432.1386,433.8892,436.1610,437.5817,438.6217,439.9184,441.6832,442.9045,444.3193,446.8606,447.4417,449.1485,450.1269,451.4033,453.9867,454.9747,456.3284,457.9039,459.5134,460.0879,462.0654,464.0573,465.6715,466.5703,467.4390,469.5360,470.7737,472.7992,473.8352,475.6003,476.7690,478.0753,478.9422,481.8303,482.8348,483.8514,485.5391,486.5287,488.3806,489.6618,491.3988,493.3144,493.9580,495.3588,496.4297,498.5808,500.3091,501.6044,502.2763,504.4998,505.4152,506.4642,508.8007,510.2642,511.5623,512.6231,513.6690,515.4351,517.5897,518.2342,520.1063,521.5252,522.4567,523.9605,525.0774,527.9036,528.4062,529.8062,530.8669,532.6882,533.7796,535.6643,537.0698,538.4285,540.2132,540.6314,541.8474];

// ------------------------------------------------------------------ number theory (exact)
const PRIMES = (() => { const n = 2000, s = new Uint8Array(n + 1), out = []; for (let i = 2; i <= n; i++) { if (s[i]) continue; out.push(i); for (let j = i * i; j <= n; j += i) s[j] = 1; } return out; })();
function curvePoints(p) {           // affine points (x, y) of y^2 = x^3 + x + 1 over F_p
  const pts = [];
  for (let x = 0; x < p; x++) { const f = (x * x % p * x + x + 1) % p; for (let y = 0; y < p; y++) if (y * y % p === f) pts.push([x, y]); }
  return pts;
}
function countPoints(p) {           // projective count: affine points + one point at infinity
  const sq = new Uint8Array(p); for (let y = 1; y < p; y++) sq[y * y % p] = 1;
  let n = 1; for (let x = 0; x < p; x++) { const f = (x * x % p * x + x + 1) % p; n += f === 0 ? 1 : sq[f] ? 2 : 0; }
  return n;
}
const EC = PRIMES.filter(p => p > 2 && p !== 31).map(p => { const N = countPoints(p); return { p, N, a: p + 1 - N, th: Math.acos((p + 1 - N) / (2 * Math.sqrt(p))) }; });
const P29 = curvePoints(29);
// sum over zeta zeros: peaks at t = log p^k (explicit formula); smooth taper so that the finite sum does not ring
const ZSUM = (() => { const g = ZEROS, G = g[g.length - 1], w = g.map(v => Math.cos(Math.PI / 2 * v / G * 0.98) ** 2), out = [];
  for (let t = 0.3; t <= 3.25; t += 0.0015) { let s = 0; for (let i = 0; i < g.length; i++) s -= w[i] * Math.cos(g[i] * t); out.push([t, s]); } return out; })();
const ZSMAX = Math.max(...ZSUM.map(v => v[1]));

// ------------------------------------------------------------------ small helpers
const fadeIn = (st, j, d = 0.8) => st.ap(j, d);
const inBeat = (st, j) => st.beat >= j;
function label(text, p3, dx, dy, font, col, alpha = 1, align = 'center') {
  const [x, y, z] = proj(p3); if (z > 1) return; ctx.save(); ctx.globalAlpha *= alpha; glow(N.bg, 8); T(text, x + dx, y + dy, font, col, align); ctx.restore();
}
function texAt(src, p3, dx, dy, size, col, alpha = 1) { const [x, y, z] = proj(p3); if (z <= 1) tex(src, x + dx, y + dy, size, col, alpha); }
function starField(S, n = 900, r = 70) {
  const pos = []; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1); pos.push(r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  S.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9fb0ff, size: 0.12, transparent: true, opacity: 0.55, depthWrite: false })));
}
function newScene(bloom, bokeh) { const S = new THREE.Scene(); S.environment = ENV; addLights(S); starField(S); setFX(S, { bloom, bokeh }); return S; }
function line3(points, color, opacity = 1) {
  const g = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity, depthWrite: false }));
}
function setLine(l, pts) { const a = l.geometry.attributes.position; pts.forEach((p, i) => a.setXYZ(i, p.x, p.y, p.z)); a.needsUpdate = true; l.geometry.computeBoundingSphere(); }
function pop(mesh, a) { const s = Math.max(1e-3, a); mesh.scale.setScalar(s); mesh.visible = a > 0.01; }

// ================================================================== scene 00: the critical line (3-D)
const STRIP = newScene([0.75, 0.55, 0.55], 0.0009);
const SX = 4, SZ = 0.5;                                    // world x = 4·Re(s), world z = -0.5·Im(s)
const floor0 = new THREE.Mesh(new THREE.PlaneGeometry(40, 120), new THREE.MeshStandardMaterial({ color: 0x0a1028, metalness: 0.15, roughness: 0.85, envMapIntensity: 0.1 }));
floor0.rotation.x = -Math.PI / 2; floor0.position.set(2, 0, -45); floor0.receiveShadow = true; STRIP.add(floor0);
const band0 = new THREE.Mesh(new THREE.PlaneGeometry(SX, 120), new THREE.MeshBasicMaterial({ color: 0x1a2a66, transparent: true, opacity: 0.28, depthWrite: false }));
band0.rotation.x = -Math.PI / 2; band0.position.set(SX / 2, 0.01, -45); STRIP.add(band0);
const crit0 = kurve([V3(SX / 2, 0.03, 8), V3(SX / 2, 0.03, -105)], { radius: 0.03, farbe: N.gold, glow: 4 }); STRIP.add(crit0.gruppe);
for (const x of [0, SX]) STRIP.add(kurve([V3(x, 0.02, 8), V3(x, 0.02, -105)], { radius: 0.012, farbe: '#3d4f9a', glow: 2 }).gruppe);
const Z0 = ZEROS.slice(0, 40).map(g => { const m = leuchtpunkt(N.gold, 0.07); m.position.set(SX / 2, 0.08, -g * SZ); STRIP.add(m); return m; });
const FLY0 = [
  { pos: V3(9, 13, 12), ziel: V3(2, 0, -6), fov: 46 },
  { pos: V3(6.5, 3.2, 4), ziel: V3(2, 0, -12), fov: 44 },
  { pos: V3(3.6, 1.1, -8), ziel: V3(2, 0.2, -26), fov: 50 },
  { pos: V3(2.6, 0.7, -24), ziel: V3(2, 0.4, -44), fov: 54, kurve: 'raus' },
];

// ================================================================== scenes 01 + 04: grid modulo p, rolled into a torus (3-D)
const LU = 12, LV = 5.2, RT = LV / (2 * Math.PI), RR = LU / (2 * Math.PI);
// bendPos(u, v, k1, k2): flat sheet (k1 = k2 = 0) → tube (k1 = 1) → torus (k2 = 1); u, v ∈ [0, 1]
function bendPos(u, v, k1, k2, lift = 0) {
  const x = (u - 0.5) * LU, s = (v - 0.5) * LV;
  let z = s, h = lift;
  if (k1 > 1e-4) { const R = LV / (2 * Math.PI * k1), a = s / R; z = (R + lift) * Math.sin(a); h = R - (R + lift) * Math.cos(a); }
  if (k2 < 1e-4) return V3(x, h, z);
  const R2 = LU / (2 * Math.PI * k2), b = x / R2;
  return V3((R2 + z) * Math.sin(b), h, (R2 + z) * Math.cos(b) - R2 + RR * k2);   // shift keeps the torus centred at z = 0
}
const GRID = newScene([0.42, 0.4, 0.78], 0.0006);
const GP = 29;
const sheetGeo = new THREE.PlaneGeometry(1, 1, 96, 48);
const sheet = new THREE.Mesh(sheetGeo, new THREE.MeshStandardMaterial({ color: 0x23357e, metalness: 0.0, roughness: 0.85, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, emissive: 0x070d2c, envMapIntensity: 0.15 }));
GRID.add(sheet);
const SUV = []; { const P = sheetGeo.attributes.position; for (let i = 0; i < P.count; i++) SUV.push([P.getX(i) + 0.5, P.getY(i) + 0.5]); }
const gridLines = [];
for (let i = 0; i <= GP; i++) for (const dir of [0, 1]) {
  const l = line3(Array.from({ length: 61 }, () => V3(0, 0, 0)), i % GP === 0 ? N.cyan : '#5b6fc0', i % GP === 0 ? 0.9 : 0.45);
  l.userData = { i, dir }; GRID.add(l); gridLines.push(l);
}
const gridDots = P29.map(([x, y]) => { const m = leuchtpunkt(N.gold, 0.035); m.userData = { u: (x + 0.5) / GP, v: (y + 0.5) / GP }; GRID.add(m); return m; });
function updateGrid(k1, k2, dotsA, lift = 0.03) {
  const P = sheetGeo.attributes.position;
  SUV.forEach(([u, v], i) => { const q = bendPos(u, v, k1, k2); P.setXYZ(i, q.x, q.y, q.z); });
  P.needsUpdate = true; sheetGeo.computeVertexNormals(); sheetGeo.computeBoundingSphere();
  for (const l of gridLines) { const { i, dir } = l.userData, c = i / GP; setLine(l, Array.from({ length: 61 }, (_, j) => dir ? bendPos(c, j / 60, k1, k2, 0.005) : bendPos(j / 60, c, k1, k2, 0.005))); }
  gridDots.forEach((m, j) => { m.position.copy(bendPos(m.userData.u, m.userData.v, k1, k2, lift)); pop(m, clamp(dotsA * P29.length - j * 0.7, 0, 1)); });
}
// scene 04: product C × C, diagonal and graph of Frobenius on the torus (schematic, q = 5)
const QF = 5;
const circU = kurve(Array.from({ length: 121 }, (_, j) => bendPos(j / 120, 0, 1, 1, 0.04)), { radius: 0.018, farbe: N.gold, glow: 2.5 });
const circV = kurve(Array.from({ length: 121 }, (_, j) => bendPos(0, j / 120, 1, 1, 0.04)), { radius: 0.018, farbe: N.cyan, glow: 2.5 });
const diag = kurve(Array.from({ length: 401 }, (_, j) => bendPos(j / 400, (j / 400 + 0.5) % 1.0000001, 1, 1, 0.05)), { radius: 0.018, farbe: N.green, glow: 2.5 });
const frob = kurve(Array.from({ length: 1601 }, (_, j) => bendPos(j / 1600, (QF * j / 1600 + 0.5) % 1.0000001, 1, 1, 0.06)), { radius: 0.016, farbe: N.pink, glow: 2.5 });
// both curves wrap around the torus; the modulo jump happens exactly on the seam, where the torus closes up
[circU, circV, diag, frob].forEach(k => { k.gruppe.visible = false; GRID.add(k.gruppe); });
const XPTS = Array.from({ length: QF - 1 }, (_, k) => { const s = k / (QF - 1), m = leuchtpunkt('#ffffff', 0.05); m.position.copy(bendPos(s, (s + 0.5) % 1, 1, 1, 0.08)); m.visible = false; GRID.add(m); return m; });

// ================================================================== scene 05: the bowl deg(m - nF) ≥ 0 (3-D)
const BOWL = newScene([0.45, 0.45, 0.8], 0.0006);
addSun(BOWL, 8, 0.6);
const BN = 110, BL = 3.25, BH = 0.14;
const bowlGeo = new THREE.PlaneGeometry(2 * BL, 2 * BL, BN, BN); bowlGeo.rotateX(-Math.PI / 2);
bowlGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(bowlGeo.attributes.position.count * 3), 3));
const bowl = new THREE.Mesh(bowlGeo, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.4, side: THREE.DoubleSide, envMapIntensity: 0.5 }));
bowl.castShadow = bowl.receiveShadow = true; BOWL.add(bowl);
// square grid squeezed into a disc, so that the bowl has a round rim
const BXY = []; { const P = bowlGeo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = -P.getZ(i), r = Math.hypot(x, y), k = r ? Math.max(Math.abs(x), Math.abs(y)) / r : 1; P.setX(i, x * k); P.setZ(i, -y * k); BXY.push([x * k, y * k]); } }
const water = new THREE.Mesh(new THREE.PlaneGeometry(2 * BL + 1, 2 * BL + 1), new THREE.MeshStandardMaterial({ color: 0x4cc9f0, transparent: true, opacity: 0.16, metalness: 0.6, roughness: 0.2, depthWrite: false, side: THREE.DoubleSide }));
water.rotation.x = -Math.PI / 2; BOWL.add(water);
const waterEdge = line3([V3(-BL - 0.5, 0, -BL - 0.5), V3(BL + 0.5, 0, -BL - 0.5), V3(BL + 0.5, 0, BL + 0.5), V3(-BL - 0.5, 0, BL + 0.5), V3(-BL - 0.5, 0, -BL - 0.5)], N.cyan, 0.6); BOWL.add(waterEdge);
const BP = 5, SQ = Math.sqrt(BP);                         // lattice points (m, n): x = m, y = n·√p
const LAT = []; for (let m = -2; m <= 2; m++) for (let n = -1; n <= 1; n++) { const d = leuchtpunkt(N.gold, 0.055); d.userData = { x: m, y: n * SQ }; BOWL.add(d); LAT.push(d); }
const Qf = (x, y, c) => x * x - c * x * y + y * y;
function updateBowl(c, grow) {
  const P = bowlGeo.attributes.position, C = bowlGeo.attributes.color, col = new THREE.Color();
  BXY.forEach(([x, y], i) => {
    const r = Math.hypot(x, y), on = r < grow * BL * 1.02 ? 1 : 0;
    const q0 = Qf(x, y, c) * BH; let h = (q0 >= 0 ? 3.2 * Math.tanh(q0 / 3.2) : 2.2 * Math.tanh(q0 / 2.2)) * on; P.setY(i, h);
    if (h < 0) col.setHSL(0.95, 0.9, 0.35 + 0.15 * Math.min(1, -h)); else col.setHSL(0.62 - 0.1 * Math.min(1, h / 3), 0.75, 0.14 + 0.16 * Math.min(1, h / 3));
    C.setXYZ(i, col.r, col.g, col.b);
  });
  P.needsUpdate = C.needsUpdate = true; bowlGeo.computeVertexNormals();
  LAT.forEach(d => { const { x, y } = d.userData, q = Qf(x, y, c); d.position.set(x, (q >= 0 ? 3.2 * Math.tanh(q * BH / 3.2) : 2.2 * Math.tanh(q * BH / 2.2)) + 0.06, -y); pop(d, grow > 0.95 ? 1 : 0); d.children[0].material.color.set(q < 0 ? N.pink : N.gold); });
}

// ================================================================== scenes 06 + 07: Spec Z with fibres, and the collapsing product (3-D)
const SPEC = newScene([0.75, 0.55, 0.5], 0.0008);
const SP = [2, 3, 5, 7, 11, 13, 17, 19, 23], DXP = 1.5, DY = 0.17;
const xP = i => (i - 4) * DXP;
const base = kurve([V3(-8.6, 0, 0), V3(8.2, 0, 0)], { radius: 0.025, farbe: N.cyan }); SPEC.add(base.gruppe);
const inf = leuchtpunkt(N.violet, 0.11); inf.position.set(-8.6, 0, 0); SPEC.add(inf);
const SPN = SP.map((p, i) => { const m = leuchtpunkt(N.cyan, 0.1); m.position.set(xP(i), 0, 0); SPEC.add(m); return m; });
const FIB = SP.map((p, i) => Array.from({ length: p }, (_, k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.55 + 0.4 * k / p, 0.8, 0.65) })); m.position.set(xP(i), 0.35 + k * DY, 0); SPEC.add(m); return m; }));
const FIBL = SP.map((p, i) => { const l = line3([V3(xP(i), 0.2, 0), V3(xP(i), 0.35 + (p - 1) * DY + 0.15, 0)], '#7f93e0', 0.5); SPEC.add(l); return l; });
// the product: one glowing dot for every pair of primes (p, q), on a sheet that can collapse onto its diagonal
const PAIR = new THREE.Group(); SPEC.add(PAIR);
const Z0P = 5 * DXP + 0.0;   // the second factor runs from z = -1.5 (p = 2) to z = -13.5 (p = 23)
const PD = []; SP.forEach((p, i) => SP.forEach((q, j) => { const m = leuchtpunkt(i === j ? N.gold : N.violet, i === j ? 0.085 : 0.06); m.userData = { i, j }; PAIR.add(m); PD.push(m); }));
const sideAxis = kurve([V3(xP(-1), 0, 0), V3(xP(-1), 0, -14.5)], { radius: 0.025, farbe: N.cyan }); PAIR.add(sideAxis.gruppe);
const SIDE = SP.map((p, j) => { const m = leuchtpunkt(N.cyan, 0.1); m.position.set(xP(-1), 0, -(j + 1) * DXP); PAIR.add(m); return m; });
const diagLine = kurve([V3(-6.6, 0, 6.6 - Z0P - 0.0), V3(6.6, 0, -6.6 - Z0P)], { radius: 0.02, farbe: N.gold }); PAIR.add(diagLine.gruppe);
const f1 = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshStandardMaterial({ color: 0x1b1040, metalness: 0.8, roughness: 0.25, transparent: true, opacity: 0.0, emissive: 0x2a1060 }));
f1.rotation.x = -Math.PI / 2; f1.position.y = -1.6; SPEC.add(f1);
const ghostGeo = new THREE.PlaneGeometry(13.5, 13.5, 60, 60); ghostGeo.rotateX(-Math.PI / 2); ghostGeo.translate(0, 0, -Z0P);
const ghost = new THREE.Mesh(ghostGeo, new THREE.MeshStandardMaterial({ color: 0x9d7bff, transparent: true, opacity: 0, wireframe: true, depthWrite: false }));
SPEC.add(ghost);
function pairLayout(collapse, lift) {   // collapse 0: full sheet, 1: everything on the diagonal
  PD.forEach(m => {
    const { i, j } = m.userData, x = xP(i), w = -(j - 4) * DXP, t = (x - w) / 2;   // diagonal: (t, -t - Z0P)
    m.position.set(lerp(x, t, collapse), lift, lerp(w - Z0P, -t - Z0P, collapse));
  });
}

// ================================================================== scene 08: closed orbits of length log p (3-D)
const ORB = newScene([0.7, 0.5, 0.6], 0.0006);
const ORBS = SP.slice(0, 7).map((p, i) => {
  const L = Math.log(p), r = L * 1.15, g = new THREE.Group();
  const ring = kurve(Array.from({ length: 129 }, (_, k) => V3(r * Math.cos(k / 128 * 6.2832), 0, r * Math.sin(k / 128 * 6.2832))), { radius: 0.018, farbe: new THREE.Color().setHSL(0.55 + i * 0.06, 0.85, 0.6) });
  g.add(ring.gruppe); const spark = leuchtpunkt('#ffffff', 0.07); g.add(spark);
  g.rotation.set(0.35 * Math.sin(i * 1.7), 0, 0.3 * Math.cos(i * 2.3)); ORB.add(g);
  return { p, r, g, ring, spark };
});

// ------------------------------------------------------------------ 2-D pieces
function clock(cx, cy, R, p, step, prog, alpha) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.strokeStyle = 'rgba(160,175,230,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
  const at = k => [cx + R * Math.sin(k / p * 6.2832), cy - R * Math.cos(k / p * 6.2832)];
  const n = Math.floor(prog), fr = prog - n;
  // the pointer jumps by `step`: 0, 3, 6, 2, 5, 1, 4 – it visits every hour once
  glow(N.gold, 14); ctx.strokeStyle = N.gold; ctx.lineWidth = 3;
  for (let k = 0; k < Math.min(n, p); k++) {
    const a = at(k * step % p), b = at((k + 1) * step % p), e = k === n - 1 ? 1 : 1;
    ctx.globalAlpha = alpha * 0.55 * e; ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo(cx, cy, ...b); ctx.stroke();
  }
  ctx.globalAlpha = alpha; noGlow();
  for (let k = 0; k < p; k++) {
    const [x, y] = at(k), hit = Array.from({ length: Math.min(n, p) + 1 }, (_, j) => j * step % p).includes(k);
    dot(x, y, hit ? 13 : 9, hit ? N.gold : '#3b4a8a'); T(String(k), cx + (R + 44) * Math.sin(k / p * 6.2832), cy - (R + 44) * Math.cos(k / p * 6.2832) + 10, F.mono(30, 500), hit ? N.white : N.dim, 'center');
  }
  const cur = at((Math.min(n, p) * step) % p), nxt = at((Math.min(n, p) + 1) * step % p), q = ease(fr);
  glow(N.white, 20); dot(lerp(cur[0], nxt[0], n < p ? q : 0), lerp(cur[1], nxt[1], n < p ? q : 0), 8, N.white, false); noGlow();
  ctx.restore();
}
function realCurve(P, prog) {    // y^2 = x^3 + x + 1 over the reals, drawn from the bottom branch to the top
  const x0 = -0.6823278, pts = [];
  for (let k = 200; k >= 0; k--) { const x = x0 + (P.xb - x0) * (k / 200) ** 2; pts.push([x, -Math.sqrt(Math.max(0, x ** 3 + x + 1))]); }
  for (let k = 1; k <= 200; k++) { const x = x0 + (P.xb - x0) * (k / 200) ** 2; pts.push([x, Math.sqrt(Math.max(0, x ** 3 + x + 1))]); }
  clipTo(P); glow(N.cyan, 16); ctx.strokeStyle = N.cyan; ctx.lineWidth = 5; ctx.beginPath();
  const n = Math.floor(pts.length * clamp(prog, 0, 1));
  for (let i = 0; i < n; i++) i ? ctx.lineTo(P.X(pts[i][0]), P.Y(pts[i][1])) : ctx.moveTo(P.X(pts[i][0]), P.Y(pts[i][1]));
  ctx.stroke(); noGlow(); ctx.restore();
}

window.DREHBUCH = {
  titel: 'The Geometry of the Primes',
  untertitel: 'The Riemann hypothesis, part II: a visual journey into arithmetic geometry',
  szenen: [
    // ------------------------------------------------------------ 00
    {
      tag: '',
      beats: [
        'In our last journey we followed the primes all the way to the zeros of the zeta function, and found them lined up, one after another, on a single critical line.',
        'Why should they line up? Nobody knows yet. But there is a parallel world where exactly this question has been answered, and the answer was geometry.',
        'This is the story of that world, and of a bold dream: to build a surface out of the whole numbers, the integers multiplied with themselves, and let its geometry explain the primes.',
      ],
      draw(st) {
        const u = clamp(st.lt / (this.end - this.start), 0, 1), tz = st.lt * 2.2;
        Z0.forEach((m, i) => pop(m, clamp(tz - i * 0.9, 0, 1)));
        kamera.zeige(STRIP, kamera.wackeln(kamera.bahn(FLY0, u), st.t, 0.03));
        label('Re(s) = 0', V3(0, 0, 4), 0, 34, F.mono(20), N.dim, 1 - fadeIn(st, 1));
        label('Re(s) = 1', V3(SX, 0, 4), 0, 34, F.mono(20), N.dim, 1 - fadeIn(st, 1));
        texAt('\\mathrm{Re}(s)=\\tfrac12', V3(SX / 2, 0, 5), 0, 50, 36, N.gold, 1 - fadeIn(st, 1));
        if (st.beat >= 1) tex('\\zeta(s)=0\\ \\Longrightarrow\\ \\mathrm{Re}(s)=\\tfrac12\\ \\ ?', 800, 150, 54, N.white, fadeIn(st, 1, 1.2) * (1 - fadeIn(st, 2)));
        if (st.beat >= 2) {
          ctx.globalAlpha = fadeIn(st, 2, 1.4); T('THE GEOMETRY OF THE PRIMES', 800, 150, F.disp(60), N.white, 'center'); tex('\\mathbb{Z}\\otimes\\mathbb{Z}\\ \\ ?', 800, 235, 50, N.gold); ctx.globalAlpha = 1;
        }
      },
    },
    // ------------------------------------------------------------ 01
    {
      tag: '01 · Clock arithmetic',
      beats: [
        'Start small. Pick a prime, say seven, and count like on a clock: after six comes zero again. Adding and multiplying still work, and you can divide by every number except zero.',
        'Now take a curve, for example y squared equals x cubed plus x plus one. Over the real numbers it is a smooth line through the plane.',
        'On a clock with p hours, the plane becomes a grid of p by p squares, wrapping around in both directions. The curve shatters into scattered points, yet it is still the same equation.',
        'And a grid that wraps around left to right and top to bottom is really a doughnut. Keep this picture in mind: it will come back.',
      ],
      draw(st) {
        if (st.beat <= 1) {
          const a0 = 1 - fadeIn(st, 1), a1 = fadeIn(st, 1);
          if (a0 > 0) {
            clock(560, 430, 230, 7, 3, st.since * 1.1, a0);
            ctx.globalAlpha = a0;
            tex('3\\cdot 5 = 15 \\equiv 1 \\pmod 7', 1150, 340, 46, N.white, fadeIn(st, 0, 1));
            tex('\\Rightarrow\\ \\tfrac13 = 5', 1150, 430, 46, N.gold, clamp((st.since - 3) / 1, 0, 1));
            tex('0,\\,3,\\,6,\\,2,\\,5,\\,1,\\,4', 1150, 530, 40, N.dim, clamp((st.since - 5) / 1, 0, 1));
            ctx.globalAlpha = 1;
          }
          if (a1 > 0) {
            ctx.globalAlpha = a1; const P = plot(300, 140, 1000, 600, -2, 3, -6, 6);
            axes(P, { xt: [-2, -1, 0, 1, 2, 3], yt: [-6, -3, 0, 3, 6], xl: 'x', yl: 'y' });
            realCurve(P, st.since / 4.5);
            tex('y^2 = x^3 + x + 1', 560, 230, 50, N.cyan, clamp((st.since - 1) / 1, 0, 1));
            ctx.globalAlpha = 1;
          }
          return;
        }
        // 3-D: the grid modulo 29 with the curve's points, rolled into a torus
        const s2 = st.lt - st.bs[2], s3 = st.beat >= 3 ? st.lt - st.bs[3] : -1;
        const k1 = s3 < 0 ? 0 : ease(clamp(s3 / 3, 0, 1)), k2 = s3 < 0 ? 0 : ease(clamp((s3 - 3) / 3, 0, 1));
        updateGrid(k1, k2, clamp((s2 - 1.5) / 6, 0, 1));
        [circU, circV, diag, frob].forEach(k => k.gruppe.visible = false); XPTS.forEach(m => m.visible = false);
        const spin = s3 < 0 ? 0 : Math.max(0, s3 - 5.5) * 0.25;
        const far = { pos: V3(0, 12.5, 6.5), ziel: V3(0, 0, 0.3), fov: 48 }, near = { pos: V3(5.6 * Math.sin(spin + 0.4), 4.4, 5.6 * Math.cos(spin + 0.4)), ziel: V3(0, RT * 0.8, 0), fov: 44 };
        const w = ease(clamp(s3 / 6, 0, 1));
        ctx.globalAlpha = ease(clamp(s2 / 0.8, 0, 1));
        shot(GRID, lerpV(far.pos, near.pos, w), lerpV(far.ziel, near.ziel, w), lerp(far.fov, near.fov, w));
        ctx.globalAlpha = 1;
        if (s3 < 1) {
          const a = clamp(s2 / 1.5, 0, 1) * (1 - clamp(s3, 0, 1));
          T('p = 29', 1460, 150, F.mono(34, 500), N.gold, 'right');
          tex('y^2 \\equiv x^3 + x + 1 \\pmod{29}', 800, 150, 40, N.white, a);
          T(`${P29.length} points`, 1460, 200, F.mono(24, 400), N.dim, 'right');
        }
      },
    },
    // ------------------------------------------------------------ 02
    {
      tag: '02 · Counting points',
      beats: [
        'Now we can count. For each prime p, how many points does the curve have? A natural guess: about p, plus one extra point at infinity.',
        'Here is the error of that guess, p plus one minus the true count, for every prime up to two thousand. It wobbles up and down, but it never leaves a band shaped like a parabola.',
        'The error is always at most two times the square root of p. Helmut Hasse proved this in 1933, and this simple bound is exactly the Riemann hypothesis, in the world of this curve.',
      ],
      draw(st) {
        if (st.beat === 0) {
          const L = EC.slice(0, 12), P = plot(180, 160, 1240, 560, 0, 13, 0, 60);
          axes(P, { xt: [], yt: [0, 20, 40, 60], yl: 'number of points' });
          L.forEach((e, i) => {
            const a = clamp(st.since * 2.2 - i * 0.5, 0, 1), x = P.X(i + 1);
            if (a <= 0) return;
            ctx.fillStyle = 'rgba(76,201,240,0.85)'; glow(N.cyan, 10); ctx.fillRect(x - 30, P.Y(e.N * a), 60, P.Y(0) - P.Y(e.N * a)); noGlow();
            ctx.strokeStyle = N.gold; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(x - 40, P.Y(e.p + 1)); ctx.lineTo(x + 40, P.Y(e.p + 1)); ctx.stroke(); ctx.setLineDash([]);
            T(`p=${e.p}`, x, P.Y(0) + 30, F.mono(18), N.dim, 'center'); T(String(e.N), x, P.Y(e.N) - 12, F.mono(20, 600), N.white, 'center');
          });
          legend(P.x + 40, P.y + 20, [{ c: N.cyan, t: 'points of the curve' }, { c: N.gold, t: 'guess p + 1' }]);
          return;
        }
        const P = plot(180, 140, 1260, 580, 0, 2000, -100, 100);
        axes(P, { xt: [0, 500, 1000, 1500, 2000], yt: [-100, -50, 0, 50, 100], xl: 'prime p', yl: 'error  a = p + 1 − #points' });
        const s1 = st.lt - st.bs[1], pmax = 2000 * ease(clamp(s1 / 9, 0, 1));
        const band = fadeIn(st, 1, 2) * (st.beat >= 2 ? 1 : clamp((s1 - 7) / 2, 0, 1));
        if (band > 0) {
          ctx.globalAlpha = band; ctx.fillStyle = 'rgba(255,209,102,0.07)'; ctx.beginPath();
          for (let p = 0; p <= 2000; p += 10) ctx.lineTo(P.X(p), P.Y(2 * Math.sqrt(p)));
          for (let p = 2000; p >= 0; p -= 10) ctx.lineTo(P.X(p), P.Y(-2 * Math.sqrt(p)));
          ctx.fill(); glow(N.gold, 14); ctx.strokeStyle = N.gold; ctx.lineWidth = 3;
          for (const sg of [1, -1]) { ctx.beginPath(); for (let p = 0; p <= 2000; p += 5) ctx.lineTo(P.X(p), P.Y(sg * 2 * Math.sqrt(p))); ctx.stroke(); }
          noGlow(); ctx.globalAlpha = 1;
          T('+2√p', P.X(1960), P.Y(2 * Math.sqrt(1960)) - 14, F.mono(22, 600), N.gold, 'right'); T('−2√p', P.X(1960), P.Y(-2 * Math.sqrt(1960)) + 32, F.mono(22, 600), N.gold, 'right');
        }
        for (const e of EC) { if (e.p > pmax) break; const fresh = clamp((pmax - e.p) / 120, 0, 1); dot(P.X(e.p), P.Y(e.a), lerp(7, 4, fresh), fresh < 1 ? N.white : N.cyan, fresh < 1); }
        if (st.beat >= 2) {
          card(430, 165, 740, 170, fadeIn(st, 2));
          tex('\\left|\\,\\#C(\\mathbb{F}_p) - (p+1)\\,\\right| \\le 2\\sqrt{p}', 800, 225, 46, N.white, fadeIn(st, 2));
          T('Hasse 1933  =  the Riemann hypothesis for this curve', 800, 305, F.sans(24, 600), N.gold, 'center');
        }
      },
    },
    // ------------------------------------------------------------ 03
    {
      tag: '03 · Zeros on a circle',
      beats: [
        'Why the Riemann hypothesis? Each curve over a clock has its own zeta function, built from these counts, just like Riemann\'s is built from the primes.',
        'Its zeros are the roots of one small quadratic: x squared, minus the error times x, plus p. Watch where they land, prime after prime.',
        'Every single pair lands exactly on a circle of radius square root of p. Unrolled into the variable s, that circle becomes a straight line: the critical line, real part one half.',
      ],
      draw(st) {
        if (st.beat === 0) {
          tex('Z_C(T) = \\exp\\Bigl(\\sum_{n\\ge1}\\#C(\\mathbb{F}_{p^n})\\,\\tfrac{T^n}{n}\\Bigr)', 800, 260, 48, N.white, fadeIn(st, 0, 1));
          tex('= \\frac{1 - a\\,T + p\\,T^2}{(1-T)(1-pT)}', 800, 420, 54, N.cyan, clamp((st.since - 3) / 1.2, 0, 1));
          tex('\\zeta(s) = \\prod_p \\frac{1}{1-p^{-s}}', 800, 590, 40, N.dim, clamp((st.since - 5.5) / 1.2, 0, 1));
          return;
        }
        const cx = 560, cy = 440, R = 250, s1 = st.lt - st.bs[1];
        const k = Math.floor(EC.length * ease(clamp((s1 - 3) / 11, 0, 1)));
        const unroll = st.beat >= 2 ? ease(clamp((st.lt - st.bs[2] - 4) / 4, 0, 1)) : 0;
        // axes of the normalised plane x / √p
        ctx.globalAlpha = 1 - unroll; ctx.strokeStyle = COL.axis; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx - 330, cy); ctx.lineTo(cx + 330, cy); ctx.moveTo(cx, cy - 320); ctx.lineTo(cx, cy + 320); ctx.stroke();
        glow(N.gold, 12); ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); noGlow();
        T('|x| = √p', cx + R * 0.72 + 14, cy - R * 0.72 - 8, F.mono(22, 600), N.gold); T('Re', cx + 340, cy + 8, F.mono(18), N.dim); T('Im', cx + 8, cy - 326, F.mono(18), N.dim);
        ctx.globalAlpha = 1;
        tex('x^2 - a\\,x + p = 0', 1210, 190, 46, N.white, fadeIn(st, 1) * (1 - unroll));
        // the critical line on the right
        const LX = 1210, LY = 460, LS = 270;
        ctx.globalAlpha = st.beat >= 2 ? fadeIn(st, 2, 1.5) : 0;
        ctx.strokeStyle = COL.axis; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(LX - 190, LY); ctx.lineTo(LX + 190, LY); ctx.moveTo(LX - 95, LY - 290); ctx.lineTo(LX - 95, LY + 290); ctx.moveTo(LX + 95, LY - 290); ctx.lineTo(LX + 95, LY + 290); ctx.stroke();
        glow(N.gold, 16); ctx.strokeStyle = N.gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(LX, LY - 290); ctx.lineTo(LX, LY + 290); ctx.stroke(); noGlow();
        T('Im(s) · log p / π', LX + 105, LY - 270, F.mono(16), N.dim, 'left'); T('Re s = 0', LX - 95, LY + 318, F.mono(18), N.dim, 'center'); T('Re s = 1', LX + 95, LY + 318, F.mono(18), N.dim, 'center'); T('½', LX + 10, LY + 318, F.mono(22, 600), N.gold, 'left');
        ctx.globalAlpha = 1;
        // roots α = √p·e^{±iθ}; zeros of the curve's zeta in s: p^{-s} = 1/α  ⇒  s = ½ ± iθ / log p
        for (let i = 0; i < k; i++) {
          const e = EC[i], fresh = clamp((k - i) / 25, 0, 1);
          for (const sg of [1, -1]) {
            const x0 = cx + R * Math.cos(e.th), y0 = cy - sg * R * Math.sin(e.th);
            const x1 = LX, y1 = LY - sg * e.th / Math.PI * LS;
            dot(lerp(x0, x1, unroll), lerp(y0, y1, unroll), fresh < 1 ? 7 : 4, fresh < 1 ? N.white : (sg > 0 ? N.cyan : N.pink), fresh < 1);
          }
        }
        if (k > 0 && unroll < 0.05) { const e = EC[k - 1]; T(`p = ${e.p}`, 1210, 300, F.mono(30, 600), N.gold, 'center'); T(`a = ${e.a}`, 1210, 345, F.mono(26), N.white, 'center'); T(`|x| / √p = 1`, 1210, 390, F.mono(24), N.dim, 'center'); }
        if (unroll > 0) tex('p^{-s} = \\tfrac{1}{x}\\ \\Rightarrow\\ \\mathrm{Re}(s) = \\tfrac12', 560, 150, 40, N.white, unroll);
      },
    },
    // ------------------------------------------------------------ 04
    {
      tag: '04 · Weil\'s surface',
      beats: [
        'For every curve over a finite field, André Weil proved this in the 1940s, partly while sitting in a military prison. His key idea: multiply the curve with itself.',
        'Take two copies of the curve as two directions. Their product is a surface, drawn here as a doughnut, in which every point is a pair of points of the curve.',
        'On this surface live two special curves: the diagonal, where both coordinates agree, and the graph of the Frobenius map, which raises every coordinate to the power p.',
        'Where they cross, a point equals its own Frobenius image, and those are exactly the points of the curve over the clock. Counting points has turned into counting intersections.',
      ],
      draw(st) {
        updateGrid(1, 1, 0);
        const b = st.beat, sb = st.since;
        circU.gruppe.visible = circV.gruppe.visible = b >= 1; circU.zeigeBis(b > 1 ? 1 : clamp(sb / 2.5, 0, 1)); circV.zeigeBis(b > 1 ? 1 : clamp((sb - 1.5) / 2.5, 0, 1));
        diag.gruppe.visible = b >= 2; frob.gruppe.visible = b >= 2;
        diag.zeigeBis(b > 2 ? 1 : clamp(sb / 3, 0, 1)); frob.zeigeBis(b > 2 ? 1 : clamp((sb - 2.5) / 5, 0, 1));
        XPTS.forEach((m, i) => { pop(m, b >= 3 ? clamp(sb * 1.5 - i * 0.8, 0, 1) * (1 + 0.25 * Math.sin(st.t * 5 + i)) : 0); });
        const ang = 0.4 + st.lt * 0.09;
        const k = kamera.orbit(V3(0, RT * 0.7, 0), 5.8, 3.4 - Math.min(1.2, st.lt * 0.04), ang, 44);
        kamera.zeige(GRID, kamera.wackeln(k, st.t, 0.015));
        if (b === 0) { tex('C \\times C', 800, 160, 64, N.white, fadeIn(st, 0, 1.5)); T('André Weil, 1940s', 800, 230, F.sans(26, 500), N.dim, 'center'); }
        if (b >= 1) { label('C', bendPos(0.3, 0, 1, 1, 0.35), 0, 0, F.dispI(40), N.gold, fadeIn(st, 1)); label('C', bendPos(0, 0.75, 1, 1, 0.35), -30, 0, F.dispI(40), N.cyan, fadeIn(st, 1)); }
        if (b >= 2) {
          ctx.globalAlpha = fadeIn(st, 2); legend(80, 150, [{ c: N.green, t: 'diagonal Δ = {(x, x)}' }, { c: N.pink, t: 'Frobenius graph Γ = {(x, xᵖ)}' }]); ctx.globalAlpha = 1;
          T('schematic', 1520, 150, F.mono(16), N.dim, 'right');
        }
        if (b >= 3) { card(1040, 190, 500, 100, fadeIn(st, 3)); tex('\\#C(\\mathbb{F}_p) = \\#\\,(\\Gamma \\cap \\Delta)', 1290, 240, 40, N.white, fadeIn(st, 3)); }
      },
    },
    // ------------------------------------------------------------ 05
    {
      tag: '05 · A bowl that must hold',
      beats: [
        'Now geometry pays off. Curves on a surface can be combined, and the size of every combination is measured by intersections. A true size can never be negative.',
        'For our curve, this gives a formula in two whole numbers, m and n: m squared, minus the error times m times n, plus p times n squared. Drawn over the plane, it is a bowl.',
        'If the error ever grew beyond two times the square root of p, the bowl would tip into a saddle and dip below zero, a negative size, which is impossible. Positivity forces the bound. That is the heart of the proof.',
        'Pierre Deligne carried this to every dimension in 1974. Over finite fields, the Riemann hypothesis is a theorem.',
      ],
      draw(st) {
        const b = st.beat, s2 = b >= 2 ? st.lt - st.bs[2] : 0;
        let c = 0.7;
        if (b >= 1) c = lerp(0.7, 1.5, ease(clamp((st.lt - st.bs[1]) / 5, 0, 1)));
        if (b >= 2) c = s2 < 9 ? lerp(1.5, 2.55, ease(clamp((s2 - 1) / 5, 0, 1))) : lerp(2.55, 1.7, ease(clamp((s2 - 10) / 3, 0, 1)));
        if (b >= 3) c = 1.7;
        updateBowl(c, ease(clamp(st.lt / 3, 0, 1)));
        const k = kamera.orbit(V3(0, 0.3, 0), 10.5, 7.2, 0.7 + st.lt * 0.05, 42);
        kamera.zeige(BOWL, kamera.wackeln(k, st.t, 0.015));
        if (b >= 1) {
          card(80, 130, 640, 150, fadeIn(st, 1));
          tex('\\deg(m - n\\,F) = m^2 - a\\,mn + p\\,n^2', 400, 180, 36, N.white, fadeIn(st, 1));
          tex('\\ge 0', 400, 240, 36, N.gold, fadeIn(st, 1));
          const r = c / 2, bad = r > 1;
          card(1060, 130, 460, 150, fadeIn(st, 1));
          T('|a| / 2√p', 1100, 185, F.mono(26, 500), N.dim); T(r.toFixed(2), 1480, 185, F.mono(34, 600), bad ? N.pink : N.green, 'right');
          ctx.fillStyle = '#1b2350'; ctx.fillRect(1100, 215, 380, 16); ctx.fillStyle = bad ? N.pink : N.green; glow(ctx.fillStyle, 12); ctx.fillRect(1100, 215, 380 * Math.min(1.3, r) / 1.3, 16); noGlow();
          ctx.fillStyle = N.white; ctx.fillRect(1100 + 380 / 1.3 - 1, 207, 3, 32);
          T(bad ? 'saddle: negative size!' : 'bowl: every size ≥ 0', 1300, 266, F.sans(20, 600), bad ? N.pink : N.green, 'center');
        }
        if (b >= 2 && s2 > 7) { tex('\\Rightarrow\\ a^2 \\le 4p', 1290, 340, 48, N.gold, clamp((s2 - 7) / 1, 0, 1)); }
        if (b >= 3) { T('Weil 1948 (curves)  ·  Deligne 1974 (all dimensions)', 800, 740, F.sans(26, 600), N.green, 'center'); }
      },
    },
    // ------------------------------------------------------------ 06
    {
      tag: '06 · The integers as a curve',
      beats: [
        'Back to the ordinary whole numbers. Alexander Grothendieck taught us to see them as a curve as well: one point for every prime, plus a special point at infinity.',
        'Above each prime sits a whole clock world, the arithmetic modulo p. Riemann\'s zeta function collects all of them at once, through Euler\'s product.',
        'So let us copy Weil: multiply the integers with themselves, and look for a surface with a diagonal and a Frobenius.',
      ],
      draw(st) {
        const b = st.beat, u = clamp(st.lt / (this.end - this.start), 0, 1);
        PAIR.visible = false; ghost.material.opacity = 0; f1.material.opacity = 0; base.zeigeBis(clamp(st.lt / 3, 0, 1)); FIBL.forEach(l => l.visible = b >= 1);
        SPN.forEach((m, i) => pop(m, clamp(st.lt * 2 - i * 0.5, 0, 1)));
        pop(inf, clamp(st.lt - 4, 0, 1));
        FIB.forEach((col, i) => col.forEach((m, k) => pop(m, b >= 1 ? clamp((st.lt - st.bs[1]) * 6 - k * 0.6 - i * 1.5, 0, 1) : 0)));
        const cam = kamera.bahn([
          { pos: V3(-3, 3.2, 10), ziel: V3(-1, 0.6, 0), fov: 46 },
          { pos: V3(2, 4.5, 11), ziel: V3(0.5, 1.6, 0), fov: 50 },
          { pos: V3(6, 9, 9), ziel: V3(0, 0.5, -1), fov: 52 },
        ], u);
        kamera.zeige(SPEC, kamera.wackeln(cam, st.t, 0.02));
        SP.forEach((p, i) => label(String(p), V3(xP(i), 0, 0), 0, 42, F.mono(24, 600), N.cyan, clamp(st.lt * 2 - i * 0.5, 0, 1)));
        label('∞', V3(-8.6, 0, 0), 0, 46, F.disp(34), N.violet, clamp(st.lt - 4, 0, 1));
        tex('\\mathrm{Spec}\\,\\mathbb{Z}', 1430, 150, 44, N.white);
        if (b >= 1) {
          SP.slice(0, 5).forEach((p, i) => texAt(`\\mathbb{F}_{${p}}`, V3(xP(i), 0.35 + p * DY + 0.2, 0), 0, -10, 26, N.white, fadeIn(st, 1, 1.5)));
          tex('\\zeta(s) = \\prod_{p} \\frac{1}{1 - p^{-s}}', 520, 170, 44, N.gold, fadeIn(st, 1, 1.5) * (1 - fadeIn(st, 2)));
        }
        if (b >= 2) tex('\\mathrm{Spec}\\,\\mathbb{Z} \\times \\mathrm{Spec}\\,\\mathbb{Z}\\ \\ ?', 800, 160, 50, N.white, fadeIn(st, 2, 1.5));
      },
    },
    // ------------------------------------------------------------ 07
    {
      tag: '07 · The missing surface',
      beats: [
        'Here the dream hits a wall. Multiplied over the integers themselves, the integers give back just the integers: the would-be surface collapses onto its own diagonal.',
        'To get a true surface, we need a smaller ground to stand on, something that lies even below the integers. Mathematicians call it, half jokingly, the field with one element.',
        'Over that mysterious ground, the arithmetic surface would finally exist: a geometry of pairs of primes, with a diagonal, a Frobenius, and, hopefully, a bowl that must hold.',
      ],
      draw(st) {
        const b = st.beat, s0 = st.since;
        PAIR.visible = true; FIBL.forEach(l => l.visible = false); FIB.forEach(col => col.forEach(m => m.visible = false));
        SPN.forEach(m => pop(m, 1)); pop(inf, 0.6); base.zeigeBis(1); SIDE.forEach((m, j) => pop(m, clamp(st.lt * 2 - j * 0.3, 0, 1)));
        // beat 0: the sheet of pairs collapses onto the diagonal; beat 2: it re-inflates over the new ground F1
        const collapse = b === 0 ? ease(clamp((s0 - 3) / 4, 0, 1)) : b === 1 ? 1 : 1 - ease(clamp(s0 / 4, 0, 1));
        const lift = b >= 2 ? 0.6 * ease(clamp(s0 / 4, 0, 1)) : 0;
        sideAxis.zeigeBis(clamp(st.lt / 2, 0, 1)); diagLine.zeigeBis(clamp((st.lt - 1) / 2, 0, 1));
        PD.forEach(m => { const { i, j } = m.userData; pop(m, clamp(st.lt * 3 - (i + j) * 0.3, 0, 1) * (i === j ? 1 : 1 - 0.85 * collapse)); });
        pairLayout(collapse, lift);
        f1.material.opacity = b >= 1 ? 0.75 * fadeIn(st, 1, 2) : 0;
        f1.material.emissive.setHSL(0.72, 0.8, 0.08 + 0.05 * Math.sin(st.t * 2));
        ghost.material.opacity = b >= 2 ? 0.28 * fadeIn(st, 2, 2) : 0;
        ghost.position.y = lift; const G = ghostGeo.attributes.position;
        for (let i = 0; i < G.count; i++) { const x = G.getX(i), z = G.getZ(i); G.setY(i, 0.12 * Math.sin(x * 1.3 + st.t) * Math.cos(z * 1.1 - st.t * 0.7)); }
        G.needsUpdate = true;
        const k = kamera.orbit(V3(-0.5, 0, -6.5), 16, 9.5 - (b >= 1 ? 2 * fadeIn(st, 1, 3) : 0), -0.55 + st.lt * 0.025, 44);
        kamera.zeige(SPEC, kamera.wackeln(k, st.t, 0.02));
        if (b === 0) { tex('\\mathbb{Z} \\otimes_{\\mathbb{Z}} \\mathbb{Z} \\;=\\; \\mathbb{Z}', 800, 160, 56, N.white, clamp((s0 - 1) / 1, 0, 1)); T('the product collapses onto the diagonal', 800, 230, F.sans(26, 500), N.pink, 'center'); }
        if (b === 1) { tex('\\mathbb{F}_1', 800, 160, 70, N.violet, fadeIn(st, 1, 1.2)); T('“the field with one element”', 800, 235, F.dispI(30), N.dim, 'center'); }
        if (b >= 2) { tex('\\mathrm{Spec}\\,\\mathbb{Z} \\times_{\\mathbb{F}_1} \\mathrm{Spec}\\,\\mathbb{Z}\\ =\\ ?', 800, 160, 50, N.white, fadeIn(st, 2, 1.2)); T('a dream, not yet a construction', 800, 230, F.sans(24, 500), N.violet, 'center'); }
      },
    },
    // ------------------------------------------------------------ 08
    {
      tag: '08 · Hunting the surface',
      beats: [
        'Several programs are hunting for it. Arakelov geometry adds the missing point at infinity with tools from analysis. Alain Connes and Caterina Consani build an arithmetic site out of the scaling symmetry of the numbers.',
        'Christopher Deninger imagines a flow whose closed orbits have lengths log two, log three, log five: one loop for every prime.',
        'And there is a computable hint that this is the right picture. Add up waves whose frequencies are the zeta zeros, and spikes appear exactly at log two, log three, log four, log five: at the lengths of those loops.',
        'Zeros on one side, primes on the other, like the two sides of a trace formula. But none of these programs has yet produced the positivity that would close the proof.',
      ],
      draw(st) {
        const b = st.beat;
        if (b <= 1) {
          ORBS.forEach((o, i) => {
            o.spark.position.set(o.r * Math.cos(st.t * 2.4 / Math.log(o.p)), 0, o.r * Math.sin(st.t * 2.4 / Math.log(o.p)));
            o.ring.zeigeBis(b >= 1 ? clamp((st.lt - st.bs[1]) * 1.5 - i * 0.4, 0, 1) : 0.0); o.spark.visible = b >= 1;
          });
          const k = kamera.orbit(V3(0, 0, 0), 9, 5.5, st.lt * 0.06, 42);
          if (b >= 1) { ctx.globalAlpha = fadeIn(st, 1, 1); kamera.zeige(ORB, k); ctx.globalAlpha = 1; ORBS.forEach(o => o.g.updateMatrixWorld()); }
          if (b === 0) {
            const items = [['Arakelov geometry', 'adds the point at infinity', N.cyan], ['Connes & Consani', 'the arithmetic site', N.violet], ['Deninger', 'a flow with orbits of length log p', N.gold]];
            items.forEach(([h, s, c], i) => { const a = clamp(st.since * 0.9 - i * 1.6, 0, 1); card(170 + i * 440, 330, 400, 200, a); ctx.globalAlpha = a; T(h, 370 + i * 440, 410, F.disp(32), c, 'center'); T(s, 370 + i * 440, 460, F.sans(22, 500), N.dim, 'center'); ctx.globalAlpha = 1; });
          } else {
            ORBS.forEach((o, i) => label(`log ${o.p}`, o.g.localToWorld(V3(o.r * Math.cos(i * 0.9 + 0.3), 0, o.r * Math.sin(i * 0.9 + 0.3))), 14, -10, F.mono(20, 600), N.white, clamp((st.lt - st.bs[1]) * 1.5 - i * 0.4, 0, 1), 'left'));
          }
          return;
        }
        // the sum over zeta zeros: spikes at log p^k
        const P = plot(150, 150, 1300, b >= 3 ? 400 : 540, 0.3, 3.25, -0.35 * ZSMAX, 1.1 * ZSMAX);
        axes(P, { xt: [0.5, 1, 1.5, 2, 2.5, 3], xf: v => v.toFixed(1), yt: [0], yf: () => '0', xl: 't', yl: '−Σ cos(γ t)   over the first 300 zeta zeros γ' });
        const prog = b >= 3 ? 1 : ease(clamp((st.lt - st.bs[2] - 1) / 8, 0, 1)), n = Math.floor(ZSUM.length * prog);
        clipTo(P); glow(N.cyan, 10); ctx.strokeStyle = N.cyan; ctx.lineWidth = 2.2; ctx.beginPath();
        for (let i = 0; i < n; i++) i ? ctx.lineTo(P.X(ZSUM[i][0]), P.Y(ZSUM[i][1])) : ctx.moveTo(P.X(ZSUM[i][0]), P.Y(ZSUM[i][1]));
        ctx.stroke(); noGlow(); ctx.restore();
        const tcur = n ? ZSUM[n - 1][0] : 0;
        [2, 3, 4, 5, 7, 8, 9, 11, 13, 16, 17, 19, 23].forEach((q, qi) => {
          const t = Math.log(q); if (t > tcur) return;
          const prime = [2, 3, 5, 7, 11, 13, 17, 19, 23].includes(q), c = prime ? N.gold : N.violet;
          ctx.strokeStyle = c; ctx.globalAlpha = 0.5; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(P.X(t), P.Y(0)); ctx.lineTo(P.X(t), P.y + 30); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
          T(`log ${q}`, P.X(t), P.y + 18 + (qi % 2) * 24, F.mono(q > 9 ? 15 : 18, 600), c, 'center');
        });
        if (b >= 3) {
          card(420, 620, 760, 120, fadeIn(st, 3));
          tex('\\sum_{\\rho}\\,(\\text{zeros})\\ \\longleftrightarrow\\ \\sum_{p^k}\\,(\\text{primes})', 800, 680, 42, N.white, fadeIn(st, 3));
        }
      },
    },
    // ------------------------------------------------------------ 09
    {
      tag: '09 · The open door',
      beats: [
        'So here is the map. For curves over finite fields: a surface, a diagonal, a Frobenius, a bowl that must hold, and zeros on their circle. Proven.',
        'For the integers: zeros on the critical line, checked by computers for more than ten trillion of them, but the surface that would explain them is still missing.',
        'Whoever finds the geometry of the integers multiplied with themselves may finally show why the primes are in tune.',
      ],
      draw(st) {
        const b = st.beat;
        if (b === 0) { tikz('dictionary', 800, 430, 1150, N.white, st.since / 7); return; }
        const a = fadeIn(st, 1, 1.2);
        ctx.globalAlpha = a;
        // left: zeros of curve zeta functions on the circle (computed above)
        const cx = 450, cy = 420, R = 200;
        glow(N.green, 14); ctx.strokeStyle = N.green; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); noGlow();
        EC.forEach(e => { dot(cx + R * Math.cos(e.th), cy - R * Math.sin(e.th), 3.5, N.cyan, false); dot(cx + R * Math.cos(e.th), cy + R * Math.sin(e.th), 3.5, N.pink, false); });
        T('curves over a finite field', cx, 160, F.disp(34), N.white, 'center'); T('PROVEN', cx, 690, F.mono(30, 600), N.green, 'center');
        // right: the first zeta zeros on the critical line
        const lx = 1150, y0 = 650, sc = 4.6;
        glow(N.gold, 14); ctx.strokeStyle = N.gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, y0 + 10); ctx.lineTo(lx, 200); ctx.stroke(); noGlow();
        ZEROS.forEach(g => { const y = y0 - g * sc; if (y > 205) dot(lx, y, 5, N.gold); });
        T('the whole numbers', lx, 160, F.disp(34), N.white, 'center'); T('OPEN', lx, 690, F.mono(30, 600), N.pink, 'center');
        T('Re(s) = ½', lx + 22, 230, F.mono(20), N.dim);
        // the bridge between both worlds, still with a gap in the middle
        const g = 1 - fadeIn(st, 2, 3) * 0.0, pr = clamp((st.lt - st.bs[1]) / 4, 0, 1);
        glow(N.violet, 18); ctx.strokeStyle = N.violet; ctx.lineWidth = 4; ctx.setLineDash([14, 10]);
        ctx.beginPath(); ctx.moveTo(cx + R + 20, cy); ctx.quadraticCurveTo(lerp(cx + R + 20, 760, pr), cy - 150 * pr, lerp(cx + R + 20, 760, pr), cy - 140 * pr); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(lx - 30, cy); ctx.quadraticCurveTo(lerp(lx - 30, 860, pr), cy - 150 * pr, lerp(lx - 30, 860, pr), cy - 140 * pr); ctx.stroke(); ctx.setLineDash([]); noGlow(); void g;
        T('?', 810, cy - 160, F.disp(64), N.violet, 'center');
        tex('\\mathrm{Spec}\\,\\mathbb{Z}\\times_{\\mathbb{F}_1}\\mathrm{Spec}\\,\\mathbb{Z}', 810, cy - 60, 26, N.dim);
        ctx.globalAlpha = 1;
      },
    },
  ],
};
