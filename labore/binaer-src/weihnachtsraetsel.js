// Erzeugt das Weihnachtsrätsel zum Binär-Labor (Arbeitsblatt und Lösungen) als PDF.
// Aufruf: node weihnachtsraetsel.js   (braucht Playwright mit Chromium)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'binaer-labor');
const qr = 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, 'qr.png')).toString('base64');

const code5 = (ch) => (ch.charCodeAt(0) - 64).toString(2).padStart(5, '0');
const bin8 = (n) => n.toString(2).padStart(8, '0');
const MSG = ['FROHE', 'WEIHNACHTEN'];
const ADVENT = [23, 12, 7, 24];
const TRESOR = [24, 25, 100, 200];
const LIGHTS = 0b10110010, LIGHTS2 = 99;

function sheet(sol) {
  const S = (x) => (sol ? `<span class="sol">${x}</span>` : '');
  const word = (w) => `<div class="word">${[...w].map((c) => `<div class="cell"><div class="code">${code5(c)}</div><div class="box">${S(c)}</div></div>`).join('')}</div>`;
  const VAL = [128, 64, 32, 16, 8, 4, 2, 1];
  const lamps = (n, show) => `<div class="lamps">${[...bin8(n)].map((b, k) => `<span class="lw"><span class="lamp ${show && b === '1' ? 'on' : ''}"></span><small>${VAL[k]}</small></span>`).join('')}</div>`;
  const abc = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c, k) => `<span><b>${c}</b> ${k + 1}</span>`).join('');
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>
  @page { size: A4; margin: 11mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: "Nunito", "Segoe UI", system-ui, sans-serif; color: #1f2733; font-size: 10.5pt; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 12px;
    background: linear-gradient(100deg, #0b1630, #1d3557 60%, #b3202e); color: #fff; }
  header h1 { margin: 0; font-size: 16pt; } header p { margin: 2px 0 0; font-size: 10pt; opacity: .9; }
  header img { width: 22mm; height: 22mm; background: #fff; border-radius: 6px; padding: 2px; }
  .meta { display: flex; gap: 18px; margin: 8px 0 4px; font-size: 10pt; } .meta span { flex: 1; border-bottom: 1px solid #999; padding-top: 10px; }
  h2 { font-size: 12pt; margin: 9px 0 3px; color: #b3202e; } h2 small { color: #555; font-weight: 600; font-size: 9.5pt; }
  p { margin: 3px 0; line-height: 1.4; }
  .word { display: flex; gap: 4px; flex-wrap: wrap; margin: 4px 14px 4px 0; display: inline-flex; }
  .cell { width: 15mm; text-align: center; } .code { font: 700 9.5pt monospace; letter-spacing: .5px; }
  .box { height: 8.5mm; border: 1.3px solid #555; border-radius: 4px; margin-top: 2px; display: grid; place-items: center; }
  .abc { display: grid; grid-template-columns: repeat(13, 1fr); gap: 2px; font: 9pt monospace; margin-top: 4px; }
  .abc span { border: 1px solid #ccc; border-radius: 3px; text-align: center; padding: 1px 0; } .abc b { font-family: sans-serif; }
  table { border-collapse: collapse; margin: 4px 0; } td, th { border: 1.2px solid #555; padding: 5px 8px; text-align: center; min-width: 26mm; height: 8mm; padding: 3px 8px; }
  th { background: #f1ede6; font-weight: 700; } td.l { text-align: left; font-weight: 700; background: #f1ede6; }
  .mono { font-family: monospace; font-size: 11pt; }
  .lamps { display: inline-flex; gap: 8px; vertical-align: middle; margin: 2px 8px; }
  .lw { display: inline-flex; flex-direction: column; align-items: center; gap: 1px; } .lw small { font: 700 8pt monospace; color: #555; }
  .lamp { width: 6mm; height: 8mm; border-radius: 50% 50% 45% 45%; border: 1.5px solid #555; background: #fff; display: inline-block; }
  .lamp.on { background: radial-gradient(circle at 40% 35%, #fff6b0, #ffc93c 55%, #e08a00); border-color: #b06a00; }
  .line { display: inline-block; min-width: 30mm; border-bottom: 1px solid #555; }
  .sol { color: #c0392b; font-weight: 800; font-family: "Segoe Print", "Comic Sans MS", cursive; }
  .grid5 { display: grid; grid-template-columns: repeat(8, 1fr); gap: 4px; margin-top: 4px; } .grid5 div { height: 12mm; border: 1.2px solid #555; border-radius: 4px; }
  .note { font-size: 9pt; color: #555; }
  </style></head><body>
  <header><div><h1>🎄 Weihnachtsrätsel · Binär-Labor${sol ? ' · Lösungen' : ''}</h1>
    <p>Zahlen aus Nullen und Einsen · Klasse 9 · Simulation: hellsy.github.io/binaer-labor (Station „Nordpol“)</p></div><img src="${qr}" alt="QR-Code"></header>
  <div class="meta"><b>Name:</b><span></span><b>Klasse:</b><span style="flex:.4"></span><b>Datum:</b><span style="flex:.5"></span></div>

  <h2>1 · Geheimbotschaft vom Nordpol <small>Binär → Dezimal</small></h2>
  <p>Die Wichtel funken in 5-Bit-Codes. Jede Zahl ist ein Buchstabe: A = 1, B = 2 … Z = 26. Rechne jeden Code in eine Dezimalzahl um und schreibe den Buchstaben ins Kästchen.</p>
  ${MSG.map(word).join('')}
  <div class="abc">${abc}</div>

  <h2>2 · Adventskalender <small>Binär → Dezimal</small></h2>
  <p>Auf den Türchen stehen die Nummern als Dualzahl. Welche Türchen sind es?</p>
  <table><tr><td class="l">Dualzahl</td>${ADVENT.map((n) => `<td class="mono">${n.toString(2).padStart(5, '0')}</td>`).join('')}</tr>
  <tr><td class="l">Türchen</td>${ADVENT.map((n) => `<td>${S(n)}</td>`).join('')}</tr></table>

  <h2>3 · Geschenke-Tresor <small>Dezimal → Binär (Restverfahren oder Zweierpotenzen)</small></h2>
  <p>Die Tresore öffnen sich nur mit der richtigen 8-Bit-Dualzahl. Rechne im Heft und trage das Ergebnis ein.</p>
  <table><tr><td class="l">Zahl</td>${TRESOR.map((n) => `<td>${n}</td>`).join('')}</tr>
  <tr><td class="l">Dualzahl</td>${TRESOR.map((n) => `<td class="mono">${S(bin8(n))}</td>`).join('')}</tr></table>
  <p class="note">Tipp: 24. Dezember = Heiligabend, 25. Dezember = 1. Feiertag. Probe: Stellenwerte der Einsen zusammenzählen.</p>

  <h2>4 · Die Lichterkette <small>Bits als Lampen</small></h2>
  <p>Die Lichterkette ist eine 8-Bit-Dualzahl: Lampe an = 1, Lampe aus = 0. Jede Lampe hat ihren Stellenwert (steht darunter).
  <b>Achtung:</b> Gesucht ist nicht die Anzahl der leuchtenden Lampen, sondern die Zahl. Zähle die Stellenwerte der leuchtenden Lampen zusammen.</p>
  <p>a) ${lamps(LIGHTS, true)} Dualzahl: <span class="line">${S(bin8(LIGHTS))}</span> Zahl: <span class="line">${S('128 + 32 + 16 + 2 = ' + LIGHTS)}</span></p>
  <p>b) Male die Lampen für die Zahl ${LIGHTS2} an. ${lamps(LIGHTS2, sol)} ${sol ? S(bin8(LIGHTS2) + ' = 64 + 32 + 2 + 1') : ''}</p>
  <p>c) Wie viele verschiedene Muster kann eine Kette mit 8 Lampen zeigen? <span class="line">${S('256 (0 bis 255), denn 2⁸ = 256')}</span></p>

  <h2>5 · Binärer Wunschzettel <small>Partnerarbeit</small></h2>
  <p>Schreibe deinen Vornamen (oder einen Wunsch) als 5-Bit-Codes auf. Tausche mit deinem Nachbarn und entschlüsselt gegenseitig. ${sol ? S('Individuell, z. B. TIM = 10100 01001 01101.') : ''}</p>
  <div class="grid5">${'<div></div>'.repeat(8)}</div>
  ${sol ? `<p class="note" style="margin-top:8px">Lösung 1: F 6 · R 18 · O 15 · H 8 · E 5 · W 23 · I 9 · N 14 · A 1 · C 3 · T 20 → <b>FROHE WEIHNACHTEN</b></p>` : '<p class="note" style="margin-top:8px">Zum Überprüfen: In der Simulation (Station „Nordpol“) die Codes mit den Klötzen einstellen. Der Chip zeigt die Zahl.</p>'}
  </body></html>`;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [sol, name] of [[false, 'weihnachtsraetsel_binaer.pdf'], [true, 'weihnachtsraetsel_loesungen.pdf']]) {
    await p.setContent(sheet(sol), { waitUntil: 'load' });
    await p.pdf({ path: path.join(OUT, name), format: 'A4', printBackground: true, preferCSSPageSize: true });
    console.log('geschrieben:', name);
  }
  await b.close();
})();
