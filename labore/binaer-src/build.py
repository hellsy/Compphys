"""Baut das Binär-Labor aus den Quellen in diesem Ordner.

Aufruf:  cd labore/binaer-src && npm i && python3 build.py
Ergebnis: labore/binaer_labor.html (Arbeitsfassung, nur Seiteninhalt wie die anderen Labore)
          labore/binaer-labor/index.html (eigenständige Seite für GitHub Pages)
CSS, Lehrer-Code-Block und „Bild groß“ kommen aus der Vorlage induktion_labor.html (labore/SCHEMA.md).
"""
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).parent
LAB = HERE.parent
subprocess.run(["npx", "esbuild", "lab.js", "--bundle", "--minify", "--format=iife", "--outfile=bundle.js", "--log-level=warning"],
               cwd=HERE, check=True)
bundle = (HERE / "bundle.js").read_text(encoding="utf8").replace("</script", "<\\/script")

tpl = (LAB / "induktion_labor.html").read_text(encoding="utf8")
head = tpl[: tpl.index("</style>")]
head = head.replace("<title>Induktions-Labor</title>", "<title>Binär-Labor</title>")
head = head.replace("family=Familjen+Grotesk:wght@500;700&", "family=Familjen+Grotesk:wght@500;700&family=Fraunces:opsz,wght@9..144,600;9..144,700&")
head = head.replace("/* Layout wie Elektromotor- und Lorentzkraft-Labor: Simulationsfläche links, Steuerpult + Messgerät rechts; auf dem Handy untereinander. */",
                    "/* Binär-Labor. Layout wie Induktions-, Elektromotor- und Lorentzkraft-Labor (labore/SCHEMA.md): 3D-Simulation links, Steuerpult rechts. */")
# Die 3D-Fläche sitzt in .simwrap (fester Rahmen), die Leinwand füllt ihn aus
head = head.replace("#sim { display: block; width: 100%; height: clamp(340px, 64vh, 640px); touch-action: pan-y; }",
                    ".simwrap { position: relative; height: clamp(340px, 64vh, 640px); }\n"
                    "#sim { position: absolute; inset: 0; display: block; width: 100%; height: 100%; touch-action: manipulation; }")
head = head.replace("@media (max-width: 600px) { #sim { height: 420px; } }", "@media (max-width: 600px) { .simwrap { height: 400px; } }")
head = head.replace("  #sim { height: clamp(380px, 52vh, 560px); }", "  .simwrap { height: clamp(360px, 50vh, 560px); }")
head = head.replace("body.big #sim { flex: 1; height: auto !important; min-height: 0; }", "body.big .simwrap { flex: 1; height: auto !important; min-height: 0; }")
for gone in ("#sim {", "#sim{"):
    assert gone not in head.split("<style>")[1].replace("#sim { position", ""), "CSS-Ersetzung fehlgeschlagen"

extra_css = """
.xmas-btn { min-height: 34px; padding: 6px 12px; font-size: 13px; text-transform: none; letter-spacing: 0; }
.xmas-btn.on { background: #b3202e; border-color: #b3202e; color: #fff; }
.xmas-banner { margin: 10px 0 0; padding: 10px 14px; border-radius: 12px; font-size: 14.5px; color: #fff;
  background: linear-gradient(100deg, #0b1630, #1d3557 60%, #b3202e); }
.tabs:has(.tab.xmas-only:not([hidden])) { grid-template-columns: repeat(5, minmax(0, 1fr)); }
@media (max-width: 920px) { .tabs:has(.tab.xmas-only:not([hidden])) { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.np-codes { display: grid; grid-template-columns: repeat(auto-fill, minmax(78px, 1fr)); gap: 8px; }
.np-item { display: flex; flex-direction: column; gap: 4px; align-items: stretch; }
.np-code { font: 700 15px var(--font-mono); letter-spacing: .06em; padding: 8px 4px; min-height: 40px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--stage); color: var(--ink); cursor: pointer; }
.np-code.sel { border-color: #5b8cff; background: color-mix(in srgb, #5b8cff 16%, var(--surface)); box-shadow: 0 0 0 2px #5b8cff inset; }
.np-code.hit { border-color: var(--good); }
.np-in { font: 800 22px var(--font-display); text-align: center; text-transform: uppercase; min-height: 44px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--surface); color: var(--ink); width: 100%; }
.np-in.ok { border-color: var(--good); background: color-mix(in srgb, var(--good) 14%, var(--surface)); }
.np-in.no { border-color: var(--bad); background: color-mix(in srgb, var(--bad) 12%, var(--surface)); }
.np-abc { display: grid; grid-template-columns: repeat(auto-fill, minmax(46px, 1fr)); gap: 4px; font: 600 13px var(--font-mono); }
.np-abc span { padding: 3px 5px; border-radius: 6px; background: var(--stage); text-align: center; }
.np-abc b { font-family: var(--font-display); }
.np-steps { margin: 6px 0 0; padding-left: 22px; line-height: 1.6; }
.pult-btn { display: none; right: 150px !important; }
body.big .pult-btn { display: block; }
body.big.nopult .layout { grid-template-columns: minmax(0, 1fr) !important; grid-template-rows: minmax(0, 1fr) !important; }
body.big.nopult .panel { display: none !important; }
body.big .stage-bar { padding-right: 300px; }
@media (min-width: 921px) { body.big .layout { grid-template-columns: minmax(0, 1fr) 300px; } }
.nogl { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; gap: 4px; font-size: 1.05rem; line-height: 1.6; color: var(--ink, #1f2733); }
.nogl a { color: #2a56c6; font-weight: 600; }
/* ---- Binär-Labor ---- */
.snd-btn { position: absolute; left: 10px; top: 10px; z-index: 3; width: 40px; height: 40px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--surface); font-size: 18px; cursor: pointer; }
#ask { position: absolute; left: 50%; bottom: 18px; transform: translate(-50%, 30px); display: flex; align-items: center; gap: 12px; z-index: 4;
  background: var(--surface); border: 1px solid var(--line); border-radius: 22px; padding: 10px 14px 10px 20px; box-shadow: 0 10px 30px rgba(20,30,50,.18);
  opacity: 0; pointer-events: none; transition: opacity .25s, transform .25s; }
#ask.show { opacity: 1; pointer-events: auto; transform: translate(-50%, 0); }
#ask span { font: 700 18px/1.2 var(--font-display); color: #5b8cff; max-width: 11em; }
#ask button { min-width: 78px; height: 78px; font: 800 40px/1 var(--font-display); border-radius: 18px; border: 3px solid var(--line);
  background: var(--stage); color: var(--ink); cursor: pointer; padding: 0 10px; }
#ask button.long { font-size: 24px; min-width: 110px; }
#ask button[data-v="1"] { background: color-mix(in srgb, #5b8cff 12%, var(--surface)); }
#ask button.wrong { animation: shake .45s; border-color: var(--bad); }
@keyframes shake { 20%, 60% { transform: translateX(-9px); } 40%, 80% { transform: translateX(9px); } }
.p-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.btn.small { padding: 6px 9px; font-size: 12px; text-transform: none; letter-spacing: 0; }
.p-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.p-row label { font-weight: 600; }
.p-row input[type="number"], #q-in { font: 600 20px var(--font-mono); width: 7em; min-height: 44px; padding: 4px 10px; border-radius: 8px;
  border: 1px solid var(--line); background: var(--stage); color: var(--ink); }
#q-in { flex: 1; min-width: 6em; }
.btn.grow { flex: 1; }
.p-row .btn { min-height: 44px; }
.btn.toggle.on { background: color-mix(in srgb, #5b8cff 14%, var(--surface)); border-color: #5b8cff; color: var(--ink); }
.p-stepno { font-size: 12px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); }
.p-say { margin: 0; font-size: 15.5px; min-height: 6.2em; }
.p-dots { display: flex; gap: 5px; flex-wrap: wrap; }
.p-dots i { width: 9px; height: 9px; border-radius: 50%; background: var(--line); }
.p-dots i.done { background: color-mix(in srgb, var(--good) 55%, var(--surface)); } .p-dots i.cur { background: var(--ink); }
.p-tbl { position: relative; display: inline-block; align-self: flex-start; }
.p-tbl table { border-collapse: collapse; font: 600 17px var(--font-mono); font-variant-numeric: tabular-nums; }
.p-tbl td { padding: 3px 6px; text-align: right; }
.p-tbl tr.th td { font: 600 11px var(--font-body); text-transform: uppercase; letter-spacing: .05em; color: var(--muted); text-align: center; }
.p-tbl td.op, .p-tbl td.pl { color: var(--muted); font: 500 13px var(--font-body); }
.p-tbl td.pl { text-align: left; }
.p-tbl td.r { text-align: center; color: var(--line); transition: color .3s, transform .3s; }
.p-tbl td.r.set { color: var(--c); transform: scale(1.2); }
.p-tbl td.r.q { color: #5b8cff; }
.p-tbl tr.cur { background: color-mix(in srgb, #fecb3e 18%, var(--surface)); }
.p-tbl td.arr { position: relative; width: 70px; padding: 0 0 0 6px; }
.p-tbl td.arr i { position: absolute; left: 8px; top: 6px; bottom: 6px; width: 5px; border-radius: 3px; background: #5b8cff; animation: arrIn .5s both; }
.p-tbl td.arr.up i::before, .p-tbl td.arr.down i::after { content: ""; position: absolute; left: -7px; border: 9px solid transparent; }
.p-tbl td.arr.up i::before { top: -10px; border-bottom: 12px solid #5b8cff; border-top: 0; }
.p-tbl td.arr.down i::after { bottom: -10px; border-top: 12px solid #5b8cff; border-bottom: 0; }
.p-tbl td.arr span { position: absolute; left: 20px; top: 50%; transform: translateY(-50%); font: 700 13px var(--font-body); color: #5b8cff; white-space: nowrap; }
@keyframes arrIn { from { opacity: 0; transform: scaleY(.3); } }
.p-tbl td.r.rd { animation: rdPulse .7s both; border-radius: 6px; }
@keyframes rdPulse { 0% { background: transparent; } 40% { background: color-mix(in srgb, #5b8cff 30%, transparent); transform: scale(1.45); } 100% { background: color-mix(in srgb, #5b8cff 10%, transparent); transform: scale(1.2); } }
.p-readline { color: var(--ink); font-size: 14px; }
.p-readline:empty { display: none; }
.bxrow { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin-top: 6px; }
.bxrow .bx { width: 30px; height: 36px; display: grid; place-items: center; border-radius: 7px; font: 800 20px var(--font-mono); color: #fff; background: var(--c); animation: bxIn .4s both; }
.bxrow .eq { font: 700 17px var(--font-mono); margin-left: 6px; color: #5b8cff; }
@keyframes bxIn { from { opacity: 0; transform: translateY(-14px) scale(.6); } }
.ok { color: var(--good); font-weight: 700; } .no { color: var(--bad); font-weight: 700; } .score { color: #5b8cff; }
.mtable input.wide { width: 13em; }
details.pro summary { cursor: pointer; font-size: 13.5px; color: var(--muted); }
details.pro .formula { margin-top: 6px; }
"""

body = (HERE / "body.html").read_text(encoding="utf8")
# Speicher, Lehrer-Code und „Bild groß“ wie in der Vorlage (Lehrer-Code: nur der Prüfwert steht im Skript)
store_js = tpl[tpl.index("const store = {"): tpl.index("/* ================= Diagramm")]
store_js = store_js.replace('"ind-"', '"bin-"')
big_js = tpl[tpl.index("/* ---------- Bild groß ---------- */"): tpl.rindex("</script>")]
page = (head + extra_css + (HERE / "skin.css").read_text(encoding="utf8") + "</style>\n\n" + body +
        "\n<script>\n" + bundle + "\n</script>\n<script>\n(() => {\n\"use strict\";\n"
        "const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];\n"
        "/* ================= Arbeitsaufträge ================= */\n"
        "const fields = $$(\".tasks textarea, .tasks input[type=text], .tasks select\");\n" + store_js + "})();\n\n" + big_js + "</script>\n")
(LAB / "binaer_labor.html").write_text(page, encoding="utf8")

# Eigenständige Seite: vollständiges HTML-Gerüst wie induktion-labor/index.html
std = page.replace("<title>Binär-Labor</title>\n<meta name=\"claude:viewport-fit-sides\" content=\"cover\">\n", "")
std = ('<!doctype html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n'
       '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
       '<meta name="description" content="Interaktives 3D-Labor zum Dualsystem mit Arbeitsaufträgen: Bits und Stellenwerte, Restverfahren, Zweierpotenzen, Übung.">\n'
       '<title>Binär-Labor</title>\n' + std.replace("</style>\n\n<div class=\"wrap\">", "</style>\n</head>\n<body>\n<div class=\"wrap\">", 1) +
       "</body>\n</html>\n")
out = LAB / "binaer-labor"
out.mkdir(exist_ok=True)
(out / "index.html").write_text(std, encoding="utf8")
print("geschrieben:", LAB / "binaer_labor.html", out / "index.html", f"({len(page) // 1024} KB)")
