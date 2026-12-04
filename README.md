# chad-app

Trainings-App für Chad: Plan laden, Sätze mit Ist-Werten erfassen, an Chad übertragen. Installierbare Web-App ohne Build-Schritt; läuft im Studio auch ohne Netz.

Dieses Repo ist öffentlich und enthält **keine Trainingsdaten**. Die Daten liegen in einem privaten Repo; die App greift mit einem Token darauf zu, der nur auf dem Handy gespeichert ist.

## Stand

Prototyp 0.1.0 (Phase 6, Stufe 0): Einrichtung mit Token, Plan der nächsten Krafteinheit, geführtes Loggen mit kg, Wiederholungen und RIR, Pausen-Timer, Abschluss mit sRPE, Dauer und Schmerzwerten, Check-in, Warteschlange für die Übertragung ohne Netz.

Noch nicht enthalten: Kalender, Verlauf, Graphen, freie Einheiten, Wochenplaner, Ausdaueransicht.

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
