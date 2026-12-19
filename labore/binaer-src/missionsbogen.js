// Erzeugt den Missionsbogen (Papier-Station der „Mission Nordpol-Orbit“), die Lösungen und die Urkunde als PDF.
// Aufruf: node missionsbogen.js   (braucht Playwright mit Chromium)
// Alle neun Aufgaben ergeben je eine Zahl von 1 bis 26 (A = 1 … Z = 26). Die Buchstaben ergeben zusammen den Startcode,
// den die Crew im iPad bei „Countdown“ eingibt.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'binaer-labor');
const qr = 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, 'qr.png')).toString('base64');

const LAMPS = [1, 0, 1, 0, 0];
const TASKS = [
  { t: 'Antenne', feld: 7, z: 1, q: 'Die Antenne meldet nur, ob eine Zahl gerade oder ungerade ist. Mit welcher Ziffer endet jede <b>ungerade</b> Dualzahl?',
    s: 'Alle Stellenwerte außer der 1 sind gerade. Eine ungerade Zahl braucht also die 1er-Stelle: Sie endet auf <b>1</b>.' },
  { t: 'Schaltpult', feld: 4, z: 8, q: 'Welchen Stellenwert hat die <b>4. Stelle von rechts</b> einer Dualzahl?',
    s: 'Von rechts: 1, 2, 4, <b>8</b>.' },
  { t: 'Treibstoff', feld: 1, z: 12, q: 'Die Treibstoffanzeige zeigt die Dualzahl <span class="mono">1100</span>. Wie viel ist das als Dezimalzahl?',
    s: '1100 = 8 + 4 = <b>12</b>.' },
  { t: 'Positionslichter', feld: 5, z: 20, lamps: true, q: 'Leuchtende Lampe = 1, dunkle Lampe = 0. Welche Zahl zeigen die Positionslichter? Achtung: Gesucht ist nicht die Anzahl der Lampen.',
    s: '10100 = 16 + 4 = <b>20</b>.' },
  { t: 'Funkspruch', feld: 3, z: 3, rest: true, q: 'Die Bodenstation funkt die Zahl <b>37</b>. Rechnet sie mit dem Restverfahren in eine Dualzahl um. Wie viele <b>Einsen</b> hat die Dualzahl?',
    s: '37 : 2 = 18 R 1, 18 : 2 = 9 R 0, 9 : 2 = 4 R 1, 4 : 2 = 2 R 0, 2 : 2 = 1 R 0, 1 : 2 = 0 R 1. Von unten nach oben: 100101. Sie hat <b>3</b> Einsen.' },
  { t: 'Kurs', feld: 9, z: 18, q: 'Der Kurs zum Nordpol lautet <span class="mono">10010</span>. Rechnet ihn in eine Dezimalzahl um.',
    s: '10010 = 16 + 2 = <b>18</b>.' },
  { t: 'Schubregler', feld: 6, z: 10, q: 'Schiebt man eine Dualzahl um eine Stelle nach rechts (die letzte Ziffer fällt weg), halbiert sich die Zahl. Was wird aus <span class="mono">10100</span>? Gebt das Ergebnis als Dezimalzahl an.',
    s: '10100 wird zu 1010 = 8 + 2 = <b>10</b> (die Hälfte von 20).' },
  { t: 'Speicher', feld: 2, z: 9, q: 'Der Bordcomputer soll die Zahl <b>300</b> speichern. Wie viele Bit braucht er <b>mindestens</b>? Tipp: Was ist die größte Zahl mit 8 Bit?',
    s: 'Mit 8 Bit geht es nur bis 255. Mit 9 Bit bis 511. Also <b>9</b> Bit.' },
  { t: 'Laderaum', feld: 8, z: 8, q: 'Im Laderaum stehen <span class="mono">101</span> Geschenke (dual). Dazu kommen <span class="mono">11</span> Geschenke (dual). Wie viele sind es zusammen? Gebt das Ergebnis als Dezimalzahl an.',
    s: '101 = 5 und 11 = 3. Zusammen <b>8</b> (dual 1000).' },
];
const WORD = 'LICHTJAHR';
// Selbstkontrolle beim Erzeugen: Felder und Zahlen müssen genau den Startcode ergeben
TASKS.forEach((k) => { if (WORD[k.feld - 1] !== String.fromCharCode(64 + k.z)) throw new Error('Feld ' + k.feld + ' passt nicht'); });
if (new Set(TASKS.map((k) => k.feld)).size !== WORD.length) throw new Error('Felder doppelt');

const LEVELS = ['Level 1', 'Level 2', 'Level 3', 'Level 4'], LCODES = ['KOMET', 'PIXEL', 'ORBIT', 'LASER'];

const CSS = `
  @page { size: A4; margin: 10mm 13mm; }
  * { box-sizing: border-box; }
  body { font-family: "DejaVu Sans", "Segoe UI", system-ui, sans-serif; color: #1c2430; font-size: 10pt; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 9px 14px; border-radius: 12px;
    background: linear-gradient(100deg, #081a2e, #123b4a 55%, #164a33); color: #fff; }
  header h1 { margin: 0; font-size: 16pt; } header p { margin: 2px 0 0; font-size: 9.5pt; opacity: .9; }
  header img { width: 21mm; height: 21mm; background: #fff; border-radius: 6px; padding: 2px; }
  .meta { display: flex; gap: 14px; margin: 7px 0 3px; font-size: 9.5pt; } .meta span { flex: 1; border-bottom: 1px solid #999; padding-top: 9px; }
  .story { border: 1.4px solid #c9a23f; background: #fbf6e6; border-radius: 8px; padding: 6px 10px; margin: 6px 0; line-height: 1.4; }
  .codes { display: flex; gap: 6px; align-items: center; margin: 6px 0; font-size: 9.5pt; flex-wrap: wrap; }
  .codes b { margin-right: 2px; } .cbox { display: inline-flex; align-items: center; gap: 4px; }
  .cbox i { display: inline-grid; place-items: center; width: 21mm; height: 7mm; border: 1.3px solid #555; border-radius: 4px; font: 700 10pt monospace; font-style: normal; letter-spacing: 1px; color: #1d7f4e; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 6px; }
  .task { border: 1.2px solid #b9c0ca; border-radius: 8px; padding: 6px 9px 7px; break-inside: avoid; }
  .task.wide { grid-column: span 2; }
  .task h3 { margin: 0 0 3px; font-size: 10.5pt; color: #164a33; display: flex; justify-content: space-between; }
  .task h3 small { color: #8a6d1f; font-size: 8.5pt; }
  .task p { margin: 2px 0; line-height: 1.38; }
  .ans { display: flex; gap: 10px; align-items: center; margin-top: 5px; font-size: 9.5pt; }
  .ans i { display: inline-grid; place-items: center; width: 13mm; height: 7.5mm; border: 1.3px solid #555; border-radius: 4px; font-style: normal; font-weight: 700; color: #1d7f4e; }
  .sol { color: #1d7f4e; font-size: 9pt; border-left: 3px solid #1d7f4e; padding-left: 6px; margin-top: 4px; }
  .mono { font-family: monospace; font-size: 10.5pt; font-weight: 700; }
  .lamps { display: inline-flex; gap: 10px; margin: 3px 0 0 4px; }
  .lw { display: inline-flex; flex-direction: column; align-items: center; gap: 1px; font-size: 7.5pt; color: #555; }
  .lamp { width: 6mm; height: 7.5mm; border-radius: 50% 50% 45% 45%; border: 1.3px solid #555; background: #fff; }
  .lamp.on { background: radial-gradient(circle at 40% 35%, #fff6c8, #f2c14e 60%, #c98a12); box-shadow: 0 0 6px #f2c14e; }
  table.rest { border-collapse: collapse; margin: 3px 0; font-size: 9pt; } table.rest td, table.rest th { border: 1px solid #777; width: 15mm; height: 5.6mm; text-align: center; padding: 0 3px; }
  table.rest th { background: #eef1f4; }
  .final { margin-top: 8px; border: 2px solid #164a33; border-radius: 10px; padding: 7px 10px; break-inside: avoid; }
  .final h2 { margin: 0 0 4px; font-size: 12pt; color: #164a33; }
  .fields { display: flex; gap: 5px; margin: 4px 0; }
  .fld { width: 13mm; text-align: center; font-size: 7.5pt; color: #555; }
  .fld i { display: grid; place-items: center; height: 10mm; border: 1.6px solid #164a33; border-radius: 5px; margin-top: 1px; font: 700 14pt monospace; font-style: normal; color: #1d7f4e; }
  .abc { display: grid; grid-template-columns: repeat(13, 1fr); gap: 2px; font: 8.5pt monospace; margin-top: 4px; }
  .abc span { border: 1px solid #ccc; border-radius: 3px; text-align: center; padding: 1px 0; } .abc b { font-family: sans-serif; }
  .note { font-size: 8.8pt; color: #555; margin: 3px 0 0; }
`;

function sheet(sol) {
  const S = (x) => (sol ? x : '');
  const VAL = [16, 8, 4, 2, 1];
  const lamps = `<div class="lamps">${LAMPS.map((b, k) => `<span class="lw"><span class="lamp ${b ? 'on' : ''}"></span>${VAL[k]}</span>`).join('')}</div>`;
  const rest = `<table class="rest"><tr><th>Zahl</th><th>: 2 =</th><th>Rest</th></tr>${'<tr><td></td><td></td><td></td></tr>'.repeat(6)}</table>`;
  const task = (k, n) => `<div class="task${k.rest ? ' wide' : ''}"><h3><span>${n + 1}. ${k.t}</span><small>→ Feld ${k.feld}</small></h3>
    <p>${k.q}</p>${k.lamps ? lamps : ''}${k.rest && !sol ? rest : ''}
    <div class="ans">Zahl: <i>${S(k.z)}</i> Buchstabe: <i>${S(String.fromCharCode(64 + k.z))}</i></div>
    ${sol ? `<p class="sol">${k.s}</p>` : ''}</div>`;
  const abc = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c, k) => `<span><b>${c}</b> ${k + 1}</span>`).join('');
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>${CSS}</style></head><body>
  <header><div><h1>🚀 Mission Nordpol-Orbit · Missionsbogen${sol ? ' · Lösungen' : ''}</h1>
    <p>Binär-Labor · Astronautentraining · Papier-Station</p></div><img src="${qr}" alt="QR-Code"></header>
  ${sol ? '' : '<div class="meta"><span>Crew (Namen):</span><span>Klasse / Datum:</span></div>'}
  <div class="story">📡 <b>Funkspruch der Missionskontrolle:</b> Der Weihnachtsschlitten mit Raketenantrieb startet nur mit dem geheimen <b>Startcode</b>.
    Jede der neun Aufgaben ergibt eine Zahl von 1 bis 26. Wandelt sie mit der Tabelle unten in einen Buchstaben um (A = 1, B = 2 …) und tragt ihn in das angegebene Feld ein.
    Nur wer <b>alle</b> Aufgaben löst, kennt den ganzen Code. Gebt ihn dann im iPad bei <b>Countdown</b> ein.</div>
  <div class="codes"><b>Level-Codes (iPad):</b>${LEVELS.map((l, k) => `<span class="cbox">${l} <i>${S(LCODES[k])}</i></span>`).join('')}</div>
  <div class="grid">${TASKS.map(task).join('')}</div>
  <div class="final"><h2>Startcode</h2>
    <div class="fields">${[...WORD].map((c, k) => `<div class="fld">Feld ${k + 1}<i>${S(c)}</i></div>`).join('')}</div>
    <div class="abc">${abc}</div>
    <p class="note">${sol ? 'Startcode: <b>LICHTJAHR</b>. Ein Lichtjahr ist die Strecke, die das Licht in einem Jahr zurücklegt, etwa 9,5 Billionen Kilometer.' : 'Kontrolle: Jedes Ergebnis liegt zwischen 1 und 26. Passt ein Buchstabe nicht ins Wort, rechnet die Aufgabe noch einmal nach.'}</p></div>
  </body></html>`;
}

function urkunde(winner) {
  const bits = '01001101 01101001 01110011 01110011 01101001 01101111 01101110';
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "DejaVu Sans", system-ui, sans-serif; color: #1c2430; }
  .page { width: 297mm; height: 210mm; padding: 12mm; background: radial-gradient(160mm 90mm at 50% 0%, #fdf6dc, #fffdf6 70%); }
  .frame { position: relative; height: 100%; border: 3mm double #c9a23f; border-radius: 6mm; padding: 14mm 22mm; text-align: center; overflow: hidden; }
  .bits { position: absolute; left: 0; right: 0; white-space: nowrap; overflow: hidden; font: 8pt monospace; letter-spacing: 2px; color: #c9a23f; opacity: .7; }
  .bits.t { top: 4mm; } .bits.b { bottom: 4mm; }
  .kicker { font-size: 12pt; letter-spacing: .35em; text-transform: uppercase; color: #8a6d1f; margin-top: 4mm; }
  h1 { font-size: 46pt; margin: 3mm 0 0; color: #164a33; letter-spacing: .04em; }
  h2 { font-size: 18pt; margin: 2mm 0 0; color: #b3202e; font-weight: 700; }
  .rocket { font-size: 40pt; margin-top: 2mm; }
  .txt { font-size: 14pt; line-height: 1.6; margin: 5mm auto 0; max-width: 200mm; }
  .name { margin: 9mm auto 0; width: 150mm; border-bottom: 1.5px solid #1c2430; height: 12mm; }
  .small { font-size: 9.5pt; color: #555; }
  .row { display: flex; justify-content: space-between; gap: 18mm; margin-top: 12mm; }
  .row div { flex: 1; border-top: 1.2px solid #1c2430; padding-top: 2mm; font-size: 10pt; color: #444; }
  </style></head><body><div class="page"><div class="frame">
  <div class="bits t">${bits} ${bits}</div><div class="bits b">${bits} ${bits}</div>
  <div class="kicker">Mission Nordpol-Orbit</div>
  <h1>Urkunde</h1>
  <h2>${winner ? 'Schnellste Crew · Weihnachts-Astronaut:innen' : 'Weihnachts-Astronaut:in'}</h2>
  <div class="rocket">🚀🛷</div>
  <div class="name"></div><div class="small">Name</div>
  <p class="txt">${winner
    ? 'hat als <b>erste Crew</b> das Astronautentraining im Binär-Labor abgeschlossen, den Startcode geknackt und den Weihnachtsschlitten sicher zum Nordpol geschickt.'
    : 'hat das Astronautentraining im Binär-Labor erfolgreich abgeschlossen und kann Zahlen aus Nullen und Einsen sicher umrechnen.'}</p>
  <div class="row"><div>${winner ? 'Startzeit' : 'Datum'}</div><div>${winner ? 'Datum' : 'Klasse'}</div><div>Missionskontrolle (Unterschrift)</div></div>
  </div></div></body></html>`;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [html, name] of [[sheet(false), 'missionsbogen_binaer.pdf'], [sheet(true), 'missionsbogen_loesungen.pdf']]) {
    await p.setContent(html, { waitUntil: 'load' });
    await p.pdf({ path: path.join(OUT, name), format: 'A4', printBackground: true, preferCSSPageSize: true });
    console.log('geschrieben:', name);
  }
  await p.setContent(urkunde(true) + '<div style="break-before: page"></div>', { waitUntil: 'load' });
  const both = urkunde(true).replace('</body></html>', '') + '<div style="break-before: page"></div>' + urkunde(false).replace(/^[\s\S]*?<body>/, '');
  await p.setContent(both, { waitUntil: 'load' });
  await p.pdf({ path: path.join(OUT, 'urkunde_binaer.pdf'), printBackground: true, preferCSSPageSize: true });
  console.log('geschrieben: urkunde_binaer.pdf');
  await b.close();
})();
