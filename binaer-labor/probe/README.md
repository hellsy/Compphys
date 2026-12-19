# Look-Probe Binär-Labor

Wegwerf-Probe zum Vergleich der zwei Looks (A Neon-Rechenwerk, B Spielzeug-Klötze).
`look_probe.html` (A und B) bzw. `look_probe_misch.html` (C Mischform) im Browser öffnen (läuft offline, auch auf dem iPad).

Neu bauen: `npm i three esbuild`, dann `npx esbuild main.js --bundle --minify --format=iife --outfile=bundle.js`
und den Inhalt von `bundle.js` in `template.html` an der Stelle `/*BUNDLE*/` einsetzen.
