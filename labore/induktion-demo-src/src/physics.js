/* Physik der drei Demonstrationsversuche. Alles Gezeigte wird hier gerechnet (keine DOM-Zugriffe).

   Versuch 1 (Magnet und Spule): Stabmagnet als Polpaar mit Polfluss Φm. Fluss durch eine Windung bei x:
     φ(x) = −Φm/2 · [g(x−xN) − g(x−xS)],  g(d) = d/√(d²+a²)  (Raumwinkel, inkl. Fluss im Magnetinneren),
     summiert über 40 Windungslagen, skaliert auf N Windungen. U = dΦ/dt als Differenzenquotient (4 Teilschritte pro Bild),
     Messgerät so angeschlossen, dass „Nordpol von links hinein“ einen Ausschlag nach rechts gibt.
     Der Magnet folgt Maus/Finger bzw. der Automatik über ein Nachlaufglied (τ = 30 ms).
     Zeigerinstrument: gedämpfter Oszillator θ'' = ω0²(U/U_Bereich − θ) − 2ζω0θ', f0 = 1,6 Hz, ζ = 0,45, Anschlag bei ±112 %.
   Versuch 2 (Thomsonscher Ring): Gegeninduktivität M(z) = M0·exp(−z/λ) auf dem Eisenkern, oberhalb des Kerns schneller abfallend.
     Spulenstrom: Gleichstrom I = I0·(1−e^(−t/τ)), Wechselstrom I = I0·sin(ωt), 50 Hz; Ausschalten mit τ_aus = 3 ms.
     Ring als RL-Kreis: L·dI_R/dt + R·I_R = −d(M·I)/dt (implizites Euler-Verfahren, Δt = 20 µs).
     Kraft F = I·I_R·dM/dz − m·g − Reibung am Kern; Bewegung mit semi-implizitem Euler.
     Ringwiderstand R = ρ(T)·l/A mit ρ(T) = ρ20·(1 + α(T−20 °C)) (mindestens 0,3·ρ20), Erwärmung durch R·I_R², Abkühlung τ = 40 s.
   Versuch 3 (Leiter im Magnetfeld): Stab auf Schienen, homogenes Feld B zwischen den Polschuhen (|x| < 15 cm, 1 cm weicher Rand).
     Aufbau Messgerät: U = B(x)·l·v (Lorentzkraft auf die Elektronen).
     Aufbau Netzgerät (Lorentzkraft): F = I·l·B(x), Masse 20 g, Rollreibung 1,5 m/s² (Euler, 4 Teilschritte).
   Messreihe: Ein Versuch beginnt, wenn sich Magnet/Stab bewegt bzw. eingeschaltet wird, und endet, wenn er wieder ruht,
     die Richtung wechselt, der Ring gelandet ist oder ausgeschaltet wird. Ausgleichsgerade durch den Ursprung: k = Σxy/Σx². */

export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const hooks = { addMeas: () => {} };

function meterStep(S, h) {
  const w0 = TAU * 1.6, z = 0.45;
  const acc = w0 * w0 * (S.U / S.range - S.th) - 2 * z * w0 * S.om;
  S.om += acc * h; S.th += S.om * h;
  if (S.th > 1.12) { S.th = 1.12; S.om = 0; }
  if (S.th < -1.12) { S.th = -1.12; S.om = 0; }
  if (!isFinite(S.th)) { S.th = 0; S.om = 0; }
}

/* ---------- Messreihe: Versuch erkennen ---------- */
export function runTrack(S, dt, U, moving, done, dirFn) {
  const vs = Math.sign(S.v);
  if (!S.run) {
    if (moving) S.run = { t: 0, curve: [], Umax: 0, area: 0, vmax: 0, still: 0, vs, P0: S.Phi || 0, snap: S.snapFn ? S.snapFn() : {} };
    return;
  }
  const r = S.run;
  r.t += dt; r.area += U * dt;
  if (Math.abs(U) > Math.abs(r.Umax)) { r.Umax = U; if (S.snapFn) r.snap = S.snapFn(); }
  r.vmax = Math.max(r.vmax, Math.abs(S.v));
  if (Math.abs(U) > 0.6 * Math.abs(r.Umax) && Math.abs(U) > 1e-5) { r.vsum = (r.vsum || 0) + Math.abs(S.v) * dt; r.tsum = (r.tsum || 0) + dt; }
  if (r.curve.length < 2000) r.curve.push([r.t, U]);
  r.still = moving ? 0 : r.still + dt;
  const flip = moving && vs !== 0 && r.vs !== 0 && vs !== r.vs && Math.abs(S.v) > 0.02;
  if (r.vs === 0 && vs !== 0) r.vs = vs;
  if (r.still > 0.25 || flip || r.t > 12) {
    r.dir = dirFn ? dirFn() : "";
    S.run = null;
    if (r.t > 0.05) done(r);
  }
}

/* ======================= Versuch 1 ======================= */
export const M1 = {
  Rc: 0.035, Lc: 0.12, Lm: 0.10, rm: 0.011, Phim: 4e-5, K: 40,
  xmin: -0.30, xmax: 0.22, xrest: -0.26,
  xm: -0.26, target: -0.26, pol: 1, N: 600, range: 0.1, v: 0, U: 0, Phi: 0, speed: 0.3,
  th: 0, om: 0, auto: null, osc: false, oscT: 0, drag: false, Umax: 0, t: 0, run: null, dotPh: 0,
};
export function m1Flux(xm) {
  const { Rc, Lc, Lm, K, Phim, pol, N } = M1;
  const xN = xm + pol * Lm / 2, xS = xm - pol * Lm / 2;
  const g = (d) => d / Math.sqrt(d * d + Rc * Rc);
  let s = 0;
  for (let k = 0; k < K; k++) { const x = -Lc / 2 + (k + 0.5) * Lc / K; s += g(x - xN) - g(x - xS); }
  return -0.5 * Phim * s * N / K;
}
M1.Phi = m1Flux(M1.xm);
M1.snapFn = () => ({ N: M1.N });
export function m1Reflux() { M1.Phi = m1Flux(M1.xm); }
export function m1Step(dt) {
  if (!(dt > 1e-5)) return;
  const n = 4, h = dt / n, v = M1.speed;
  M1.t += dt;
  for (let i = 0; i < n; i++) {
    if (!M1.drag) {
      if (M1.osc) {
        M1.oscT += h;
        const A = 0.14, c = -0.13;
        M1.target = c - A * Math.cos(M1.oscT * v / A);
      } else if (M1.auto !== null) {
        const d = M1.auto - M1.target;
        M1.target += Math.sign(d) * Math.min(Math.abs(d), v * h);
        if (Math.abs(d) < 1e-6) M1.auto = null;
      }
    }
    const x0 = M1.xm;
    M1.xm += (M1.target - M1.xm) * (1 - Math.exp(-h / 0.03));
    M1.xm = clamp(M1.xm, M1.xmin, M1.xmax);
    const P = m1Flux(M1.xm);
    M1.U = (P - M1.Phi) / h;
    M1.Phi = P;
    M1.v = (M1.xm - x0) / h;
    meterStep(M1, h);
  }
  M1.dotPh += M1.U / M1.range * dt * 1.5;
  if (Math.abs(M1.U) > Math.abs(M1.Umax)) M1.Umax = M1.U;
  runTrack(M1, dt, M1.U, Math.abs(M1.v) > 0.004, (run) => {
    if (Math.abs(run.Umax) < 0.0008) return;
    hooks.addMeas("magnet", { dir: run.dir, v: run.vmax, N: run.snap.N, U: run.Umax, area: run.area, curve: run.curve });
  }, () => (Math.abs(m1Flux(M1.xm)) > Math.abs(M1.run.P0) ? "hinein" : "heraus"));
}

/* ======================= Versuch 2 ======================= */
export const MAT = {
  al:   { name: "Aluminium", short: "Alu", rho: 2.65e-8, dens: 2700, c: 900, T0: 20, col: 0xc3cad3 },
  cu:   { name: "Kupfer", short: "Kupfer", rho: 1.68e-8, dens: 8960, c: 385, T0: 20, col: 0xc77a45 },
  slit: { name: "Aluminium mit Schlitz", short: "Alu Schlitz", rho: Infinity, dens: 2700, c: 900, T0: 20, col: 0xc3cad3 },
  cold: { name: "Aluminium, gekühlt", short: "Alu kalt", rho: 2.65e-8, dens: 2700, c: 900, T0: -196, col: 0xc3cad3 },
};
export const RG = {
  lam: 0.07, lam2: 0.03, zc: 0.35, Lr: 1.2e-7, P: 1.5e-4, tauOn: 0.005, tauOff: 0.003, w: TAU * 50,
  geo: 0.126 / 3e-5, vol: 0.126 * 3e-5, ceiling: 2.6,
};
export const R2 = {
  mat: "al", on: false, ac: false, I0: 8, slow: 1,
  t: 0, ton: 0, env: 0, I: 0, Ir: 0, z: 0, v: 0, T: 20, zmax: 0, hist: [], histT: 0,
  peakI: [], peakIr: [], cDot: 0, run: null,
};
const gF = (z) => z < RG.zc ? Math.exp(-z / RG.lam) : Math.exp(-RG.zc / RG.lam) * Math.exp(-(z - RG.zc) / RG.lam2);
const gP = (z) => z < RG.zc ? -gF(z) / RG.lam : -gF(z) / RG.lam2;
const r2Mass = () => MAT[R2.mat].dens * RG.vol;
function r2Res() {
  const m = MAT[R2.mat];
  if (!isFinite(m.rho)) return Infinity;
  return m.rho * Math.max(0.3, 1 + 0.0039 * (R2.T - 20)) * RG.geo;
}
export function r2Step(simDt) {
  const dt = 2e-5, n = Math.max(1, Math.round(simDt / dt));
  const m = r2Mass(), cH = MAT[R2.mat].c * m, g = 9.81;
  let pI = 0, pIr = 0;
  for (let i = 0; i < n; i++) {
    const t1 = R2.t + dt;
    if (R2.on) R2.env += (1 - R2.env) * (R2.ac ? 1 : (1 - Math.exp(-dt / RG.tauOn)));
    else R2.env *= Math.exp(-dt / RG.tauOff);
    const In = R2.ac ? R2.I0 * R2.env * Math.sin(RG.w * (t1 - R2.ton)) : R2.I0 * R2.env;
    const dIdt = (In - R2.I) / dt;
    R2.I = In;
    const M = RG.P * gF(R2.z), Mp = RG.P * gP(R2.z);
    const R = r2Res();
    if (isFinite(R)) {
      const emf = -(Mp * R2.v * R2.I + M * dIdt);
      R2.Ir = (R2.Ir + dt * emf / RG.Lr) / (1 + dt * R / RG.Lr);
      R2.T += R * R2.Ir * R2.Ir * dt / cH;
    } else R2.Ir = 0;
    R2.T += (20 - R2.T) * dt / 40;
    const onCore = R2.z < RG.zc;
    const F = R2.I * R2.Ir * Mp - m * g - (onCore ? 0.5 * m * R2.v : 0) - 0.002 * R2.v * Math.abs(R2.v);
    R2.v += F / m * dt; R2.z += R2.v * dt;
    if (R2.z <= 0) { R2.z = 0; if (R2.v < 0) R2.v = R2.v < -0.3 ? -0.15 * R2.v : 0; }
    if (R2.z >= RG.ceiling) { R2.z = RG.ceiling; if (R2.v > 0) R2.v = -0.3 * R2.v; }
    if (R2.z > R2.zmax) R2.zmax = R2.z;
    R2.t = t1;
    pI = Math.max(pI, Math.abs(R2.I)); pIr = Math.max(pIr, Math.abs(R2.Ir));
  }
  R2.peakI.push([R2.t, pI]); R2.peakIr.push([R2.t, pIr]);
  while (R2.peakI.length && R2.peakI[0][0] < R2.t - 0.1) R2.peakI.shift();
  while (R2.peakIr.length && R2.peakIr[0][0] < R2.t - 0.1) R2.peakIr.shift();
  R2.cDot += (R2.ac ? 0 : R2.I / 10) * simDt * 3;
  // Messreihe: Flugkurve h(t)
  const r = R2.run;
  if (r) {
    r.curve.push([R2.t - r.t0, R2.z]);
    r.Irmax = Math.max(r.Irmax, pIr);
    r.zmax = Math.max(r.zmax, R2.z);
    const landed = r.zmax > 0.005 && R2.z === 0 && R2.v === 0;
    if (landed || R2.t - r.t0 > 6) r2Finish();
  }
}
export const r2Peak = (a) => a.reduce((m, x) => Math.max(m, x[1]), 0);
export function r2Finish() {
  const r = R2.run; if (!r) return; R2.run = null;
  hooks.addMeas("ring", { mat: r.mat, ac: r.ac, I0: r.I0, h: r.zmax, hover: r.ac && R2.on && R2.z > 0.005 ? R2.z : null, Ir: r.Irmax, curve: r.curve });
}
export function r2Switch(on) {
  if (on === R2.on) return;
  if (R2.on) r2Finish();
  R2.on = on;
  if (R2.on) { R2.ton = R2.t; R2.zmax = R2.z; R2.run = { t0: R2.t, curve: [], Irmax: 0, zmax: 0, mat: R2.mat, ac: R2.ac, I0: R2.I0 }; }
}
export function r2Reset() {
  r2Switch(false);
  R2.run = null; R2.z = 0; R2.v = 0; R2.Ir = 0; R2.T = MAT[R2.mat].T0; R2.zmax = 0;
}

/* ======================= Versuch 3 ======================= */
export const M3 = {
  x: -0.34, target: -0.34, v: 0, U: 0, th: 0, om: 0, auto: null, drag: false, t: 0,
  B: 0.3, l: 0.1, bs: 1, range: 0.1, xmin: -0.38, xmax: 0.38, half: 0.15, vset: 0.5,
  setup: "mess", Ion: false, Is: 1, I: 5, mass: 0.02, F: 0, dotPh: 0, run: null,
};
M3.snapFn = () => ({ B: M3.B * M3.bs, l: M3.l });
export const m3Field = (x) => {
  const e = 0.01, d = Math.abs(x) - M3.half;
  return M3.B * M3.bs * (d < -e ? 1 : d > e ? 0 : 0.5 - 0.5 * Math.sin(Math.PI / 2 * d / e));
};
export function m3Step(dt) {
  if (!(dt > 1e-5)) return;
  const n = 4, h = dt / n;
  M3.t += dt;
  if (M3.setup === "motor") {
    for (let i = 0; i < n; i++) {
      if (M3.drag) {
        const x0 = M3.x; M3.x += (M3.target - M3.x) * (1 - Math.exp(-h / 0.02)); M3.v = (M3.x - x0) / h; M3.F = 0; continue;
      }
      // Strom im Stab von hinten nach vorn bei Is = +1, B nach unten: Kraft nach rechts
      M3.F = M3.Ion ? M3.Is * M3.I * M3.l * m3Field(M3.x) : 0;
      const fr = Math.abs(M3.v) > 1e-4 ? -Math.sign(M3.v) * 1.5 * M3.mass : 0;
      let a = (M3.F + fr) / M3.mass;
      if (Math.abs(M3.v) < 1e-3 && Math.abs(M3.F) < 1.5 * M3.mass) { a = 0; M3.v = 0; }
      M3.v += a * h; M3.x += M3.v * h;
      if (M3.x > M3.xmax) { M3.x = M3.xmax; M3.v = 0; }
      if (M3.x < M3.xmin) { M3.x = M3.xmin; M3.v = 0; }
      M3.target = M3.x;
    }
    M3.U = 0; M3.th *= 0.9; M3.om = 0;
    M3.dotPh += (M3.Ion ? M3.Is * M3.I / 10 : 0) * dt * 2;
    return;
  }
  for (let i = 0; i < n; i++) {
    if (!M3.drag && M3.auto !== null) {
      const d = M3.auto - M3.target;
      M3.target += Math.sign(d) * Math.min(Math.abs(d), M3.vset * h);
      if (Math.abs(d) < 1e-6) M3.auto = null;
    }
    const x0 = M3.x;
    M3.x += (M3.target - M3.x) * (1 - Math.exp(-h / 0.02));
    M3.x = clamp(M3.x, M3.xmin, M3.xmax);
    M3.v = (M3.x - x0) / h;
    M3.U = m3Field(M3.x) * M3.l * M3.v;
    meterStep(M3, h);
  }
  runTrack(M3, dt, M3.U, Math.abs(M3.v) > 0.004, (run) => {
    if (Math.abs(run.Umax) < 0.0003) return;
    hooks.addMeas("leiter", { dir: run.vs > 0 ? "→" : "←", v: run.tsum ? run.vsum / run.tsum : run.vmax, B: run.snap.B, l: run.snap.l, U: run.Umax, curve: run.curve });
  });
}
