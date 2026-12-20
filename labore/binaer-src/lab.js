/* Binär-Labor. Alles Gezeigte wird gerechnet:
   Station 1: Dezimalwert z = Σ bᵢ · 2ⁱ der eingeschalteten Bits. Jeder Strompunkt trägt den Stellenwert 2ⁱ zum Chip.
   Station 2: Restverfahren: n → (n div 2, n mod 2). Der Rest ist das nächste Bit von rechts, bis n = 0.
   Station 3: Zweierpotenzen: von 128 abwärts. Passt 2ⁱ in den Rest r (2ⁱ ≤ r), ist das Bit 1 und r wird um 2ⁱ kleiner.
   Station 4: Zufallsaufgaben in beide Richtungen (Stufe 1: 4 Bit, Stufe 2: 8 Bit), Prüfung durch Vergleich.
   3D: Three.js, Platine mit acht Klötzen (Bits), Chip und Strompunkten (common.js). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { VALUES, xOf, audio, setSound, playBlock, canvasTex, rrect, ROUND, makeMix } from './common.js';
import { makeXmas } from './xmas.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const COLORS = ['#ff6b6b', '#ff9f43', '#fecb3e', '#2ed59a', '#38c6f4', '#5b8cff', '#9b6bff', '#ff73c3'];
const OFF = '#b5ab9a', BLUE = '#5b8cff';
const isDark = () => { const t = document.documentElement.dataset.theme; return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); };
const binStr = (n, nb) => n.toString(2).padStart(nb, '0');
const spaced = (s) => s.length > 4 ? s.slice(0, s.length - 4) + ' ' + s.slice(-4) : s;
const bitsOf = (n) => VALUES.map((v) => (n & v) ? 1 : 0);
const sumText = (n) => VALUES.filter((v) => n & v).join(' + ') || '0';
const sumEq = (n) => (VALUES.filter((v) => n & v).length > 1 ? sumText(n) + ' = ' : '') + n;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// ---------- Szene ----------
const S = makeMix($('#simwrap'), { onTap: (i) => onTap(i) }, { ambient: false });
const scene = S.scene;
Object.assign(S.opts, { halfWidth: 5.5, halfHeight: 3.0, tilt: 0.6 });
S.opts.look = new THREE.Vector3(0, 0.85, 0.8);
// Bei fast quadratischer Fläche (Bild groß, iPad hochkant) etwas mehr von oben schauen, damit die Höhe genutzt wird
S.onResize = (w, h) => { S.opts.tilt = Math.min(0.82, Math.max(0.6, 0.6 + (1.6 - w / h) * 0.35)); };
S.resize();
S.setDark(isDark());
// Im großen Bild lässt sich das Steuerpult ausblenden: dann bekommt die Platine die ganze Breite
{
  const pb = document.createElement('button'); pb.type = 'button'; pb.className = 'big-btn pult-btn';
  const upd = () => { const off = document.body.classList.contains('nopult'); pb.textContent = off ? '☰ Pult zeigen' : '⇥ Pult ausblenden'; };
  pb.addEventListener('click', () => { document.body.classList.toggle('nopult'); upd(); });
  upd(); $('.stage').appendChild(pb);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { S.setDark(isDark()); X.keepSky(); });
// Weihnachts-Modus: im Dezember bis 6. Januar automatisch an, Wahl wird gespeichert
const X = makeXmas(S);
const XKEY = 'bin-xmas';
const xmasDefault = () => { const d = new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); };
function setXmas(on, save = true) {
  X.set(on);
  if (save) try { localStorage.setItem(XKEY, on ? '1' : '0'); } catch (e) {}
  $('#xmas-btn').classList.toggle('on', on); $('#xmas-btn').textContent = on ? '❄ Weihnachten: an' : '❄ Weihnachten: aus';
  $('#xmas-banner').hidden = !on; document.body.classList.toggle('xmas', on); if (typeof renderBadges === 'function') renderBadges();
  $$('.xmas-only').forEach((el) => (el.hidden = !on));
  if (!on && typeof mode !== 'undefined' && mode === 'nordpol') setMode('bits');
  else if (save && mode === 'tresor') enter('tresor');
}

// Tafel über den Klötzen. parts: Liste von [Text, Farbe]; Farbe 'm' = gedämpft, leer = Schriftfarbe
const signCanvas = document.createElement('canvas'); signCanvas.width = 1400; signCanvas.height = 220;
const signTex = new THREE.CanvasTexture(signCanvas); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 4;
const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.32), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
sign.position.set(0, 2.55, -0.6); scene.add(sign);
function setSign(parts, ok = false) {
  const dk = isDark(), g = signCanvas.getContext('2d'), W = 1400, H = 220;
  g.clearRect(0, 0, W, H);
  g.fillStyle = ok ? (dk ? '#173628' : '#e6f7ec') : (dk ? '#1d2430' : '#ffffff'); rrect(g, 8, 8, W - 16, H - 16, 60); g.fill();
  g.strokeStyle = ok ? '#2ed59a' : (dk ? '#2c3646' : '#e6e0d4'); g.lineWidth = 8; rrect(g, 8, 8, W - 16, H - 16, 60); g.stroke();
  let size = 112;
  const measure = () => { g.font = `800 ${size}px ${ROUND}`; return parts.map(([t]) => g.measureText(t).width); };
  let widths = measure();
  while (widths.reduce((a, b) => a + b, 0) > W - 90 && size > 40) { size -= 6; widths = measure(); }
  g.textBaseline = 'middle';
  let x = (W - widths.reduce((a, b) => a + b, 0)) / 2;
  parts.forEach(([t, c], k) => { g.fillStyle = c === 'm' ? (dk ? '#8f99a8' : '#8a7f6c') : (c || (dk ? '#e6eaf1' : '#2b2a28')); g.fillText(t, x, H / 2 + 6); x += widths[k]; });
  signTex.needsUpdate = true;
}
// Summe der Stellenwerte; bei nur einer Eins ohne „= …“
const eqSum = (bits, total) => { const e = eqParts(bits); return e.length > 1 ? [...e, [' = ', 'm'], [String(total)]] : e.length ? e : [['0']]; };
const eqParts = (bits) => {
  const ones = bits.map((b, p) => b ? p : -1).filter((p) => p >= 0), out = [];
  ones.forEach((p, j) => { if (j) out.push([' + ', 'm']); out.push([String(VALUES[p]), COLORS[p]]); });
  return out;
};

// Fliegende Plättchen (Rest oder Bit) von der Tafel zum Klotz
let tokens = [];
function flyToken(r, pos, dur, onLand) {
  const col = r ? COLORS[pos] : '#fffaf0';
  const tex = canvasTex(128, 128, (g) => {
    g.fillStyle = col; g.fillRect(0, 0, 128, 128);
    g.fillStyle = r ? '#fff' : OFF; g.font = `800 92px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(r), 64, 70);
  });
  const m = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.5, 0.5, 3, 0.1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
  m.castShadow = true; scene.add(m);
  tokens.push({ m, from: new THREE.Vector3(3.2, 2.5, -0.4), to: new THREE.Vector3(xOf(pos), 1.25, 0), t: 0, dur, onLand });
}
function updateTokens(dt) {
  for (let k = tokens.length - 1; k >= 0; k--) {
    const tk = tokens[k]; tk.t += dt / tk.dur;
    const f = Math.min(1, tk.t), e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
    tk.m.position.lerpVectors(tk.from, tk.to, e); tk.m.position.y += Math.sin(Math.PI * f) * 1.3;
    tk.m.rotation.set(f * Math.PI * 2, f * Math.PI, 0);
    if (tk.t >= 1) { scene.remove(tk.m); tokens.splice(k, 1); tk.onLand?.(); }
  }
}
function clearTokens() { tokens.forEach((t) => scene.remove(t.m)); tokens = []; }

// Fragezeichen-Würfel über dem Klotz, um den es gerade geht (Mitmach-Modus)
let qTok = null;
function showQ(pos) {
  hideQ();
  const tex = canvasTex(128, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = BLUE; g.font = `800 96px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 72); });
  qTok = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.62, 0.62, 3, 0.12), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
  qTok.castShadow = true; qTok.userData = { shake: 0, base: new THREE.Vector3(xOf(pos), 1.65, 0) }; scene.add(qTok);
}
function hideQ() { if (qTok) { scene.remove(qTok); qTok = null; } }
function updateQ(dt, t) {
  if (!qTok) return;
  const u = qTok.userData; u.shake = Math.max(0, u.shake - dt * 1.8);
  qTok.position.copy(u.base); qTok.position.y += Math.sin(t * 2.4) * 0.12; qTok.position.x += Math.sin(u.shake * 40) * 0.18 * u.shake;
  qTok.rotation.set(Math.sin(t * 1.3) * 0.25, t * 0.8, Math.sin(u.shake * 40) * 0.3 * u.shake);
}

// ---------- Ton ----------
let snd = true;
function tone(freqs, type = 'sine', len = 0.18, vol = 0.16) {
  if (!snd) return;
  const a = audio(), t0 = a.currentTime;
  freqs.forEach((f, k) => {
    const o = a.createOscillator(), g = a.createGain(), t = t0 + k * 0.09;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + 0.05);
  });
}
const chime = () => tone([660, 880, 1320], 'triangle', 0.22, 0.14);
const fanfare = () => { if (snd) tone([523, 659, 784, 1047], 'triangle', 0.3, 0.12); };
const buzz = () => tone([180, 140], 'square', 0.22, 0.06);
$('#xmas-btn').addEventListener('click', () => { audio(); setXmas(!X.on); });
$('#snd').addEventListener('click', () => { snd = !snd; setSound(snd); if (snd) audio(); $('#snd').textContent = snd ? '🔊' : '🔈'; });

// ---------- Klötze ----------
let nb = 8, locked = false;
const active = (p) => p >= 8 - nb;
function showCubes(bits, decided = () => true) {
  frame();
  S.cubes.forEach((c, p) => {
    const v = active(p) ? bits[p] : 0, d = active(p) && decided(p);
    S.bits[p] = d ? v : 0; c.setInstant(d ? v : 0);
    c.setAlpha(!active(p) ? 0.13 : d ? 1 : 0.28);
    c.padBase.set(active(p) && d ? '#fffaf0' : '#e4ded2');
  });
}
// Bildausschnitt: bei 4 Bit fährt die Kamera an die vier Klötze heran, damit alles gut lesbar bleibt
function frame() { const four = nb === 4; S.focusXT = four ? 1.85 : nb === 5 ? 1.25 : 0; S.zoomT = four ? 0.74 : nb === 5 ? 0.84 : 1; }
const value = () => S.bits.reduce((s, b, i) => s + (active(i) ? b * VALUES[i] : 0), 0);
const curBin = () => S.bits.slice(8 - nb).join('');

// ---------- Erklär-Abspieler (Station 1: Dual → Dezimal, 2: Restverfahren, 3: Zweierpotenzen) ----------
const P = { on: false, method: '', N: 0, steps: [], idx: 0, playing: false, t: 0, events: [], stopAfter: -1, waiting: false, speed: 1, mitmach: true, score: { ok: 0, all: 0 } };
const TITLES = { b2d: 'Wie geht das nochmal? Dual → Dezimal', rest: 'Restverfahren', pot: 'Wie geht das nochmal? Zweierpotenzen' };

function build(method, N) {
  const st = [{ k: 'intro' }];
  if (method === 'b2d') {
    bitsOf(N).forEach((b, p) => { if (b && active(p)) st.push({ k: 'add', pos: p }); });
    st.push({ k: 'done' });
  } else if (method === 'rest') {
    let x = N, pos = 7;
    do { st.push({ k: 'div', n: x, q: Math.floor(x / 2), r: x % 2, pos }); x = Math.floor(x / 2); pos--; } while (x > 0);
    st.push({ k: 'read' }, { k: 'sum' });
  } else {
    let r = N;
    for (let p = 0; p < 8; p++) { const v = VALUES[p], fit = v <= r; st.push({ k: 'cmp', pos: p, v, rem: r, fit, after: fit ? r - v : r }); if (fit) r -= v; }
    st.push({ k: 'done' }, { k: 'sum' });
  }
  return st;
}
function pStart(method, N, autoplay = false) {
  Object.assign(P, { on: true, method, N, steps: build(method, N), playing: false, stopAfter: -1, score: { ok: 0, all: 0 } });
  locked = true; nb = method === 'b2d' ? nb : 8;
  $('#player').hidden = false;
  $('#p-title').textContent = TITLES[method];
  $('#p-numrow').hidden = method !== 'rest';
  $('#p-close').hidden = method === 'rest';
  $('#p-moderow').hidden = method === 'b2d';
  $('#p-num').value = N;
  showScore(); pPlay(0);
  if (autoplay) { P.playing = true; pButtons(); }
}
function pStop() {
  if (!P.on) return;
  Object.assign(P, { on: false, playing: false, waiting: false, events: [] });
  clearTokens(); hideQ(); S.clearPulses(); $('#ask').classList.remove('show');
  $('#player').hidden = true; locked = false;
}
const at = (t, fn) => P.events.push({ t, fn });

// Zustand vor Schritt i sofort herstellen (für Zurück und Vor)
function pApply(i) {
  clearTokens(); hideQ(); S.clearPulses(); P.events = []; P.waiting = false; $('#ask').classList.remove('show');
  const before = P.steps.slice(0, i), bits = bitsOf(P.N);
  if (P.method === 'b2d') {
    showCubes(bits);
    const sum = before.filter((s) => s.k === 'add').reduce((a, s) => a + VALUES[s.pos], 0);
    S.setScreen('Σ ' + sum, true);
  } else {
    const done = new Set(before.filter((s) => s.k === 'div' || s.k === 'cmp').map((s) => s.pos));
    const all = before.some((s) => s.k === 'read' || s.k === 'done');
    showCubes(bits, (p) => all || done.has(p));
    if (P.method === 'pot') { const last = before.filter((s) => s.k === 'cmp').pop(); S.setScreen('Rest ' + (last ? last.after : P.N), true); }
    else S.setScreen('BIT·CPU');
  }
  pTable(i);
}

function pPlay(i) {
  P.idx = i; P.t = 0; pApply(i);
  const st = P.steps[i], say = $('#p-say'), N = P.N;
  $('#p-stepno').textContent = `Schritt ${i + 1} von ${P.steps.length}`;
  st.dur = 3;
  if (st.k === 'intro') {
    if (P.method === 'b2d') {
      setSign([['Dualzahl ', 'm'], [spaced(binStr(N, nb)), BLUE], [' = ?', 'm']]);
      say.innerHTML = `Welche Zahl ist <b>${spaced(binStr(N, nb))}</b>? Jeder Klotz hat einen Stellenwert, von rechts 1, 2, 4, 8 … Wir zählen die Stellenwerte aller <b>Einsen</b> zusammen. Der Strom bringt sie zum Chip.`;
    } else if (P.method === 'rest') {
      setSign([[`${N}`], [' in eine Dualzahl umwandeln', 'm']]);
      say.innerHTML = `Wir wandeln <b>${N}</b> in eine Dualzahl um. Dazu teilen wir immer wieder <b>durch 2</b> und merken uns jedes Mal den <b>Rest</b>. Der Rest ist immer 0 oder 1, also genau ein Bit.`;
    } else {
      setSign([[`${N}`], [' mit Zweierpotenzen umwandeln', 'm']]);
      say.innerHTML = `Wir wandeln <b>${N}</b> um. Wir fangen links beim größten Stellenwert <b>128</b> an und fragen jedes Mal: <b>Passt er noch hinein?</b> Wenn ja, ist das Bit 1 und wir ziehen ihn ab.`;
    }
    st.dur = 3.4;
  } else if (st.k === 'add') {
    const v = VALUES[st.pos];
    say.innerHTML = `Der Klotz mit dem Stellenwert <b style="color:${COLORS[st.pos]}">${v}</b> zeigt 1. Also kommt <b>${v}</b> dazu.`;
    const sumBefore = P.steps.slice(0, i).filter((s) => s.k === 'add').reduce((a, s) => a + VALUES[s.pos], 0);
    at(0.2, () => S.spawnToChip(st.pos, () => {
      const sum = sumBefore + v; S.setScreen('Σ ' + sum, true); playBlock(st.pos, true);
      const adds = P.steps.slice(1, i + 1).map((s) => s.pos);
      setSign(eqSum(VALUES.map((_, p) => adds.includes(p) ? 1 : 0), sum));
    }));
    st.dur = 0.2 + (Math.abs(xOf(st.pos)) + 1.8) / 3.2 + 0.9;
  } else if (st.k === 'done' && P.method === 'b2d') {
    const b = binStr(N, nb);
    setSign([...eqSum(bitsOf(N), N), [' ✓', '#2ed59a']], true);
    say.innerHTML = `Zusammen: <b>${sumEq(N)}</b>. Die Dualzahl <b>${spaced(b)}</b> ist also die Dezimalzahl <b>${N}</b>. Die Nullen zählen nicht mit.`;
    S.setScreen('Σ ' + N, true); st.dur = 3.5;
  } else if (st.k === 'div' && P.mitmach && !st.answered) {
    ask(st, `${st.n} : 2 →  Rest?`, ['0', '1'],
      [[`${st.n} : 2 = `], ['?', BLUE], ['   Rest ', 'm'], ['?', BLUE]],
      `Du bist dran: Teile <b>${st.n}</b> durch 2. Bleibt ein Rest übrig? Tippe <b>0</b> oder <b>1</b>.`);
  } else if (st.k === 'div') {
    const first = st.pos === 7, rc = st.r ? COLORS[st.pos] : OFF;
    setSign([[`${st.n} : 2 = ${st.q}`], ['   Rest ', 'm'], [String(st.r), rc]]);
    say.innerHTML = `<b>${st.n} : 2 = ${st.q}</b>, Rest <b style="color:${rc}">${st.r}</b>. ` +
      (st.r ? `${st.n} ist ungerade, also bleibt 1 übrig. ` : `${st.n} ist gerade, also bleibt nichts übrig. `) +
      `Der Rest kommt in die <b>${VALUES[st.pos]}er-Stelle</b>.` + (first ? ' Der erste Rest gehört immer <b>ganz nach rechts</b>.' : st.q ? ` Mit <b>${st.q}</b> geht es weiter.` : ' Jetzt ist 0 erreicht.');
    landAt(st.r, st.pos, i, 0.5); st.dur = 2.9;
  } else if (st.k === 'read') {
    const b = P.steps.filter((s) => s.k === 'div').map((s) => s.r).reverse().join(''), full = b.padStart(8, '0');
    setSign([[`${N} = `], [spaced(full), BLUE], ['₂', 'm']]);
    say.innerHTML = `Bei 0 sind wir fertig. Die Reste <b>von unten nach oben</b> gelesen ergeben die Dualzahl <b>${b}</b>.` + (b.length < 8 ? ` Die Stellen davor bleiben 0: <b>${spaced(full)}</b>.` : '');
    at(0.4, () => S.cubes.forEach((c) => { if (c.alpha < 1) { c.setAlpha(1); c.pop = 1; c.padBase.set('#fffaf0'); } }));
    st.dur = 3.4;
  } else if (st.k === 'cmp' && P.mitmach && !st.answered && st.rem > 0) {
    ask(st, `Passt ${st.v} in ${st.rem}?`, ['0 · nein', '1 · ja'],
      [['Passt ', 'm'], [String(st.v), COLORS[st.pos]], [' in ', 'm'], [String(st.rem)], ['?', 'm']],
      `Du bist dran: Passt <b>${st.v}</b> in <b>${st.rem}</b>? Wenn ja, ist das Bit <b>1</b>. Wenn nein, ist es <b>0</b>.`);
  } else if (st.k === 'cmp') {
    if (st.fit) {
      setSign([[String(st.v), COLORS[st.pos]], [' passt:  ', 'm'], [`${st.rem} − ${st.v} = ${st.after}`]]);
      say.innerHTML = `<b>${st.v}</b> passt in <b>${st.rem}</b>. Das Bit ist <b style="color:${COLORS[st.pos]}">1</b>, und es bleiben ${st.rem} − ${st.v} = <b>${st.after}</b>.` + (st.after === 0 ? ' Rest 0: Alle weiteren Bits sind 0.' : '');
    } else {
      setSign([[String(st.v), OFF], [' passt nicht in ', 'm'], [String(st.rem)], ['   Bit ', 'm'], ['0', OFF]]);
      say.innerHTML = st.rem === 0 ? `Es ist nichts mehr übrig. Das Bit für <b>${st.v}</b> ist <b>0</b>.` : `<b>${st.v}</b> ist größer als <b>${st.rem}</b> und passt nicht hinein. Das Bit ist <b>0</b>.`;
    }
    landAt(st.fit ? 1 : 0, st.pos, i, 0.4, () => S.setScreen('Rest ' + st.after, true));
    st.dur = st.rem === 0 ? 1.9 : 2.7;
  } else if (st.k === 'done') {
    const full = binStr(N, 8);
    setSign([[`${N} = `], [spaced(full), BLUE], ['₂', 'm']]);
    say.innerHTML = `Alle Stellen sind fertig. ${N} = ${sumText(N)}, also <b>${spaced(full)}</b>. Führende Nullen darf man weglassen: <b>${N.toString(2)}</b>.`;
    st.dur = 3.2;
  } else if (st.k === 'sum') {
    const ones = bitsOf(N).map((b, p) => b ? p : -1).filter((p) => p >= 0);
    setSign([['Probe: ', 'm'], ['?']]);
    say.innerHTML = 'Probe mit Strom: Jede 1 schickt ihren Stellenwert zum Chip. Der Chip zählt alles zusammen.';
    S.setScreen('Σ 0', true);
    let sum = 0; const parts = [];
    ones.forEach((p, k) => at(0.6 + k * 0.75, () => S.spawnToChip(p, () => {
      sum += VALUES[p]; parts.push(p); parts.sort((x, y) => x - y);
      S.setScreen('Σ ' + sum, true); playBlock(p, true);
      const done = parts.length === ones.length;
      setSign([...eqSum(VALUES.map((_, q) => parts.includes(q) ? 1 : 0), sum), ...(done ? [[' ✓', '#2ed59a']] : [])], done);
      if (done) {
        say.innerHTML = `Probe: <b>${sumEq(sum)}</b> ✓ Das ist wieder unsere Zahl. Die Umwandlung stimmt.` +
          (P.mitmach && P.score.all ? `<br><span class="score">Du hattest <b>${P.score.ok} von ${P.score.all}</b> Antworten beim ersten Versuch richtig.</span>` : '');
        if (P.method === 'pot' && mode === 'tresor') tresorShown();
      }
    })));
    st.dur = 0.6 + ones.length * 0.75 + 3.2;
  }
  pButtons();
}
// Plättchen fliegt auf den Klotz, Klotz wird festgelegt
function landAt(bit, pos, i, t0, extra) {
  at(t0, () => flyToken(bit, pos, 1.1, () => {
    const c = S.cubes[pos];
    c.setAlpha(1); c.padBase.set('#fffaf0');
    if (bit) S.setBit(pos, 1, true); else { c.pop = 1; playBlock(pos, false); }
    $('#prow' + i)?.querySelector('.r')?.classList.add('set');
    extra?.();
  }));
}

// Mitmach-Modus: Frage stellen, auf 0/1 warten
function ask(st, label, captions, signParts, text) {
  P.waiting = true; st.tries = 0; st.dur = Infinity;
  pTable(P.idx);
  setSign(signParts);
  $('#p-say').innerHTML = text;
  $('#ask-label').textContent = label;
  $$('#ask button').forEach((b, k) => { b.textContent = captions[k]; b.classList.remove('wrong'); b.classList.toggle('long', captions[k].length > 2); });
  $('#ask').classList.add('show');
  showQ(st.pos);
}
function answer(v) {
  const st = P.steps[P.idx];
  if (!P.on || !P.waiting || !st) return;
  audio(); st.tries++;
  const right = st.k === 'div' ? st.r : (st.fit ? 1 : 0);
  if (v === right) {
    if (st.tries === 1) P.score.ok++;
    P.score.all++; showScore(); chime();
    st.answered = true; $('#ask').classList.remove('show');
    pPlay(P.idx);
    $('#p-say').innerHTML = '<span class="ok">Richtig!</span> ' + $('#p-say').innerHTML;
    P.playing = true; pButtons();
  } else {
    buzz(); if (qTok) qTok.userData.shake = 1;
    const btn = $(`#ask [data-v="${v}"]`); btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
    let why;
    if (st.k === 'div') why = st.r
      ? `<b>${st.n}</b> ist <b>ungerade</b> (letzte Ziffer 1, 3, 5, 7 oder 9). Halbieren geht nicht ganz auf: ${st.q} + ${st.q} = ${st.n - 1}, es bleibt <b>1</b> übrig.`
      : `<b>${st.n}</b> ist <b>gerade</b> (letzte Ziffer 0, 2, 4, 6 oder 8). Gerade Zahlen lassen sich ohne Rest halbieren: ${st.q} + ${st.q} = ${st.n}.`;
    else why = st.fit
      ? `<b>${st.v}</b> ist nicht größer als <b>${st.rem}</b>, er passt also hinein: ${st.rem} − ${st.v} = ${st.after}.`
      : `<b>${st.v}</b> ist größer als <b>${st.rem}</b>. Er passt nicht hinein.`;
    $('#p-say').innerHTML = `<span class="no">Nicht ganz.</span> ${why} Versuch es nochmal.`;
  }
}
function showScore() {
  $('#p-score').textContent = P.mitmach ? (P.score.all ? `Beim ersten Versuch richtig: ${P.score.ok} von ${P.score.all}` : 'Bei jedem Schritt bist du dran.') : 'Die Animation zeigt alles vor.';
}
$$('#ask button').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.v)));
document.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea, select')) return;
  if (P.waiting && (e.key === '0' || e.key === '1')) answer(+e.key);
});

function pTable(i) {
  const rows = [];
  if (P.method === 'b2d') {
    const added = new Set(P.steps.slice(1, i + 1).filter((s) => s.k === 'add' && P.steps.indexOf(s) < i).map((s) => s.pos));
    if (P.steps[i].k === 'done') P.steps.forEach((s) => s.k === 'add' && added.add(s.pos));
    rows.push('<tr class="th"><td>Stelle</td><td>Bit</td><td>zählt</td></tr>');
    for (let p = 8 - nb; p < 8; p++) {
      const b = bitsOf(P.N)[p];
      rows.push(`<tr class="${P.steps[i].pos === p ? 'cur' : ''}"><td>${VALUES[p]}</td><td class="r set" style="--c:${b ? COLORS[p] : OFF}">${b}</td><td class="pl">${b ? (added.has(p) ? '+ ' + VALUES[p] : '…') : '–'}</td></tr>`);
    }
  } else {
    // Rest- bzw. Bit-Spalte; ab dem Ableseschritt zeigt ein Pfeil direkt daneben die Leserichtung
    const rest = P.method === 'rest', kind = rest ? 'div' : 'cmp';
    const list = P.steps.map((st, k) => [st, k]).filter(([st, k]) => st.k === kind && k <= i);
    const reading = ['read', 'done', 'sum'].includes(P.steps[i].k), n = list.length;
    rows.push(rest ? '<tr class="th"><td>Zahl</td><td></td><td>Ergebnis</td><td>Stelle</td><td>Rest</td><td></td></tr>'
                   : '<tr class="th"><td>Stellenwert</td><td></td><td>Rest danach</td><td>Bit</td><td></td></tr>');
    list.forEach(([st, k], j) => {
      const q = k === i && P.waiting, delay = reading ? (rest ? n - 1 - j : j) * 0.35 : 0;
      const arr = reading && j === 0 ? `<td class="arr ${rest ? 'up' : 'down'}" rowspan="${n}"><i></i><span>${rest ? 'lesen ↑' : 'lesen ↓'}</span></td>` : (j === 0 ? `<td rowspan="${n}"></td>` : '');
      const rc = reading ? 'r set rd' : `r ${k < i ? 'set' : ''} ${q ? 'q' : ''}`;
      if (rest) rows.push(`<tr id="prow${k}" class="${k === i ? 'cur' : ''}"><td>${st.n}</td><td class="op">: 2 =</td><td>${q ? '?' : st.q}</td><td class="pl">${VALUES[st.pos]}er</td>
        <td class="${rc}" style="--c:${st.r ? COLORS[st.pos] : OFF};animation-delay:${delay}s">${q ? '?' : st.r}</td>${arr}</tr>`);
      else { const b = st.fit ? 1 : 0;
        rows.push(`<tr id="prow${k}" class="${k === i ? 'cur' : ''}"><td>${st.v}</td><td class="op">${q ? 'passt?' : st.fit ? 'passt' : 'passt nicht'}</td><td class="pl">${q ? '' : 'Rest ' + st.after}</td>
        <td class="${rc}" style="--c:${b ? COLORS[st.pos] : OFF};animation-delay:${delay}s">${q ? '?' : b}</td>${arr}</tr>`); }
    });
    if (reading) {
      const digits = rest ? list.map(([st]) => [st.r, st.pos]).reverse() : list.map(([st]) => [st.fit ? 1 : 0, st.pos]);
      const bx = digits.map(([d, pos], j) => `<span class="bx" style="--c:${d ? COLORS[pos] : OFF};animation-delay:${j * 0.35}s">${d}</span>`).join('');
      const word = digits.map(([d]) => d).join('').replace(/^0+(?=.)/, '');
      $('#p-tbody').innerHTML = rows.join('');
      $('#p-readline').innerHTML = (rest ? 'Lies die Rest-Spalte <b>von unten nach oben</b>. Der letzte Rest ist die erste Ziffer:'
                                         : 'Lies die Bit-Spalte <b>von oben nach unten</b>, also von 128 bis 1:') + `<div class="bxrow">${bx}<b class="eq">= ${word}₂</b></div>`;
      return;
    }
  }
  $('#p-tbody').innerHTML = rows.join('');
  $('#p-readline').innerHTML = '';
}
function pButtons() {
  const last = P.idx === P.steps.length - 1, finished = last && P.t >= (P.steps[P.idx].dur || 0) && !P.playing;
  $('#p-play').textContent = P.playing ? (P.waiting ? '… du bist dran' : '⏸ Pause') : finished ? (P.method === 'rest' ? '🎲 Nächste Zahl' : '↺ Nochmal') : '▶ Abspielen';
  $('#p-prev').disabled = P.idx === 0; $('#p-next').disabled = last;
  $('#p-dots').innerHTML = P.steps.map((_, k) => `<i class="${k === P.idx ? 'cur' : k < P.idx ? 'done' : ''}"></i>`).join('');
}
function pUpdate(dt) {
  if (!P.on || !P.playing || P.waiting) return;
  P.t += dt;
  for (let k = P.events.length - 1; k >= 0; k--) if (P.t >= P.events[k].t) { const e = P.events[k]; P.events.splice(k, 1); e.fn(); }
  if (P.t >= P.steps[P.idx].dur && P.events.length === 0) {
    if (P.idx < P.steps.length - 1 && P.stopAfter !== P.idx) pPlay(P.idx + 1); else { P.playing = false; P.stopAfter = -1; pButtons(); }
  }
}
const randN = () => { let n; do { n = rnd(9, 255); } while (n === P.N); return n; };
$('#p-play').addEventListener('click', () => {
  audio(); P.stopAfter = -1;
  const last = P.idx === P.steps.length - 1;
  if (P.playing) P.playing = false;
  else if (last && P.t >= P.steps[P.idx].dur) { if (P.method === 'rest') pStart('rest', randN(), true); else { pPlay(0); P.playing = true; } }
  else { if (P.t >= P.steps[P.idx].dur) pPlay(Math.min(P.idx + 1, P.steps.length - 1)); P.playing = true; }
  pButtons();
});
const stepTo = (i) => { audio(); pPlay(i); P.playing = true; P.stopAfter = i; pButtons(); };
$('#p-next').addEventListener('click', () => stepTo(Math.min(P.idx + 1, P.steps.length - 1)));
$('#p-prev').addEventListener('click', () => stepTo(Math.max(P.idx - 1, 0)));
$('#p-num').addEventListener('change', () => pStart('rest', Math.max(1, Math.min(255, Math.round(+$('#p-num').value || 1)))));
$('#p-rand').addEventListener('click', () => pStart('rest', randN()));
$('#p-speed').addEventListener('input', () => { P.speed = +$('#p-speed').value; $('#o-p-speed').textContent = P.speed.toFixed(1).replace('.', ',') + '×'; });
$('#p-mode').addEventListener('click', () => {
  P.mitmach = !P.mitmach;
  $('#p-mode').textContent = P.mitmach ? '👆 Mitmachen: an' : '👀 Nur zuschauen';
  $('#p-mode').classList.toggle('on', P.mitmach);
  pStart(P.method, P.N);
});
$('#p-close').addEventListener('click', () => { pStop(); enter(mode); });

// ---------- Station 1: Bits und Stellenwerte ----------
const B = { bits: Array(8).fill(0) };
function bitsShow() {
  const v = value(), hide = $('#b-hide').checked, ones = S.bits.some((b, p) => b && active(p));
  if (!ones) setSign([['Tippe auf einen Klotz', 'm']]);
  else if (hide) setSign([['Dualzahl ', 'm'], [spaced(curBin()), BLUE], [' = ?', 'm']]);
  else setSign(eqSum(S.bits.map((b, p) => active(p) ? b : 0), v));
  S.setScreen(hide ? 'Σ ?' : 'Σ ' + v, true);
  B.bits = S.bits.slice();
}
$$('input[name="nb"]').forEach((r) => r.addEventListener('change', () => { if (!r.checked) return; nb = +r.value; showCubes(S.bits); bitsShow(); }));
$('#b-clear').addEventListener('click', () => { S.cubes.forEach((_, p) => S.setBit(p, 0, false)); bitsShow(); });
$('#b-rand').addEventListener('click', () => {
  audio(); const n = rnd(1, 2 ** nb - 1);
  bitsOf(n).forEach((b, p) => setTimeout(() => { if (mode === 'bits' && !P.on) { S.setBit(p, active(p) ? b : 0, p === 7); if (p === 7) bitsShow(); } }, p * 60));
});
$('#b-hide').addEventListener('change', bitsShow);
$('#b-explain').addEventListener('click', () => { audio(); let n = value(); if (!n) n = rnd(1, 2 ** nb - 1); pStart('b2d', n, true); });

// ---------- Station 3: Tresor ----------
const T = { goal: 0, count: 0, open: false, shown: false };
function tresorNew() {
  T.goal = rnd(9, 255); T.open = false; T.shown = false;
  showCubes(Array(8).fill(0)); tresorShow();
}
function tresorShow() {
  const v = value(), d = T.goal - v, showNow = $('#t-show').checked;
  $('#ro-t-goal').textContent = T.goal;
  $('#ro-t-now').textContent = showNow || T.open ? v : '?';
  $('#ro-t-hint').textContent = T.open ? (T.shown ? 'gezeigt' : 'offen!') : d > 0 ? 'zu klein' : d < 0 ? 'zu groß' : '';
  $('#ro-t-count').textContent = T.count;
  if (T.open) return;
  setSign([[X.on ? '🎁 Ziel: ' : '🔒 Ziel: ', 'm'], [String(T.goal)], [d > 0 ? '   zu klein ↑' : d < 0 ? '   zu groß ↓' : '', d > 0 ? '#ff9f43' : '#ff6b6b']]);
  S.setScreen(showNow ? 'Σ ' + v : d > 0 ? 'zu klein' : d < 0 ? 'zu groß' : '', true);
  if (d === 0 && value() > 0) {
    T.open = true; T.count++; chime(); setTimeout(fanfare, 250);
    if (X.on) X.burst(0, 1.6, 0.4, 120);
    setSign([[X.on ? '🎁 Geschenk offen!  ' : '🔓 Offen!  ', '#2ed59a'], ...eqSum(S.bits, T.goal)], true);
    S.setScreen('Σ ' + v, true); S.cubes.forEach((c) => (c.pop = 1)); S.chipPop = 1;
    tresorShow();
  }
}
function tresorShown() {
  T.open = true; T.shown = true; tresorShow();
}
$('#t-new').addEventListener('click', () => { pStop(); locked = false; tresorNew(); });
$('#t-show').addEventListener('change', tresorShow);
$('#t-explain').addEventListener('click', () => { audio(); pStart('pot', T.goal, true); });

// ---------- Station 4: Übung ----------
const Q = { level: 1, type: '', n: 0, done: false, ok: 0, all: 0, streak: 0, best: 0, num: 0 };
function qNew() {
  nb = Q.level === 1 ? 4 : 8;
  let n; do { n = Q.level === 1 ? rnd(1, 15) : rnd(16, 255); } while (n === Q.n);
  Object.assign(Q, { n, type: Math.random() < 0.5 ? 'b2d' : 'd2b', done: false }); Q.num++;
  S.clearPulses();
  $('#q-num').textContent = Q.num; $('#q-feedback').innerHTML = ''; $('#q-feedback').className = 'feedback';
  $('#q-in').value = ''; $('#q-check').disabled = false;
  if (Q.type === 'b2d') {
    showCubes(bitsOf(n)); locked = true;
    setSign([['Welche Zahl ist ', 'm'], [spaced(binStr(n, nb)), BLUE], ['?', 'm']]);
    $('#q-task').innerHTML = `Welche Dezimalzahl ist die Dualzahl <b>${spaced(binStr(n, nb))}</b>? Tippe sie ein.`;
    $('#q-in').hidden = false;
  } else {
    showCubes(Array(8).fill(0)); locked = false;
    setSign([['Stelle ', 'm'], [String(n)], [' ein', 'm']]);
    $('#q-task').innerHTML = `Stelle die Zahl <b>${n}</b> mit den Klötzen ein (antippen). Dann drücke „Prüfen“.`;
    $('#q-in').hidden = true;
  }
  S.setScreen('Σ ?', true);
  $('#q-level-hint').textContent = Q.level === 1 ? '4 Bit, Zahlen bis 15' : '8 Bit, Zahlen bis 255';
}
function qCheck() {
  if (Q.done) return;
  let right, mine;
  if (Q.type === 'b2d') {
    const raw = $('#q-in').value.trim();
    if (raw === '') { $('#q-feedback').textContent = 'Gib zuerst eine Zahl ein.'; return; }
    mine = +raw; right = mine === Q.n;
  } else { mine = value(); right = mine === Q.n; }
  Q.done = true; locked = true; Q.all++; if (Q.level === 1) { q1n++; try { localStorage.setItem('binm-q1n', String(q1n)); } catch (e) {} } $('#q-check').disabled = true;
  const how = `${spaced(binStr(Q.n, nb))} = ${sumEq(Q.n)}`;
  if (right) {
    Q.ok++; Q.streak++; Q.best = Math.max(Q.best, Q.streak); chime(); if (X.on && Q.streak % 5 === 0) { X.burst(0, 1.6, 0.4, 100); setTimeout(fanfare, 300); }
    $('#q-feedback').className = 'feedback ok'; $('#q-feedback').innerHTML = `<strong>Richtig!</strong> ${how}`;
    setSign([...eqSum(bitsOf(Q.n), Q.n), [' ✓', '#2ed59a']], true);
    bitsOf(Q.n).forEach((b, p) => { if (b) setTimeout(() => S.spawnToChip(p), p * 120); });
    S.setScreen('Σ ' + Q.n, true);
  } else {
    Q.streak = 0; buzz();
    $('#q-feedback').className = 'feedback no';
    $('#q-feedback').innerHTML = Q.type === 'b2d'
      ? `<strong>Leider nicht.</strong> Du hast ${mine} eingegeben. Richtig ist: ${how}`
      : `<strong>Leider nicht.</strong> Du hast ${spaced(curBin())} = ${mine} eingestellt. Richtig ist: ${how}`;
    setSign([['Richtig: ', 'm'], [spaced(binStr(Q.n, nb)), BLUE], [' = ', 'm'], [String(Q.n)]]);
    if (Q.type === 'd2b') bitsOf(Q.n).forEach((b, p) => setTimeout(() => S.setBit(p, active(p) ? b : 0, false), 500 + p * 90));
    S.setScreen('Σ ' + Q.n, true);
  }
  $('#ro-q-score').textContent = `${Q.ok} / ${Q.all}`; $('#ro-q-streak').textContent = Q.streak; $('#ro-q-best').textContent = Q.best;
}
$('#q-check').addEventListener('click', () => { audio(); qCheck(); });
$('#q-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); audio(); qCheck(); } });
$('#q-next').addEventListener('click', () => { audio(); qNew(); });
$$('input[name="q-level"]').forEach((r) => r.addEventListener('change', () => { if (r.checked) { Q.level = +r.value; Q.streak = 0; qNew(); } }));

// ---------- Weihnachts-Station: Nordpol-Botschaft ----------
// Jeder Buchstabe ist eine 5-Bit-Zahl: A = 1 … Z = 26 (2⁵ = 32 Muster reichen für 26 Buchstaben)
const WORDS = ['SCHNEE', 'STERN', 'ENGEL', 'KERZE', 'RENTIER', 'GESCHENK', 'WICHTEL', 'LEBKUCHEN', 'NIKOLAUS', 'ADVENT', 'SCHLITTEN', 'TANNE', 'GLOCKE', 'ZIMTSTERN', 'PUNSCH', 'KRIPPE'];
const NP = { word: '', codes: [], sel: -1, count: 0, bits: Array(8).fill(0), order: [], hit: false };
const code5 = (ch) => (ch.charCodeAt(0) - 64).toString(2).padStart(5, '0');
$('#np-abc').innerHTML = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c, k) => `<span><b>${c}</b> ${k + 1}</span>`).join('');
function npNew() {
  if (!NP.order.length) NP.order = WORDS.slice().sort(() => Math.random() - 0.5);
  let w; do { w = NP.order.pop() || WORDS[0]; } while (w === NP.word && NP.order.length);
  Object.assign(NP, { word: w, codes: [...w].map(code5), sel: -1, bits: Array(8).fill(0) });
  $('#np-codes').innerHTML = NP.codes.map((c, k) => `<div class="np-item"><button class="np-code" type="button" data-k="${k}">${c}</button><input class="np-in" maxlength="1" aria-label="Buchstabe ${k + 1}" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>`).join('');
  $$('#np-codes .np-code').forEach((b) => b.addEventListener('click', () => { audio(); NP.sel = +b.dataset.k; NP.hit = false; npShow(); }));
  $$('#np-codes .np-in').forEach((inp, k, all) => inp.addEventListener('input', () => {
    inp.value = inp.value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(-1); inp.classList.remove('ok', 'no');
    if (inp.value && all[k + 1]) { all[k + 1].focus(); NP.sel = k + 1; NP.hit = false; npShow(); }
  }));
  $('#np-fb').innerHTML = ''; $('#np-fb').className = 'feedback';
  if (mode === 'nordpol') { showCubes(NP.bits); npShow(); }
}
function npShow() {
  $$('#np-codes .np-code').forEach((b, k) => b.classList.toggle('sel', k === NP.sel));
  const v = value();
  S.setScreen('Σ ' + v, true);
  if (NP.sel < 0) { setSign([['🎄 Tippe einen Code an', 'm']]); return; }
  const c = NP.codes[NP.sel], target = parseInt(c, 2);
  if (curBin() === c) {
    setSign([['Code ', 'm'], [c, BLUE], [' = ', 'm'], [String(target)], ['  → Tabelle!', '#2ed59a']], true);
    if (!NP.hit) { NP.hit = true; chime(); $$('#np-codes .np-code')[NP.sel]?.classList.add('hit'); }
  } else setSign([['Stelle ', 'm'], [c, BLUE], [' ein · jetzt: ', 'm'], [curBin()]]);
}
$('#np-new').addEventListener('click', () => { audio(); npNew(); });
$('#np-check').addEventListener('click', () => {
  audio();
  const ins = $$('#np-codes .np-in'), got = ins.map((i) => i.value).join('');
  let ok = 0;
  ins.forEach((inp, k) => { const r = inp.value === NP.word[k]; inp.classList.toggle('ok', r); inp.classList.toggle('no', !!inp.value && !r); if (r) ok++; });
  if (ok === NP.word.length) {
    NP.count++; $('#ro-np-count').textContent = NP.count; setTimeout(() => award('nordpol'), 2600);
    $('#np-fb').className = 'feedback ok'; $('#np-fb').innerHTML = `<strong>Entschlüsselt: ${NP.word}!</strong> 🎉 Frohe Weihnachten von den Wichteln. Weiter mit „Neue Botschaft“.`;
    setSign([['🎄 ', 'm'], [NP.word, '#2ed59a'], [' ✓', '#2ed59a']], true); fanfare(); X.burst(0, 1.6, 0.4, 140);
  } else {
    buzz(); $('#np-fb').className = 'feedback no';
    $('#np-fb').innerHTML = got.length < NP.word.length ? `Es fehlen noch Buchstaben (${ok} von ${NP.word.length} richtig).` : `${ok} von ${NP.word.length} Buchstaben stimmen. Die roten nochmal prüfen.`;
  }
});

// ---------- Belohnungen: ein Stern pro geschaffter Station (an Weihnachten eine Kugel am Baum) ----------
const BKEY = 'binm-badges'; // eigener Speicher für die Mission: alte Stände aus früheren Fassungen zählen nicht
let BG = {}; try { BG = JSON.parse(localStorage.getItem(BKEY) || '{}') || {}; } catch (e) { BG = {}; }
const B_TEXT = { start: 'Eignungstest bestanden!', bits: 'Level 1 geschafft!', rest: 'Level 2 geschafft!', tresor: 'Level 3 geschafft!',
  uebung: 'Level 4 geschafft!', finale: 'Der Schlitten ist gestartet!', nordpol: 'Bonus: Funkspruch vom Nordpol entschlüsselt!' };
const BALLS = ['start', 'bits', 'rest', 'tresor', 'uebung'];
const LNAME = { start: 'Eignungstest', bits: 'Level 1', rest: 'Level 2', tresor: 'Level 3', uebung: 'Level 4', finale: 'Countdown', nordpol: 'Bonus Nordpol' };
// Funksprüche der Missionskontrolle (Geschichte „Mission Nordpol-Orbit“)
const STORY = {
  start: 'Willkommen zum Astronautentraining! Bevor ihr an den Bordcomputer dürft, kommt der Eignungstest.',
  bits: 'Lernt den Bordcomputer kennen: Jeder Klotz ist ein Schalter, und jeder Schalter hat einen Wert.',
  rest: 'Die Bodenstation funkt Dezimalzahlen. Übersetzt sie in Nullen und Einsen für den Bordcomputer.',
  tresor: 'Die Ladeluke mit den Geschenken ist verriegelt. Knackt die Codes, sonst fliegt der Schlitten leer.',
  uebung: 'Letzte Prüfung im Flugsimulator: schnell und sicher umrechnen.',
  finale: 'Countdown! Den Startcode findet ihr nur im Missionsbogen auf Papier.',
  nordpol: 'Bonus: Vom Nordpol kommt ein verschlüsselter Funkspruch.' };
// Level: jede Station wird erst frei, wenn die vorige geschafft ist (Lehrkräfte mit Code: alles frei)
const GOAL = { start: 'Beantworte alle Fragen richtig und drücke „Antworten prüfen“.',
  finale: 'Löst den Missionsbogen, gebt den Startcode ein und zündet die Triebwerke.',
  bits: 'Löse die Aufgaben unter der Simulation (Zusatz nicht nötig) und drücke „Antworten prüfen“.',
  rest: 'Löse die Aufgaben unter der Simulation (Zusatz nicht nötig) und drücke „Antworten prüfen“.',
  tresor: 'Knacke drei Tresore, löse die Aufgaben unter der Simulation und drücke „Antworten prüfen“.',
  uebung: 'Löse 10 Aufgaben auf Stufe 1, fülle die Aufgaben darunter aus und drücke „Antworten prüfen“.',
  nordpol: 'Entschlüssle eine Geheimbotschaft vom Nordpol.' };
const levelOf = (m) => MODES.indexOf(m) + 1;
const isUnlocked = (m) => { const i = MODES.indexOf(m); return document.body.classList.contains('sol-on') || MODES.slice(0, Math.max(0, i)).every((x) => BG[x]); };
function renderLevels() {
  $$('.tab').forEach((t) => { const lk = !isUnlocked(t.dataset.mode); t.classList.toggle('locked', lk); t.setAttribute('aria-disabled', String(lk)); });
  const g = $('#level-goal'); if (!g || !mode) return;
  const nx = MODES[levelOf(mode)], hasNext = nx && (nx !== 'nordpol' || X.on);
  g.innerHTML = `<span class="lg-story">📡 ${STORY[mode]}</span> ` + (BG[mode]
    ? `<b>${mode === 'finale' ? 'Mission erfüllt 🚀' : LNAME[mode] + ' geschafft ✓'}</b>` + (LCODE[mode] ? ` · Level-Code: <span class="lg-code">${levelCode(mode)}</span>` : '') + (hasNext ? ` <button type="button" class="lg-next">Weiter: ${LNAME[nx]} →</button>` : '')
    : `<b>Ziel:</b> ${GOAL[mode]}`);
  const b = g.querySelector('.lg-next'); if (b) b.addEventListener('click', () => setMode(nx));
}
new MutationObserver(() => renderLevels()).observe(document.body, { attributes: true, attributeFilter: ['class'] });
function renderBadges() {
  $$('#badges [data-b]').forEach((el) => el.classList.toggle('got', !!BG[el.dataset.b]));
  $$('.tab').forEach((t) => t.classList.toggle('done', !!BG[t.dataset.mode]));
  const keys = BALLS, n = keys.filter((k) => BG[k]).length;
  $('#b-label').textContent = BG.finale ? 'Mission erfüllt! 🚀' : X.on ? `${n} von ${keys.length} Kugeln am Baum` : `${n} von ${keys.length} Sternen`;
  $('.b-tree').classList.toggle('all', !!BG.finale);
  if (typeof renderFinale === 'function') renderFinale();
  renderLevels();
  if (typeof renderChecks === 'function' && document.querySelector('.lvl-check')) renderChecks();
}
let toastT = 0;
function toast(html) { const t = $('#toast'); t.innerHTML = html; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); }
function award(k) {
  if (BG[k]) return;
  BG[k] = 1; try { localStorage.setItem(BKEY, JSON.stringify(BG)); } catch (e) {}
  renderBadges();
  const nx = MODES[MODES.indexOf(k) + 1], open = nx && (nx !== 'nordpol' || X.on);
  const head = BALLS.includes(k) ? (X.on ? '<b>Neue Kugel am Baum</b> · ' : '<b>Neuer Stern</b> · ') : '';
  toast(head + B_TEXT[k] + (LCODE[k] ? `<br>Level-Code: <b>${levelCode(k)}</b>` : '') + (open ? `<br>🔓 <b>${LNAME[nx]} ist frei!</b>` : ''));
  if (open) flash(nx, 'unlock');
  if (snd) tone([784, 988, 1175, 1568], 'triangle', 0.25, 0.1);
}
function resetBadges() {
  BG = {}; q1n = 0;
  try { localStorage.setItem(BKEY, '{}'); localStorage.setItem('binm-q1n', '0'); localStorage.setItem('binm-finish', ''); localStorage.setItem('binm-t0', String(Date.now())); } catch (er) {}
  renderBadges(); setMode('start');
}
$('#clear-answers').addEventListener('click', (e) => { if (e.target.textContent === 'Wirklich löschen?') resetBadges(); });

// ---------- Aufgaben prüfen: ein Level ist geschafft, wenn alle Pflichtaufgaben stimmen ----------
// Level-Codes für das Arbeitsblatt (leicht verschlüsselt, damit sie nicht direkt im Quelltext stehen)
const LCODE = { bits: 'VEVNT0s=', rest: 'TEVYSVA=', tresor: 'VElCUk8=', uebung: 'UkVTQUw=' };
const levelCode = (m) => atob(LCODE[m]).split('').reverse().join('');
let q1n = 0; try { q1n = +localStorage.getItem('binm-q1n') || 0; } catch (e) {}
const numOf = (v) => v.replace(/\s+/g, '').replace(/^0+(?=\d)/, '');
const binOf = (v) => { const t = v.replace(/[\s.,_]/g, ''); return /^[01]+$/.test(t) ? parseInt(t, 2) : NaN; };
const val = (id) => ($('#' + id)?.value || '').trim();
const eq = (id, want) => numOf(val(id)) === String(want);
const isBin = (id, n) => binOf(val(id)) === n;
const sel = (id, want) => val(id) === want;
const filled = (id, min = 1) => val(id).replace(/\s+/g, ' ').length >= min;
const ITEMS = {
  start: [
    { ids: ['q0-1'], ok: (id) => sel(id, '2'), hint: 'Das Dualsystem heißt auch Zweiersystem.' },
    { ids: ['q0-2'], ok: (id) => sel(id, '0 und 1'), hint: 'Denk an einen Schalter: aus oder an.' },
    { ids: ['q0-3'], ok: (id) => sel(id, '8'), hint: 'Ein Byte ist die Zahl, die im Binär-Labor ganz oben in der 8-Bit-Anzeige steht.' },
    { ids: ['q0-4'], ok: (id) => sel(id, '300'), hint: 'Die 3 steht an der Hunderterstelle.' },
    { ids: ['q0-5'], ok: (id) => sel(id, 'zehnmal'), hint: 'Einer, Zehner, Hunderter, Tausender …' },
    { ids: ['q0-6'], ok: (id) => sel(id, 'Strom an oder aus lässt sich sicher unterscheiden'), hint: 'Was kann ein elektrischer Schalter gut unterscheiden?' },
    { ids: ['q0-7'], ok: (id) => sel(id, '4'), hint: 'Schreib alle Möglichkeiten auf: aus-aus, aus-an, …' },
  ],
  bits: [
    { ids: ['b1-v1', 'b1-v2', 'b1-v3', 'b1-v4'], ok: (id, k) => eq(id, [1, 2, 4, 8][k]), hint: 'Schalte nur diesen einen Klotz an und lies die Zahl am Chip ab.' },
    { ids: ['b1-g1', 'b1-g2', 'b1-g3'], ok: (id, k) => sel(id, ['doppelt', '128', '0 und 1'][k]), hint: 'Schau dir die Stellenwerte 1, 2, 4, 8 … an.' },
    { ids: ['b1-d1', 'b1-d2', 'b1-d3', 'b1-d4', 'b1-d5'], ok: (id, k) => eq(id, [5, 9, 15, 128, 100][k]), hint: 'Zähle die Stellenwerte aller Einsen zusammen.' },
    { ids: ['b1-r1', 'b1-r2', 'b1-r3', 'b1-r4', 'b1-r5'], ok: (id) => filled(id), hint: 'Schreib auch die Rechnung auf, z. B. 4 + 1.' },
    { ids: ['b1-k'], ok: (id) => filled(id, 10), hint: 'Bitte in einem ganzen Satz beantworten.' },
    { ids: ['b1-e'], ok: (id) => filled(id, 10), hint: 'Bitte in einem ganzen Satz beantworten.' },
  ],
  rest: [
    { ids: ['b2-1'], ok: (id) => filled(id, 10), hint: 'Bitte in einem ganzen Satz beantworten.' },
    { ids: ['b2-u1', 'b2-u2', 'b2-u3', 'b2-u4'], ok: (id, k) => isBin(id, [13, 50, 100, 255][k]), hint: 'Teile immer durch 2 und lies die Reste von unten nach oben. Probe: Stellenwerte der Einsen zusammenzählen.' },
    { ids: ['b2-g1', 'b2-g2', 'b2-g3', 'b2-g4'], ok: (id, k) => sel(id, ['rechts', 'unten nach oben', '0', '1'][k]), hint: 'Spiel das Restverfahren ab und schau genau auf die Tabelle.' },
    { ids: ['b2-4'], ok: (id) => filled(id, 10), hint: 'Bitte in einem ganzen Satz beantworten.' },
  ],
  tresor: [
    { ids: ['b3-z1', 'b3-z2', 'b3-z3'], ok: (id) => { const z = +numOf(val(id)); const d = binOf(val(id.replace('z', 'd'))); return z >= 1 && z <= 255 && d === z; },
      also: (id) => id.replace('z', 'd'), hint: 'Zielzahl und Dualzahl müssen zusammenpassen: Die Stellenwerte der Einsen ergeben die Zielzahl.' },
    { ids: ['b3-2'], ok: (id) => filled(id, 15), hint: 'Beschreibe das Verfahren in mehreren Schritten.' },
    { ids: ['b3-u1', 'b3-u2', 'b3-u3'], ok: (id, k) => isBin(id, [77, 200, 31][k]), hint: 'Nimm von links immer den größten Stellenwert, der noch hineinpasst.' },
  ],
  uebung: [
    { ids: ['b4-1'], ok: (id) => filled(id) && q1n >= 10, hint: () => q1n >= 10 ? 'Trag dein Ergebnis ein.' : `Du hast erst ${q1n} von 10 Aufgaben auf Stufe 1 gelöst.` },
    { ids: ['b4-2'], ok: (id) => filled(id, 15), hint: 'Schreib die Aufgabe und deinen Rechenweg auf.' },
  ],
};
function checkLevel(m, box) {
  const sec = box.closest('section');
  sec.querySelectorAll('.lvl-hint').forEach((h) => h.remove());
  let bad = 0, firstBad = null;
  for (const it of ITEMS[m]) {
    let itBad = false;
    it.ids.forEach((id, k) => {
      const good = it.ok(id, k), els = [$('#' + id), it.also && $('#' + it.also(id))].filter(Boolean);
      els.forEach((el) => { el.classList.toggle('ck-ok', good); el.classList.toggle('ck-bad', !good); });
      if (!good) { itBad = true; firstBad = firstBad || els[0]; }
    });
    if (itBad) {
      bad++;
      const li = $('#' + it.ids[0]).closest('li'), h = document.createElement('p');
      h.className = 'lvl-hint'; h.textContent = '✗ ' + (typeof it.hint === 'function' ? it.hint() : it.hint);
      const sol = li.querySelector('.sol'); sol ? li.insertBefore(h, sol) : li.appendChild(h);
    }
  }
  const msg = box.querySelector('.lvl-msg');
  if (bad) {
    msg.innerHTML = `Noch <b>${bad}</b> ${bad === 1 ? 'Aufgabe stimmt' : 'Aufgaben stimmen'} nicht oder ${bad === 1 ? 'fehlt' : 'fehlen'}. Die roten Felder zeigen, wo.`;
    msg.className = 'lvl-msg bad';
    if (firstBad) firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (snd) tone([330, 262], 'triangle', 0.2, 0.08);
  } else {
    msg.textContent = ''; msg.className = 'lvl-msg';
    award(m); renderChecks();
  }
}
function renderChecks() {
  $$('.lvl-check').forEach((box) => {
    const m = box.dataset.mode, done = !!BG[m], nx = MODES[levelOf(m)], hasNext = nx && (nx !== 'nordpol' || X.on);
    box.querySelector('.lvl-done').hidden = !done;
    const cb = box.querySelector('.lvl-code b'); if (cb) cb.textContent = done ? levelCode(m) : '';
    box.querySelector('.lvl-next').hidden = !(done && hasNext);
    if (hasNext) box.querySelector('.lvl-next').textContent = `Weiter: ${LNAME[nx]} →`;
  });
}
function setupChecks() { $$('section.mode-panel').forEach((sec) => {
  const m = sec.dataset.mode; if (!ITEMS[m]) return;
  const box = document.createElement('div'); box.className = 'lvl-check'; box.dataset.mode = m;
  box.innerHTML = `<div class="lvl-row"><button type="button" class="btn primary lvl-btn">✓ Antworten prüfen</button><p class="lvl-msg"></p></div>
    <div class="lvl-done" hidden>${LCODE[m] ? `<p class="lvl-code">${LNAME[m]} geschafft! Dein Level-Code: <b></b></p>
    <p class="lvl-note">Tragt den Code im Missionsbogen bei ${LNAME[m]} ein.</p>` : `<p class="lvl-code">${B_TEXT[m]}</p>`}
    <button type="button" class="btn lvl-next" hidden></button></div>`;
  sec.appendChild(box);
  box.querySelector('.lvl-btn').addEventListener('click', () => { audio(); checkLevel(m, box); });
  box.querySelector('.lvl-next').addEventListener('click', () => { setMode(MODES[levelOf(m)]); $('.tabs').scrollIntoView({ behavior: 'smooth' }); });
  sec.addEventListener('input', (e) => { e.target.classList.remove('ck-ok', 'ck-bad'); });
  sec.addEventListener('change', (e) => { e.target.classList.remove('ck-ok', 'ck-bad'); });
}); }

// ---------- Countdown: Startcode aus dem Missionsbogen, Start des Schlittens ----------
let T0 = 0; try { T0 = +localStorage.getItem('binm-t0') || 0; if (!T0) { T0 = Date.now(); localStorage.setItem('binm-t0', String(T0)); } } catch (e) { T0 = Date.now(); }
const hcode = (t) => { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
const clockOf = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
function finishTime() { try { return +localStorage.getItem('binm-finish') || 0; } catch (e) { return 0; } }
function renderFinale() {
  const st = $('#fin-status'); if (!st) return;
  st.innerHTML = [...BALLS, 'finale'].map((k) => `<li class="${BG[k] ? 'ok' : ''}"><span>${BG[k] ? '✓' : '○'}</span>${LNAME[k]}${LCODE[k] && BG[k] ? ` <code>${levelCode(k)}</code>` : ''}</li>`).join('');
  const done = $('#fin-done'), t = finishTime();
  done.hidden = !BG.finale;
  if (BG.finale) {
    const min = t && T0 ? Math.max(1, Math.round((t - T0) / 60000)) : 0;
    done.innerHTML = `<p class="fin-big">🚀 Mission erfüllt!</p>
      <p>Der Weihnachtsschlitten ist gestartet${t ? ` um <b>${clockOf(t)} Uhr</b>` : ''}${min ? ` · Trainingszeit <b>${min} min</b>` : ''}.</p>
      <p class="fin-note">Zeigt dieses Bild eurer Lehrkraft. Die schnellste Crew bekommt die Urkunde.</p>`;
  }
  $('#fin-code').disabled = $('#fin-go').disabled = !!BG.finale;
}
function launchFx() {
  const el = document.createElement('div'); el.className = 'launch-fx'; el.innerHTML = '<span class="sled">🛷</span><span class="rocket">🚀</span>';
  document.body.appendChild(el); setTimeout(() => el.parentNode && el.parentNode.removeChild(el), 4200);
  showCubes([1, 1, 1, 1, 1, 1, 1, 1]); S.setScreen('255', true); setSign([['🚀 START!  ', '#2ed59a'], ['Mission erfüllt']], true);
  for (let k = 0; k < 8; k++) setTimeout(() => X.burst(xOf(k), 1.2, 0.1, 30), k * 120);
  if (snd) { tone([392, 523, 659, 784, 1047], 'triangle', 0.3, 0.12); setTimeout(fanfare, 900); }
}
function setupFinale() {
  const inp = $('#fin-code'), fb = $('#fin-fb');
  const go = () => {
    audio();
    const t = inp.value.toUpperCase().replace(/[^A-ZÄÖÜ]/g, '');
    if (!t) { fb.textContent = 'Gebt zuerst den Startcode ein.'; return; }
    if (hcode(t) !== 3749478112) {
      fb.textContent = 'Der Startcode stimmt nicht. Prüft den Missionsbogen: Jedes Feld ist ein Buchstabe (A = 1, B = 2 … Z = 26).'; fb.className = 'feedback bad';
      inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); if (snd) tone([330, 262], 'triangle', 0.2, 0.08); return;
    }
    fb.textContent = ''; fb.className = 'feedback';
    try { localStorage.setItem('binm-finish', String(Date.now())); } catch (e) {}
    launchFx(); award('finale'); renderFinale();
  };
  $('#fin-go').addEventListener('click', go);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  renderFinale();
}
// Live-Zähler im Kopf: zählt binär von 0 bis 255
{
  let n = 0; const box = $('#hc-bits'); box.innerHTML = VALUES.map((_, k) => `<span style="--c:${COLORS[k]}">0</span>`).join('');
  const cells = [...box.children];
  const step = () => { n = (n + 1) % 256; cells.forEach((c, k) => { const b = (n >> (7 - k)) & 1; c.textContent = b; c.classList.toggle('on', !!b); }); $('#hc-dec').innerHTML = `= ${n}`; };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(step, 700); else step();
}

// Lichteffekt beim Antippen von Knöpfen (nur Weihnachten)
document.addEventListener('pointerdown', (e) => {
  if (!X.on || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!e.target.closest('.btn, .tab, .np-code, .seg label, .big-btn, #ask button, .check')) return;
  const add = (cls, css) => { const el = document.createElement('span'); el.className = cls; el.style.cssText = css; document.body.appendChild(el); setTimeout(() => el.remove(), 800); };
  add('tap-ring', `left:${e.clientX}px;top:${e.clientY}px`);
  const cols = ['#f2c14e', '#ff5a5a', '#4fd18b', '#fff1d0'];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283 + Math.random() * 0.4, r = 28 + Math.random() * 26;
    add('tap-spark', `left:${e.clientX}px;top:${e.clientY}px;--c:${cols[k % 4]};--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px`); }
}, { passive: true });

// ---------- Antippen ----------
function onTap(i) {
  if (locked || !active(i)) return;
  audio();
  const v = S.bits[i] ? 0 : 1;
  S.setBit(i, v, true);
  if (X.on && v) X.burst(xOf(i), 1.2, 0.1, 22);
  if (mode === 'bits') { if (v) S.spawnToChip(i); bitsShow(); }
  else if (mode === 'tresor') { if (!T.open) tresorShow(); }
  else if (mode === 'nordpol') { if (v) S.spawnToChip(i); npShow(); }
}

// ---------- Stationen ----------
const MODES = ['start', 'bits', 'rest', 'tresor', 'uebung', 'finale', 'nordpol'];
let mode = 'start';
function enter(m) {
  locked = false;
  if (m === 'start') { nb = 4; showCubes(B.bits); setSign([['🚀 Mission Nordpol-Orbit', '#2ed59a']], true); }
  else if (m === 'finale') { nb = 8; if (BG.finale) { showCubes([1, 1, 1, 1, 1, 1, 1, 1]); S.setScreen('255', true); setSign([['🚀 START!  ', '#2ed59a'], ['Mission erfüllt']], true); } else { showCubes([0, 0, 0, 0, 0, 0, 0, 0]); setSign([['Countdown: Startcode?', '#e0b84f']], true); } }
  else if (m === 'bits') { nb = +$('input[name="nb"]:checked').value; showCubes(B.bits); bitsShow(); }
  else if (m === 'rest') { nb = 8; pStart('rest', P.method === 'rest' && P.N ? P.N : randN()); }
  else if (m === 'tresor') { nb = 8; if (!T.goal) tresorNew(); else { showCubes(T.open ? bitsOf(T.goal) : S.bits); if (!T.open) tresorShow(); else { setSign([[X.on ? '🎁 Geschenk offen!  ' : '🔓 Offen!  ', '#2ed59a'], ...eqSum(bitsOf(T.goal), T.goal)], true); tresorShow(); } } }
  else if (m === 'nordpol') { nb = 5; if (!NP.word) npNew(); showCubes(NP.bits); npShow(); }
  else { qNew(); }
}
function flash(m, cls) { const t = $(`.tab[data-mode="${m}"]`); if (!t) return; t.classList.toggle(cls, false); void t.offsetWidth; t.classList.toggle(cls, true); }
function setMode(m) {
  if (m === 'nordpol' && !X.on) m = 'bits';
  if (!isUnlocked(m)) {
    const prev = MODES[MODES.indexOf(m) - 1];
    toast(`🔒 <b>${LNAME[m]} ist noch gesperrt.</b><br>Erst ${LNAME[prev]}: ${GOAL[prev]}`);
    flash(m, 'shake');
    return;
  }
  if ((mode === 'bits' || mode === 'start') && !P.on) B.bits = S.bits.slice();
  if (mode === 'nordpol') NP.bits = S.bits.slice();
  pStop(); mode = m;
  $$('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.mode === m)));
  $$('.mode-panel').forEach((p) => (p.hidden = p.dataset.mode !== m));
  $('#quiz-panel').hidden = m !== 'uebung';
  renderLevels();
  try { history.replaceState(null, '', '#' + m); } catch (e) { /* z. B. in Vorschau-Fenstern ohne eigene Adresse */ }
  enter(m);
}
$$('.tab').forEach((t) => t.addEventListener('click', (e) => { e.preventDefault(); setMode(t.dataset.mode); }));
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (MODES.includes(h) && h !== mode) setMode(h); });

// ---------- Statusleiste ----------
const BAR = {
  start: () => `Eignungstest · Dualzahl <b>${spaced(curBin())}</b> = <b>${value()}</b>`,
  finale: () => BG.finale ? 'Countdown · <b>Schlitten gestartet ✓</b>' : 'Countdown · Startcode aus dem Missionsbogen fehlt',
  bits: () => `Dualzahl <b>${spaced(curBin())}</b> · Dezimalzahl <b>${$('#b-hide').checked ? '?' : value()}</b> · <b>${nb}</b> Bit`,
  rest: () => `Zahl <b>${P.N}</b> · Schritt <b>${P.idx + 1}</b> von ${P.steps.length} · Tempo <b>${P.speed.toFixed(1).replace('.', ',')}×</b>`,
  tresor: () => `Zielzahl <b>${T.goal}</b> · Dualzahl <b>${spaced(curBin())}</b> · Geknackt <b>${T.count}</b>`,
  nordpol: () => `Code <b>${NP.sel >= 0 ? NP.codes[NP.sel] : '–'}</b> · Klötze <b>${curBin()}</b> = <b>${value()}</b> · Entschlüsselt <b>${NP.count}</b>`,
  uebung: () => `Stufe <b>${Q.level}</b> · Aufgabe <b>${Q.num}</b> · Richtig <b>${Q.ok} / ${Q.all}</b> · Serie <b>${Q.streak}</b>`,
};
function readouts() {
  $('#stage-bar').innerHTML = P.on && mode !== 'rest' ? `Erklärung · Zahl <b>${P.N}</b> · Schritt <b>${P.idx + 1}</b> von ${P.steps.length}` : BAR[mode]();
  $('#ro-b-bin').textContent = spaced(curBin());
  $('#ro-b-dec').textContent = $('#b-hide').checked ? '?' : value();
}

// ---------- Hauptschleife ----------
const clock = new THREE.Clock();
let roT = 0;
function loop() {
  const raw = Math.min(clock.getDelta(), 1 / 20), t = clock.elapsedTime;
  const dt = P.on ? raw * P.speed : raw;
  pUpdate(dt);
  const sdt = P.on && !P.playing ? 0 : P.waiting ? raw : dt;
  updateTokens(sdt); updateQ(raw, t);
  S._dt = raw; S.update(sdt, t); X.update(raw, t); S.updateCamera(t);
  sign.position.x = S.focusX; sign.position.y = 2.55 - (1 - S.zoom) * 1.3; sign.scale.setScalar(S.zoom * 0.92 + 0.08);
  S.render();
  roT -= raw; if (roT <= 0) { roT = 0.15; readouts(); }
  requestAnimationFrame(loop);
}
setupChecks();
setupFinale();
{ let v = null; try { v = localStorage.getItem(XKEY); } catch (e) {} setXmas(v === null ? xmasDefault() : v === '1', false); }
renderBadges();
window.__lab = { S, P, Q, T, NP, X, setXmas, setMode, answer, get mode() { return mode; } };
{ const h = location.hash.slice(1); setMode(MODES.includes(h) && isUnlocked(h) ? h : MODES.filter((x) => isUnlocked(x) && x !== 'nordpol').pop()); }
loop();
