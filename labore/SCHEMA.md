# Schema für neue Physik-Labore

Jedes neue Labor wird genau wie Induktions-, Elektromotor- und Lorentzkraft-Labor gebaut.
Vorlage zum Kopieren: `induktion_labor.html` (neuestes Labor, enthält alle Bausteine).

## Inhalt und Didaktik

- **Sprache Deutsch**, für die Schule (Klasse 9/10), kurze, einfache Sätze.
- **Phänomenologisch**: Die Schüler entdecken das Phänomen selbst durch Ausprobieren. Erst beobachten, dann Regel finden.
  Formeln nur im aufklappbaren Kasten „Für Profis (Oberstufe)“.
- Alles in der Simulation wird **gerechnet** (Modell im Kommentar oben im Skript nennen), nichts ist nur gemalt.

## Aufbau der Seite

1. Kopf: Titel `<Thema>-Labor · <Untertitel>`, ein Satz darunter, Farb-Chips (Legende).
2. **Vier Reiter (Stationen)**: 1 und 2 Pflicht, 3 „Zusatz“ für Schnelle, 4 „Übung“ (Quiz mit Stufe 1 und Stufe 2, Zähler und Serie).
3. Links die Simulationsfläche (Canvas) mit Statusleiste darunter, rechts das Steuerpult (Einstellungen, Anzeigen).
   Ziehen mit Maus und Finger wo sinnvoll.
   Knopf **„Bild groß“** rechts in der Leiste unter der Simulation (Taste B, Esc): zeigt nur Simulation und Steuerpult,
   die Aufgaben werden ausgeblendet (CSS- und Skriptblock „Bild groß“ aus der Vorlage übernehmen).
4. Unter der Simulation die **Arbeitsaufträge** der aktiven Station als nummerierte Liste.
   Jede Aufgabe beginnt mit einem Etikett: Aufbau, Beobachten, Verändern, Messen, Regel, Erklären, Zusatz, Knobeln …
   Antwortformen: Textfeld, Tabelle, Lückentext mit Auswahl. Zu jeder Aufgabe eine Musterlösung (`<p class="sol">`).
   Messwerte in den Lösungen aus dem Modell der Simulation ausrechnen.
5. Leiste „Lösungen einblenden (für Lehrkräfte)“ mit **demselben Lehrer-Code wie in den anderen Laboren**
   (den Code nie im Klartext ins Repo schreiben, das Repo ist öffentlich; im Skript steht nur der Prüfwert 160666072
   der FNV-1a-Funktion `hc`, Block aus der Vorlage übernehmen) und „Alle Antworten löschen“.
   Antworten werden im Browser gespeichert (`localStorage`, eigenes Kürzel pro Labor).
6. Überschrift **„Das Wichtigste in Kürze“** mit Satz „Zum Nachlesen und Wiederholen, wenn du mit den Aufgaben fertig bist.“,
   darunter drei bis vier Erklärkarten.
7. Design: dieselben CSS-Variablen, Schriften und Farben wie die anderen Labore (CSS aus der Vorlage übernehmen),
   heller und dunkler Modus.

## iPad und Handy

- Im Querformat Simulation links, Steuerpult rechts.
- Hochkant (unter 920 px Breite): Simulation, dann Steuerpult, dann Aufgaben (CSS-Block „Tablet hochkant und Handy“ aus der Vorlage).
- Vor dem Abschluss mit Playwright im iPad-Format hoch und quer testen, auch Ziehen mit dem Finger.

## Arbeitsblatt und Lösungen

- Eintrag in `LABS` in `arbeitsblatt.py`, dann `python3 labore/arbeitsblatt.py <name>`.
  Erzeugt `arbeitsblatt_<name>.pdf` und `loesungen_<name>.pdf` (A4, QR-Code zur öffentlichen Adresse, Merksatz nur auf dem Lösungsblatt).

## Dateien und Veröffentlichung

- In Compphys: `labore/<name>_labor.html` (Arbeitsfassung) und `labore/<name>-labor/` (eigenständige Seite mit
  `index.html`, PDFs, `qr.png`).
- **Eigenes öffentliches Repo** `hellsy/<name>-labor` (der Nutzer legt es leer an, Claude kann keine Repos anlegen),
  Inhalt: `index.html`, beide PDFs, `qr.png`, `README.md`, `.nojekyll`, `.github/workflows/pages.yml` (aus `induktion-labor` kopieren).
  Adresse: `https://hellsy.github.io/<name>-labor/`.
- GitHub Pages im neuen Repo einschalten: Settings → Pages → Source „GitHub Actions“
  (Link direkt angeben: `https://github.com/hellsy/<name>-labor/settings/pages`, damit es nicht im falschen Repo landet).
- Eintragen: `README.md` (Tabelle Labore), `website/themen.json` unter `labore` (dann `python3 website/build.py`),
  Übersicht `EXTERN` in `labore/build_pages.py` und `labore/docs/index.html`.
- Bei 404 direkt nach dem Veröffentlichen: erst in einem privaten Tab oder anderen Browser prüfen (Browser-Speicher).
