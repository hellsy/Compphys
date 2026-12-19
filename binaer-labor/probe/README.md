# Proben Binär-Labor

Wegwerf-Proben, laufen offline im Browser (auch iPad):

- `look_probe.html`: Look A (Neon-Rechenwerk) und B (Spielzeug-Klötze) im Vergleich
- `look_probe_misch.html`: Look C, Mischform (Klötze auf Platine mit Strompunkten)
- `probe_restverfahren.html`: Erklär-Animation Restverfahren (Dezimal → Dual) mit Mitmach-Modus (Rest selbst tippen) und Probe „Strom addiert“

Code: `common.js` (gemeinsam), `main.js` (Look-Proben), `rest.js` (Restverfahren), dazu die `template*.html`.
Neu bauen: `npm i three esbuild`, dann `bash build.sh`.
