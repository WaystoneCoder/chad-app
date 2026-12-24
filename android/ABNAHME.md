# Abnahme der Android-Hülle

Stand: 24.12.2026. Die Testnummern stammen aus [BAUAUFTRAG.md](BAUAUFTRAG.md), Abschnitt 10.

**Gerät:** Pixel 10 Pro, Android 17 (Build CP4A.261205.008.B3), WebView 159, Web-App 0.37.0 (T11 mit 0.37.1).

**Messung:** Die Millisekunden sind der Abstand zwischen geplantem Pausenende und dem Moment, in dem die Hülle den Ton auslöst. Dass der Ton wirklich lief und nicht stummgeschaltet wurde, belegt zusätzlich das Audiosystem (`dumpsys audio`). Gemessen wurde mit [pruefung/pausen.ps1](pruefung/pausen.ps1) über die Testseite im Testbau, wenn nichts anderes dabeisteht.

## Ergebnis

| Nr. | Test | Ergebnis | Werte |
| --- | --- | --- | --- |
| T1 | 20 Pausen à 90 s | bestanden | je genau ein Ton. Offen 5/5 (34–51 ms), andere App 5/5 (35–48 ms), gesperrt 10/10 (40–127 ms) |
| T1 | Pausen in der echten Web-App | mit Abweichung | 3 statt 5 Pausen bis zum Ton gelaufen, je genau ein Ton, App dabei nicht sichtbar. Nur für eine gibt es einen Messwert (20 ms) |
| T2 | Doze, 3 Pausen à 2 min hintereinander | bestanden | 62, 101 und 78 ms |
| T3 | App weggewischt | bestanden | 62 ms. Ein Anlauf davor zählt nicht: Die Testpause startete gar nicht erst, Ursache unbekannt |
| T3 | Prozess hart beendet | bestanden | 50 ms, Android startet den Dienst neu |
| T4 | Strenge Tonregeln, gesperrt | bestanden | 110 ms, kein Eintrag `AudioHardening` für unser Paket |
| T5 | Musik über Bluetooth-Kopfhörer, gesperrt | bestanden | Musik kurz leiser, Ton nur im Kopfhörer (Nutzer) |
| T6 | Lautlos | bestanden | Ton und Vibration kommen (Nutzer) |
| T6 | „Bitte nicht stören“ | bestanden | Ton und Vibration kommen, „Pause vorbei“ erscheint nicht auf dem Sperrbildschirm (2 von 2) |
| T7 | Ersetzen, abbrechen, „Weiter“, danach warten | bestanden | kein später Ton, danach 0 Wecker und 0 Mitteilungen |
| T8 | Seite während der Pause neu laden | bestanden | `ready` nennt die laufende Pause, danach steht das Ereignis in `last` |
| T9 | Web-App in der Hülle | bestanden | wie in Chrome (Nutzer) |
| T10 | Start im Flugmodus | bestanden | startet offline mit Plan |
| T11 | Neue Version der Web-App | bestanden | 0.37.1 veröffentlicht und nach zweimaligem Öffnen da, ohne Neuinstallation (Release-Bau, Nutzer) |
| T12 | Volle Krafteinheit im Studio | **offen** | durch den Nutzer |

Dazu 21 Modultests für das Lesen der Nachrichten und den Abgleich über die `id`, alle bestanden.

## Weitere Prüfungen

- **Ohne Dienst:** Android verweigert den Medienton wie erwartet. Der Ersatzkanal springt ein (153 ms).
- **Tiefer Doze:** Ein naher Wecker hält Android im leichten Doze. Deshalb gab es einen Lauf ohne Wecker im tiefen Doze: 81 ms.
- **„App beenden erzwingen“:** Der Wecker ist weg, wie im Auftrag erwartet. Beim nächsten Öffnen wird er neu gestellt, danach pünktlich (37 ms).
- **„Weiter“ in der Mitteilung** nach dem Wegwischen der echten App: Pause beendet, kein Ton.
- **Absturz der Seite** (Renderer beendet): Die Seite wird neu geladen, die App bleibt offen.
- **Ohne Mitteilungsrecht:** Der Ton kommt trotzdem (gesperrt, 110 ms).
- **Release-Bau 1.0.0:** Signatur geprüft, nicht debugfähig, ohne Testseite, `allowBackup` und Klartext-HTTP aus. Lint meldet keine Fehler. Auf dem Pixel installiert, startet ohne Absturz und zeigt die Web-App. Alle Werte oben stammen aus dem Testbau; eine Pause im Release-Bau ist noch nicht gemessen.

## Abweichungen vom Auftrag

- **Symbol:** Statt `icon-maskable-512.png` zeigt die App eine Hantelscheibe als C. Der Nutzer hat das so gewählt. Die Web-App behält ihr Symbol.
- **Audiofokus:** Die Musik wird schon eine Sekunde vor dem Ton leiser, auf Wunsch des Nutzers.
- **Recht `ACCESS_NETWORK_STATE`** kam dazu. Ohne es meldet die WebView immer „online“, und wartende Einheiten würden nicht übertragen, sobald das Netz zurück ist.
- **Testbau** mit eigenem Paketnamen (`….debug`, „Chad Test“), damit er neben der echten App stehen kann. Der Paketname der echten App ist unverändert.
- **Befehl für T4:** Auf diesem Build heißt er `cmd audio set-hardening enable`, zurück geht es mit `clear-hardening`. Der im Auftrag genannte Name wird ohne Fehlermeldung ignoriert. Statt eines Neustarts wurde geprüft, dass der Normalzustand wieder gilt.

## Beobachtungen

- **Weckersymbol:** Durch `setAlarmClock` nennt der Sperrbildschirm während der Pause eine Weckerzeit. Die Restzeit steht in der laufenden Mitteilung.
- **Pause brach beim Antippen ab:** Tippte man während der Pause auf einen offenen Satz derselben Übung, beendete die Web-App die Pause. Seit Web-App 0.37.1 läuft sie weiter.
- **Vibration:** Seit Web-App 0.37.1 lässt sie sich in den Einstellungen abschalten. Die Hülle wertet `vibrate` aus; am Handy ist eine Pause ohne Vibration noch nicht geprüft.

## Noch zu tun

- T12 im Studio. Dabei notieren, ob die Uhr beim Start der laufenden Mitteilung, bei den Marken und am Ende vibriert.
- Eine Pause bei gesperrtem Handy im Release-Bau messen, dabei die Vibration in der Web-App ausschalten.
- Die alte App in Chrome erst löschen, wenn T12 bestanden ist.
