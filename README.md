# chad-app

Trainings-App für Chad: Plan laden, Sätze mit Ist-Werten erfassen, an Chad übertragen. Installierbare Web-App ohne Build-Schritt; läuft im Studio auch ohne Netz.

Dieses Repo ist öffentlich und enthält **keine Trainingsdaten**. Die Daten liegen in einem privaten Repo; die App greift mit einem Token darauf zu, der nur auf dem Handy gespeichert ist.

## Stand

Version 0.4.2 (Phase 6, Stufe 1):

- Heute: nächste Krafteinheit mit Typ-Symbol, nächste Ausdauereinheit, Check-in, freie Einheit
- Vorschau: Einheit ansehen, ohne sie zu starten
- Einheit: ein Satz im Fokus mit Plus und Minus für kg, Wiederholungen und RIR; Supersätze im Wechsel; Zeitstempel je Satz
- Folgesätze passen sich an: Last und Vorgabe richten sich nach dem letzten Satz (Regel aus `rules/strength.md` VI.1)
- Wiederholungen: erst der Zielbereich, nach 15 Sekunden die vorbelegte Zahl
- Pausen-Ring mit einem weichen Ton am Ende und Mitteilungen bei 10 Sekunden und von 5 abwärts; auch nach Aufwärmsätzen
- „Besetzt“: später machen oder auf eine Ausweichübung wechseln
- Verlauf: Übungen nach Muskelgruppen und Bereich im Studio, Mini-Graph und Trend; e1RM-Graph, Antippen zeigt die Sätze des Tages
- Kalender mit Symbolen je Sportart

Noch nicht enthalten: Wochenplaner, Ausdauer-Logging.

Grenze: Ton und Mitteilung hängen davon ab, dass Android die App im Hintergrund weiterlaufen lässt. Eine Web-App kann keinen System-Wecker stellen.

Gestaltungsregel: ein Thema je Bildschirm, Symbole und Kreise statt Text, keine Rohdaten; Details nur auf Antippen.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | die App |
| `sw.js` | Offline-Hülle: App-Dateien aus dem Cache |
| `manifest.webmanifest`, `icons/` | Installation auf dem Startbildschirm |

Das Datenformat steht im Daten-Repo unter `docs/app-format.md`.

## Veröffentlichen

GitHub Pages: Settings → Pages → „Deploy from a branch“ → `main`, Ordner `/ (root)`. Danach liegt die App unter `https://<konto>.github.io/chad-app/`.

## Lokal ansehen

```
python3 -m http.server 8765
```

Dann `http://localhost:8765/` öffnen.
