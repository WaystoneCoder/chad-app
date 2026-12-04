# chad-app

Trainings-App für Chad: Plan laden, Sätze mit Ist-Werten erfassen, an Chad übertragen. Installierbare Web-App ohne Build-Schritt; läuft im Studio auch ohne Netz.

Dieses Repo ist öffentlich und enthält **keine Trainingsdaten**. Die Daten liegen in einem privaten Repo; die App greift mit einem Token darauf zu, der nur auf dem Handy gespeichert ist.

## Stand

Prototyp 0.2.0 (Phase 6, Stufe 1):

- Heute: nächste Krafteinheit, nächste Ausdauereinheit, Check-in, freie Einheit
- Einheit: ein Schritt je Bildschirm (Warm-up, dann je Übung), Sätze mit kg, Wiederholungen und RIR, Pausen-Timer, „Zuletzt“, Notiz, Übung tauschen oder ergänzen
- Abschluss mit sRPE, Dauer und Schmerzwerten; Übertragung mit Warteschlange ohne Netz
- Kalender mit allen Einheiten, Übungsverlauf mit e1RM-Graph

Noch nicht enthalten: Wochenplaner, Ausdauer-Logging, Lastvorschlag nach dem Satz, Geräteprofile.

Gestaltungsregel: ein Thema je Bildschirm, Symbole statt Text, Details hinter einem Tipp.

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
