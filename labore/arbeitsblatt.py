"""Druckbare Arbeitsblätter und Lösungsblätter zu den Laboren (PDF, A4).

Die Aufgaben werden direkt aus der HTML-Datei des Labors gelesen, damit Blatt und Seite immer übereinstimmen.
Aufruf:  python3 arbeitsblatt.py            (alle Labore)
         python3 arbeitsblatt.py induktion  (nur eins)
Braucht: beautifulsoup4, qrcode und Node mit Playwright (Chromium) für den PDF-Druck.
"""
import base64
import io
import json
import sys
from pathlib import Path

import qrcode
from bs4 import BeautifulSoup, NavigableString
import subprocess
import tempfile

ROOT = Path(__file__).parent
# Labor: (Quelldatei, Titel, öffentliche Adresse für den QR-Code, Zielordner, Dateiname, Merksatz fürs Lösungsblatt)
LABS = {
    "induktion": ("induktion_labor.html", "Induktions-Labor", "https://hellsy.github.io/induktion-labor/",
                  "induktion-labor", "induktion",
                  "Ändert sich das Magnetfeld in einer Spule, entsteht zwischen ihren Enden eine Spannung (Induktion). "
                  "Die Spannung ist umso größer, je schneller sich das Feld ändert, je mehr Windungen die Spule hat und je stärker das Feld ist."),
    "elektromotor": ("elektromotor_labor.html", "Elektromotor-Labor", "https://hellsy.github.io/elektromotor-labor/",
                     "docs/elektromotor-labor", "elektromotor",
                     "Auf die beiden Seiten einer stromdurchflossenen Leiterschleife im Magnetfeld wirken entgegengesetzte Kräfte, "
                     "die die Schleife drehen. Im Totpunkt polt der Kommutator den Strom um, deshalb dreht sich der Motor weiter. "
                     "Mehr Strom, ein stärkeres Feld und mehr Windungen machen den Motor kräftiger."),
    "lorentzkraft": ("lorentzkraft_labor.html", "Lorentzkraft-Labor", "https://hellsy.github.io/lorentzkraft-labor/",
                     "lorentzkraft-labor", "lorentzkraft",
                     "Auf bewegte Ladungen und stromdurchflossene Leiter im Magnetfeld wirkt die Lorentzkraft. Ihre Richtung liefert "
                     "die Drei-Finger-Regel: rechte Hand für positive Ladungen und die technische Stromrichtung, linke Hand für Elektronen. "
                     "Die Kraft steht senkrecht zur Bewegung und zum Feld. Ohne Bewegung oder entlang der Feldlinien gibt es keine Kraft."),
    "binaer": ("binaer_labor.html", "Binär-Labor", "https://hellsy.github.io/binaer-labor/",
               "binaer-labor", "binaer",
               "Im Dualsystem gibt es nur die Ziffern 0 und 1, jede Stelle ist doppelt so viel wert wie ihre rechte Nachbarin (1, 2, 4, 8 …). "
               "Dual → dezimal: die Stellenwerte der Einsen addieren. Dezimal → dual: immer durch 2 teilen und die Reste von unten nach oben lesen "
               "oder von links die größten passenden Zweierpotenzen abziehen."),
}
# Labore mit Leveln: Nach jedem Level zeigt das Labor einen Level-Code, der aufs Arbeitsblatt kommt
LEVEL_CODES = {"binaer": ["KOMET", "PIXEL", "ORBIT", "LASER"]}


def qr_data_uri(url):
    img = qrcode.make(url, box_size=8, border=1)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def inline(node):
    """Text eines Absatzes; Auswahlfelder werden zu Lücken mit den Möglichkeiten in Klammern."""
    out = []
    for ch in node.children:
        if isinstance(ch, NavigableString):
            out.append(str(ch))
        elif ch.name == "select":
            opts = [o.get_text() for o in ch.find_all("option") if o.get_text() != "…"]
            out.append('<span class="gap"></span> <span class="opts">(' + " / ".join(opts) + ")</span>")
        elif ch.name == "span" and "tag" in ch.get("class", []):
            continue
        elif ch.name in ("b", "sub", "sup", "kbd"):
            out.append(f"<{ch.name}>{inline(ch)}</{ch.name}>")
        else:
            out.append(inline(ch))
    return "".join(out)


def table(t):
    rows = []
    for tr in t.find_all("tr"):
        cells = []
        for c in tr.find_all(["th", "td"]):
            if c.find(["input", "select"]):
                cells.append('<td class="blank"></td>')
            else:
                cells.append(f"<{c.name}>{c.decode_contents()}</{c.name}>")
        rows.append("<tr>" + "".join(cells) + "</tr>")
    return '<table class="mt">' + "".join(rows) + "</table>"


def task(li, solutions):
    tag = li.find("span", class_="tag")
    parts = []
    first = li.find("p")
    parts.append(f'<p><span class="tag{" plus" if "plus" in tag.get("class", []) else ""}">{tag.get_text()}</span> {inline(first)}</p>')
    for el in first.find_next_siblings():
        cls = el.get("class", [])
        if el.name in ("textarea", "input") and solutions:
            continue
        if el.name == "textarea":
            n = int(el.get("rows", 1)) + 1
            parts.append('<div class="lines">' + '<div class="ln"></div>' * n + "</div>")
        elif el.name == "input":
            parts.append('<div class="lines"><div class="ln"></div></div>')
        elif "mtable-wrap" in cls:
            parts.append(table(el.find("table")))
        elif "gap-text" in cls:
            parts.append(f'<p class="gaptext">{inline(el)}</p>')
        elif "sol" in cls and solutions:
            parts.append(f'<p class="sol">{inline(el)}</p>')
    return "<li>" + "".join(parts) + "</li>"


def build(soup, name, url, merksatz, solutions, codes=None):
    stations = []
    for i, sec in enumerate(soup.select("section.tasks")):
        h = [s.get_text() for s in sec.find("h2").find_all("span")]
        lead = sec.find("p", class_="lead")
        items = "".join(task(li, solutions) for li in sec.select("ol.tasklist > li"))
        lc = ""
        if codes and i < len(codes):
            lc = f'<p class="lcode">Level {i + 1} · Level-Code: <span class="box">{codes[i] if solutions else ""}</span></p>'
        stations.append(f"""<section><h2><span>{h[0]}</span> {h[1]}</h2>{lc}
{f'<p class="lead">{lead.get_text()}</p>' if lead else ''}<ol>{items}</ol></section>""")
    title = name + " · " + ("Lösungen" if solutions else "Arbeitsblatt")
    return f"""<!doctype html><html lang="de"><head><meta charset="utf-8"><title>{title}</title>
<style>
@page {{ size: A4; margin: 14mm 15mm 16mm; }}
body {{ font: 10.5pt/1.45 "DejaVu Sans", Arial, sans-serif; color: #18202d; margin: 0; }}
header {{ display: flex; justify-content: space-between; gap: 12mm; border-bottom: 2px solid #18202d; padding-bottom: 4mm; margin-bottom: 4mm; }}
h1 {{ font-size: 19pt; margin: 0 0 2mm; }}
h1 span {{ color: #e0561b; }}
.meta {{ display: grid; grid-template-columns: auto 1fr; gap: 3mm 3mm; font-size: 10pt; margin-top: 3mm; }}
.meta i {{ border-bottom: 1px solid #888; width: 70mm; display: inline-block; height: 5mm; }}
.qr {{ text-align: center; font-size: 8pt; color: #555; }}
.qr img {{ width: 30mm; height: 30mm; display: block; margin: 0 auto 1mm; }}
.intro {{ margin: 0 0 3mm; }}
section {{ margin-top: 5mm; }}
h2 {{ font-size: 12.5pt; margin: 0 0 1.5mm; padding: 1.2mm 2.5mm; background: #eceff3; border-radius: 2mm; break-after: avoid; }}
h2 span {{ font-size: 8.5pt; text-transform: uppercase; letter-spacing: .05em; color: #5a6476; margin-right: 2mm; }}
.lead {{ margin: 0 0 2mm; font-size: 10pt; color: #333; }}
ol {{ margin: 0; padding-left: 6mm; }}
li {{ margin: 0 0 3.5mm; break-inside: avoid; }}
li p {{ margin: 0 0 1.5mm; }}
.tag {{ display: inline-block; font-size: 7pt; font-weight: bold; text-transform: uppercase; letter-spacing: .04em; padding: 0 1.5mm; border-radius: 1mm; background: #d4d9e2; vertical-align: 1px; }}
.tag.plus {{ background: #b07f00; color: #fff; }}
.lines .ln {{ border-bottom: 1px solid #9aa3b1; height: 7.5mm; }}
.gap {{ display: inline-block; border-bottom: 1px solid #555; width: 28mm; }}
.opts {{ font-size: 8.5pt; color: #5a6476; }}
.gaptext {{ line-height: 2.1; }}
table.mt {{ border-collapse: collapse; margin: 1mm 0 2mm; font-size: 10pt; }}
table.mt th, table.mt td {{ border: 1px solid #9aa3b1; padding: 1.2mm 3mm; text-align: center; }}
table.mt th {{ background: #eceff3; }}
table.mt td.blank {{ min-width: 24mm; height: 7mm; }}
table.mt td:first-child:not(.blank) {{ text-align: left; }}
.lcode {{ margin: 0 0 2mm; font-size: 10pt; font-weight: bold; }}
.lcode .box {{ display: inline-block; min-width: 34mm; height: 7mm; line-height: 7mm; border: 1.5px solid #18202d; border-radius: 1.5mm; margin-left: 2mm;
  text-align: center; vertical-align: middle; font: bold 12pt "DejaVu Sans Mono", monospace; letter-spacing: .12em; }}
.sol {{ border-left: 3px solid #1d7f4e; background: #eef6f1; padding: 1.5mm 3mm; font-size: 9.5pt; margin-top: 1mm; }}
footer {{ margin-top: 6mm; font-size: 8.5pt; color: #5a6476; border-top: 1px solid #d4d9e2; padding-top: 2mm; }}
</style></head><body>
<header><div>
<h1>{name} <span>·</span> {"Lösungen" if solutions else "Arbeitsblatt"}</h1>
<p class="intro">Öffne das {name} (QR-Code) und bearbeite die Stationen. Zusatzaufträge sind für Schnelle.{" Wenn alle Antworten einer Station stimmen, zeigt das Labor einen Level-Code. Trag ihn ins Kästchen ein." if codes else ""}</p>
{"" if solutions else '<div class="meta"><span>Name:</span><i></i><span>Klasse / Datum:</span><i></i></div>'}
</div>
<div class="qr"><img src="{qr_data_uri(url)}" alt="QR-Code zum Labor">{url.replace("https://", "")}</div>
</header>
{"".join(stations)}
{f"<footer><b>Merksatz:</b> {merksatz}</footer>" if solutions else ""}
</body></html>"""


JS = """const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  for (const [src, dst] of JSON.parse(process.argv[2])) {
    await p.goto('file://' + src, { waitUntil: 'load' });
    await p.pdf({ path: dst, format: 'A4', printBackground: true, preferCSSPageSize: true });
  } await b.close(); })();"""
wanted = sys.argv[1:] or list(LABS)
with tempfile.TemporaryDirectory() as tmp:
    jobs = []
    for key in wanted:
        src_file, name, url, out_dir, stem, merksatz = LABS[key]
        soup = BeautifulSoup((ROOT / src_file).read_text(encoding="utf8"), "html.parser")
        out = ROOT / out_dir
        out.mkdir(parents=True, exist_ok=True)
        for sol, prefix in ((False, "arbeitsblatt_"), (True, "loesungen_")):
            src = Path(tmp) / (prefix + stem + ".html")
            src.write_text(build(soup, name, url, merksatz, sol, LEVEL_CODES.get(key)), encoding="utf8")
            jobs.append([str(src), str(out / (prefix + stem + ".pdf"))])
    (Path(tmp) / "druck.js").write_text(JS)
    subprocess.run(["node", str(Path(tmp) / "druck.js"), json.dumps(jobs)], check=True)
    for _, dst in jobs:
        print("geschrieben:", dst)
