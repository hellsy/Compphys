// Probe: Restverfahren (Dezimal -> Dual) als 3D-Erklärung im Mischform-Look.
// Gerechnet wird echt: n wird wiederholt ganzzahlig durch 2 geteilt, der Rest (n % 2) ist das nächste Bit von rechts.
// Zum Schluss die Probe: Der Strom bringt jeden Stellenwert eines 1-Bits zum Chip, der Chip addiert.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { VALUES, xOf, audio, setSound, playBlock, canvasTex, rrect, ROUND, makeMix } from './common.js';

const $ = id => document.getElementById(id);
const COLORS = ['#ff6b6b', '#ff9f43', '#fecb3e', '#2ed59a', '#38c6f4', '#5b8cff', '#9b6bff', '#ff73c3'];

const s = makeMix($('mix'), { onTap: () => {} }, { ambient: false });
const scene = s.scene;
s.opts.halfWidth = 6.0; s.opts.halfHeight = 3.2; s.opts.look = new THREE.Vector3(0, 0.85, 0.8); s.opts.tilt = 0.6;
s.resize();

// ---------- Tafel über den Klötzen ----------
const signCanvas = document.createElement('canvas'); signCanvas.width = 1400; signCanvas.height = 220;
const signTex = new THREE.CanvasTexture(signCanvas); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 4;
const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.32), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
sign.position.set(0, 2.55, -0.6); scene.add(sign);
// parts: Liste von [Text, Farbe]
function setSign(parts, ok = false) {
  const g = signCanvas.getContext('2d'), W = 1400, H = 220;
  g.clearRect(0, 0, W, H);
  g.fillStyle = ok ? '#e6f7ec' : '#ffffff'; rrect(g, 8, 8, W - 16, H - 16, 60); g.fill();
  g.strokeStyle = ok ? '#2ed59a' : '#e6e0d4'; g.lineWidth = 8; rrect(g, 8, 8, W - 16, H - 16, 60); g.stroke();
  g.font = `800 112px ${ROUND}`; g.textBaseline = 'middle';
  const widths = parts.map(([t]) => g.measureText(t).width);
  let x = (W - widths.reduce((a, b) => a + b, 0)) / 2;
  parts.forEach(([t, c], k) => { g.fillStyle = c || '#2b2a28'; g.fillText(t, x, H / 2 + 6); x += widths[k]; });
  signTex.needsUpdate = true;
}

// ---------- Rest-Plättchen, das von der Tafel zum Klotz fliegt ----------
let tokens = [];
function flyToken(r, pos, dur, onLand) {
  const col = r ? COLORS[pos] : '#fffaf0';
  const tex = canvasTex(128, 128, (g) => {
    g.fillStyle = col; g.fillRect(0, 0, 128, 128);
    g.fillStyle = r ? '#fff' : '#b5ab9a'; g.font = `800 92px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(r), 64, 70);
  });
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
  const m = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.5, 0.5, 3, 0.1), mat);
  m.castShadow = true; scene.add(m);
  const from = new THREE.Vector3(3.2, 2.5, -0.4);       // rechts auf der Tafel steht der Rest
  const to = new THREE.Vector3(xOf(pos), 1.25, 0);
  tokens.push({ m, from, to, t: 0, dur, onLand });
}
function updateTokens(dt) {
  for (let k = tokens.length - 1; k >= 0; k--) {
    const tk = tokens[k]; tk.t += dt / tk.dur;
    const f = Math.min(1, tk.t), e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
    tk.m.position.lerpVectors(tk.from, tk.to, e);
    tk.m.position.y += Math.sin(Math.PI * f) * 1.3;
    tk.m.rotation.set(f * Math.PI * 2, f * Math.PI, 0);
    if (tk.t >= 1) { scene.remove(tk.m); tokens.splice(k, 1); tk.onLand?.(); }
  }
}

// ---------- Schritte ----------
let N = 0, steps = [], idx = 0, playing = false, stepT = 0, speed = 1, events = [], stopAfter = -1;
// Mitmach-Modus: Bei jeder Division tippen die Schüler den Rest selbst
let mitmach = true, waiting = false, qTok = null, score = { ok: 0, all: 0 };
function buildSteps(n) {
  const st = [{ k: 'intro' }];
  let x = n, pos = 7;
  do { st.push({ k: 'div', n: x, q: Math.floor(x / 2), r: x % 2, pos }); x = Math.floor(x / 2); pos--; } while (x > 0);
  st.push({ k: 'read' }, { k: 'sum' });
  return st;
}
const bitsOf = n => VALUES.map(v => (n & v) ? 1 : 0);
const divs = () => steps.filter(x => x.k === 'div');
const binStr = () => divs().map(d => d.r).reverse().join('');

// Zustand vor Schritt i sofort herstellen (für Zurück/Vor-Springen)
function applyUpTo(i) {
  tokens.forEach(t => scene.remove(t.m)); tokens = []; s.clearPulses(); events = [];
  hideQuestion();
  const done = new Set();
  steps.slice(0, i).forEach(st => { if (st.k === 'div') done.add(st.pos); });
  const readDone = steps.slice(0, i).some(st => st.k === 'read');
  s.cubes.forEach((c, p) => {
    const decided = done.has(p) || readDone;
    const v = decided ? bitsOf(N)[p] : 0;
    s.bits[p] = v; c.setInstant(v); c.setAlpha(decided ? 1 : 0.28); c.pad.material.color.set(decided ? '#fffaf0' : '#efe9dd');
  });
  s.setScreen('BIT·CPU'); s.focusXT = 0; s.zoomT = 1;
  renderTable(i);
}
function at(t, fn) { events.push({ t, fn }); }

function play(i) {
  idx = i; stepT = 0; applyUpTo(i);
  const st = steps[i];
  const say = $('say');
  $('stepno').textContent = `Schritt ${i + 1} von ${steps.length}`;
  if (st.k === 'intro') {
    setSign([[`${N}`, '#2b2a28'], [' in eine Dualzahl umwandeln', '#8a7f6c']]);
    say.innerHTML = `Wir wandeln <b>${N}</b> in eine Dualzahl um. Dazu teilen wir immer wieder <b>durch 2</b> und merken uns jedes Mal den <b>Rest</b>. Der Rest ist immer 0 oder 1, also genau ein Bit.`;
    st.dur = 3.2;
  } else if (st.k === 'div' && mitmach && !st.answered) {
    ask(st, i);
  } else if (st.k === 'div') {
    const first = st.pos === 7;
    const rc = st.r ? COLORS[st.pos] : '#b5ab9a';
    setSign([[`${st.n} : 2 = ${st.q}`, '#2b2a28'], ['   Rest ', '#8a7f6c'], [String(st.r), rc]]);
    say.innerHTML = `<b>${st.n} : 2 = ${st.q}</b>, Rest <b style="color:${rc}">${st.r}</b>. ` +
      (st.r ? `${st.n} ist ungerade, also bleibt 1 übrig. ` : `${st.n} ist gerade, also bleibt nichts übrig. `) +
      `Der Rest kommt in die <b>${VALUES[st.pos]}er-Stelle</b>.` +
      (first ? ' Der erste Rest gehört immer <b>ganz nach rechts</b>.' : ` Mit <b>${st.q}</b> geht es weiter.`);
    at(0.5, () => flyToken(st.r, st.pos, 1.1, () => {
      const c = s.cubes[st.pos];
      c.setAlpha(1); c.pad.material.color.set('#fffaf0');
      if (st.r) s.setBit(st.pos, 1, true); else { c.pop = 1; playBlock(st.pos, false); }
      markRest(i);
    }));
    st.dur = 2.9;
  } else if (st.k === 'read') {
    const b = binStr(), full = b.padStart(8, '0');
    setSign([[`${N} = `, '#2b2a28'], [full, '#5b8cff'], ['₂', '#8a7f6c']]);
    say.innerHTML = `Bei 0 sind wir fertig. Die Reste <b>von unten nach oben</b> gelesen ergeben die Dualzahl <b>${b}</b>.` +
      (b.length < 8 ? ` Die Stellen davor bleiben 0: <b>${full}</b>.` : '');
    $('arrow').classList.add('show'); $('readline').innerHTML = `↑ Reste von unten nach oben lesen: <b>${b}</b>`;
    at(0.4, () => s.cubes.forEach((c, p) => { if (c.alpha < 1) { c.setAlpha(1); c.pop = 1; c.pad.material.color.set('#fffaf0'); } }));
    st.dur = 3.4;
  } else if (st.k === 'sum') {
    const ones = bitsOf(N).map((b, p) => b ? p : -1).filter(p => p >= 0);
    setSign([['Probe: ', '#8a7f6c'], ['?', '#2b2a28']]);
    say.innerHTML = 'Probe mit Strom: Jede 1 schickt ihren Stellenwert zum Chip. Der Chip zählt alles zusammen.';
    $('arrow').classList.add('show'); $('readline').innerHTML = `↑ Reste von unten nach oben lesen: <b>${binStr()}</b>`;
    s.setScreen('Σ 0', true);
    let sum = 0; const parts = [];
    ones.forEach((p, k) => at(0.6 + k * 0.75, () => s.spawnToChip(p, () => {
      sum += VALUES[p]; parts.push(p); parts.sort((x, y) => x - y);   // Anzeige immer von groß nach klein
      s.setScreen('Σ ' + sum, true); playBlock(p, true);
      const seq = []; parts.forEach((q, j) => { if (j) seq.push([' + ', '#8a7f6c']); seq.push([String(VALUES[q]), COLORS[q]]); });
      const done = parts.length === ones.length;
      setSign([...seq, [' = ', '#8a7f6c'], [String(sum), '#2b2a28'], ...(done ? [[' ✓', '#2ed59a']] : [])], done);
      if (done) say.innerHTML = `Probe: ${parts.map(q => VALUES[q]).join(' + ')} = <b>${sum}</b> ✓ Das ist wieder unsere Zahl. Die Umwandlung stimmt.` +
        (mitmach && score.all ? `<br><span class="score">Du hattest <b>${score.ok} von ${score.all}</b> Resten beim ersten Versuch richtig.</span>` : '');
    })));
    st.dur = 0.6 + ones.length * 0.75 + 3.2;
  }
  updateButtons();
}

// ---------- Tabelle rechts ----------
function renderTable(i) {
  const rows = steps.map((st, k) => ({ st, k })).filter(({ st, k }) => st.k === 'div' && k <= i);
  $('tbody').innerHTML = rows.map(({ st, k }) => `<tr id="row${k}" class="${k === i ? 'cur' : ''}">
      <td>${st.n}</td><td class="op">: 2 =</td><td>${k === i && waitQ(st) ? '?' : st.q}</td>
      <td class="r ${k < i ? 'set' : ''} ${k === i && waitQ(st) ? 'q' : ''}" style="--c:${st.r ? COLORS[st.pos] : '#b5ab9a'}">${k === i && waitQ(st) ? '?' : st.r}</td>
      <td class="pl">→ ${VALUES[st.pos]}er</td></tr>`).join('');
  $('arrow').classList.toggle('show', false); $('readline').innerHTML = '';
  $('tablehint').style.display = rows.length ? 'none' : '';
}
function markRest(k) { $('row' + k)?.querySelector('.r')?.classList.add('set'); }

// ---------- Ablauf ----------
function update(dt) {
  if (playing && !waiting) {
    stepT += dt;
    for (let k = events.length - 1; k >= 0; k--) if (stepT >= events[k].t) { const e = events[k]; events.splice(k, 1); e.fn(); }
    if (stepT >= steps[idx].dur && events.length === 0) {
      if (idx < steps.length - 1 && stopAfter !== idx) play(idx + 1); else { playing = false; stopAfter = -1; updateButtons(); }
    }
  }
}
function updateButtons() {
  $('play').textContent = playing ? '⏸ Pause' : (idx === steps.length - 1 && stepT >= (steps[idx].dur || 0) ? '🎲 Nächste Zahl' : '▶ Abspielen');
  $('prev').disabled = idx === 0; $('next').disabled = idx === steps.length - 1;
  $('dots').innerHTML = steps.map((_, k) => `<i class="${k === idx ? 'cur' : k < idx ? 'done' : ''}"></i>`).join('');
}
function start(n) {
  N = clampN(n); $('num').value = N; steps = buildSteps(N); playing = false; score = { ok: 0, all: 0 }; showScore(); play(0); updateButtons();
}
// Zufallszahl 9..255, nie dieselbe wie gerade
const randN = () => { let n; do { n = 9 + Math.floor(Math.random() * 247); } while (n === N); return n; };
const clampN = n => Math.max(1, Math.min(255, Math.round(+n || 1)));

$('play').onclick = () => {
  audio(); stopAfter = -1;
  if (playing) { playing = false; }
  else if (idx === steps.length - 1 && stepT >= steps[idx].dur) { start(randN()); playing = true; updateButtons(); }
  else { if (stepT >= steps[idx].dur) play(Math.min(idx + 1, steps.length - 1)); playing = true; }
  updateButtons();
};
// Einzelschritt: Schritt abspielen, danach anhalten
function stepTo(i) { audio(); play(i); playing = true; stopAfter = i; updateButtons(); }
$('next').onclick = () => stepTo(Math.min(idx + 1, steps.length - 1));
$('prev').onclick = () => stepTo(Math.max(idx - 1, 0));
$('num').onchange = () => start($('num').value);
$('rand').onclick = () => start(randN());
$('speed').oninput = () => { speed = +$('speed').value; $('speedv').textContent = speed.toFixed(1).replace('.', ',') + '×'; };
let snd = true;
$('sound').onclick = () => { snd = !snd; setSound(snd); if (snd) audio(); $('sound').textContent = snd ? '🔊 Ton an' : '🔈 Ton aus'; };


// ---------- Mitmach-Modus ----------
const waitQ = st => mitmach && !st.answered && st.k === 'div';
function tone(freqs, type = 'sine', len = 0.18, vol = 0.18) {
  if (!snd) return;
  const a = audio(), t0 = a.currentTime;
  freqs.forEach((f, k) => {
    const o = a.createOscillator(), g = a.createGain(), t = t0 + k * 0.09;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + 0.05);
  });
}
function showQ(pos) {
  const tex = canvasTex(128, 128, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#5b8cff'; g.font = `800 96px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 72);
  });
  qTok = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.62, 0.62, 3, 0.12), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
  qTok.castShadow = true; qTok.userData = { shake: 0, base: new THREE.Vector3(xOf(pos), 1.65, 0) };
  scene.add(qTok);
}
function updateQ(dt, t) {
  if (!qTok) return;
  const u = qTok.userData; u.shake = Math.max(0, u.shake - dt * 1.8);
  qTok.position.copy(u.base);
  qTok.position.y += Math.sin(t * 2.4) * 0.12;
  qTok.position.x += Math.sin(u.shake * 40) * 0.18 * u.shake;
  qTok.rotation.set(Math.sin(t * 1.3) * 0.25, t * 0.8, Math.sin(u.shake * 40) * 0.3 * u.shake);
}
function hideQuestion() {
  waiting = false; $('ask').classList.remove('show');
  if (qTok) { scene.remove(qTok); qTok = null; }
}
function ask(st, i) {
  waiting = true; st.tries = 0;
  setSign([[`${st.n} : 2 = `, '#2b2a28'], ['?', '#5b8cff'], ['   Rest ', '#8a7f6c'], ['?', '#5b8cff']]);
  $('say').innerHTML = `Du bist dran: Teile <b>${st.n}</b> durch 2. Bleibt ein Rest übrig? Tippe <b>0</b> oder <b>1</b>.`;
  $('ask').classList.add('show'); $('ask').querySelectorAll('button').forEach(b => b.classList.remove('wrong'));
  showQ(st.pos);
  st.dur = Infinity;
}
function answer(v) {
  const st = steps[idx];
  if (!waiting || !st || st.k !== 'div') return;
  audio(); st.tries++;
  if (v === st.r) {
    if (st.tries === 1) score.ok++;
    score.all++; showScore();
    tone([660, 880, 1320], 'triangle', 0.22, 0.14);
    st.answered = true; hideQuestion();
    play(idx);                         // jetzt mit Lösung abspielen
    $('say').innerHTML = `<span class="ok">Richtig!</span> ` + $('say').innerHTML;
    playing = true; updateButtons();
  } else {
    tone([180, 140], 'square', 0.22, 0.07);
    qTok && (qTok.userData.shake = 1);
    const btn = $('ask').querySelector(`[data-v="${v}"]`); btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
    $('say').innerHTML = st.r
      ? `<span class="no">Nicht ganz.</span> <b>${st.n}</b> ist <b>ungerade</b> (letzte Ziffer 1, 3, 5, 7 oder 9). Halbieren geht nicht ganz auf: ${st.q} + ${st.q} = ${st.n - 1}, es bleibt <b>1</b> übrig. Versuch es nochmal.`
      : `<span class="no">Nicht ganz.</span> <b>${st.n}</b> ist <b>gerade</b> (letzte Ziffer 0, 2, 4, 6 oder 8). Gerade Zahlen lassen sich ohne Rest halbieren: ${st.q} + ${st.q} = ${st.n}. Versuch es nochmal.`;
  }
}
function showScore() {
  $('score').textContent = mitmach ? (score.all ? `Beim ersten Versuch richtig: ${score.ok} von ${score.all}` : 'Bei jedem Rest bist du dran.') : 'Die Animation zeigt alles vor.';
}
$('ask').querySelectorAll('button').forEach(b => b.onclick = () => answer(+b.dataset.v));
document.addEventListener('keydown', e => { if (e.key === '0' || e.key === '1') { if (document.activeElement?.id !== 'num') answer(+e.key); } });
$('mode').onclick = () => {
  mitmach = !mitmach;
  $('mode').textContent = mitmach ? '👆 Mitmachen: an' : '👀 Nur zuschauen';
  $('mode').classList.toggle('on', mitmach);
  start(N);
};

const clock = new THREE.Clock();
function loop() {
  const raw = Math.min(clock.getDelta(), 1 / 20), dt = raw * speed, t = clock.elapsedTime;
  update(dt);
  updateTokens(playing ? dt : 0);
  updateQ(raw, t);
  s._dt = raw;
  s.update(playing ? dt : 0, t); s.updateCamera(t); s.render();
  requestAnimationFrame(loop);
}
window.__rest = { s, get idx() { return idx; }, get steps() { return steps; }, get waiting() { return waiting; }, play, start, answer };
start(randN());
loop();
