# Bauauftrag: Android-Hülle für Chad Training

Für Claude Code auf dem PC, in einem eigenen Ordner `chad-app` (Klon dieses Repos). Startsatz in einem neuen, leeren Ordner:

> Klone https://github.com/WaystoneCoder/chad-app direkt in diesen Ordner. Lies dann `android/BAUAUFTRAG.md` und setz ihn um. Beginne mit Etappe 0.

Stand: 24.12.2026. **Die Web-App spricht die Schnittstelle aus Abschnitt 6 seit Version 0.37.0** (`app.js`, Abschnitt „Android-Hülle“); ohne Hülle verhält sie sich wie vorher. Quellen stehen in Abschnitt 11. Was dort nicht belegt ist, ist eine Setzung oder eine Annahme und als solche gekennzeichnet.

## 1. Ziel

Eine kleine Android-App, die die vorhandene Web-App `https://waystonecoder.github.io/chad-app/` anzeigt und ihr genau eine Fähigkeit dazugibt: **einen Pausen-Timer, der immer pünktlich klingelt**, auch bei gesperrtem Handy, in anderen Apps und nach dem Wegwischen.

Heute läuft der Timer als `setInterval` in der Web-App (`app.js`, Abschnitt „Pause: Ring, Ton, Mitteilung“). Legt Android die Seite schlafen, kommt der Ton zu spät oder gar nicht.

Aussehen, Bedienung und Updates bleiben Sache der Web-App. Die Hülle soll sich so selten wie möglich ändern: Alles, was sich einstellen lässt, schickt die Web-App als Wert mit.

## 2. Grenzen

- **Nur in diesem Ordner arbeiten.** Ein Nachbarordner `Chad` auf dem PC ist ein Archiv: dort nichts lesen und nichts schreiben.
- **Im Repo nur `android/` ändern**, dazu Einträge in `.gitignore`. `app.js`, `sw.js`, `styles.css`, `index.html` und die Daten der Web-App nicht ändern: Daran arbeiten andere Chats parallel.
- **Eigener Zweig** `android-huelle`. Vor dem Start `git pull --rebase`. Vor dem ersten Push fragen. Nicht nach `main` mergen.
- **Das Repo ist öffentlich.** Nie einchecken: Signaturschlüssel, Kennwörter, `local.properties`, Zugriffstokens, APK-Dateien, Bildschirmfotos oder Logs mit Trainingsdaten.
- **Den GitHub-Token nie anfassen.** Der Nutzer tippt ihn selbst in die App. Nicht auslesen, nicht loggen, nicht per ADB eingeben.
- **Lizenzen des Android-SDK** bestätigt der Nutzer selbst.
- Keine Analyse-, Werbe- oder Absturzdienste, keine Netzaufrufe der Hülle außer dem Laden der Web-App.

## 3. Feste Entscheidungen

| Thema | Entscheidung | Grund |
| --- | --- | --- |
| Bauart | eigene Activity mit WebView, keine Trusted Web Activity | Die Hülle muss jeden Pausenstart direkt erfahren. Eine TWA teilt zwar den Speicher mit Chrome, gibt der Hülle aber keinen direkten Draht zur Seite |
| Sprache | Kotlin, nur AndroidX Core, Activity und WebKit; kein Capacitor, kein Compose | wenig Pflege |
| Paketname | `io.github.waystonecoder.chad` | bleibt für immer gleich, sonst gilt es als neue App |
| Android-Version | `minSdk 33`, `targetSdk` und `compileSdk 37` | Android 17 ist das Testgerät; `USE_EXACT_ALARM` gibt es ab 33 |
| Versionen der Werkzeuge | aktuelle stabile Fassungen nachsehen, nicht aus dem Gedächtnis | |
| Testgerät | Pixel 10 Pro, per USB | |
| Verteilung | Installation per ADB, kein Play Store | Per ADB greift Googles Entwicklerprüfung nicht |

## 4. Was an Android 17 heikel ist

Diese drei Punkte entscheiden, ob das Vorhaben klappt. Sie kommen deshalb in Etappe 1, gleich nach dem Einrichten der Werkzeuge.

1. **Ton aus dem Hintergrund.** Ohne sichtbare Activity spielt Android 17 nur Ton ab, wenn ein Vordergrunddienst läuft (nicht vom Typ `shortService`). Ab `targetSdk 37` muss dieser Dienst außerdem gestartet worden sein, während die App sichtbar war oder der Nutzer etwas angetippt hat. Sonst bleibt der Ton **ohne Fehlermeldung** stumm. Folge: Den Dienst beim **Beginn** der Pause starten, nicht erst am Ende.
2. **Takt der Wecker im Doze.** `setExactAndAllowWhileIdle()` löst im Doze höchstens einmal in neun Minuten je App aus. Pausen dauern zwei bis drei Minuten. Folge: `setAlarmClock()` verwenden, das davon ausgenommen ist.
3. **Kopfhörer.** Töne mit `USAGE_ALARM` können zusätzlich aus dem Lautsprecher kommen (Annahme aus der Android-Praxis, am Gerät prüfen). Im Studio wäre das peinlich. Folge: Der Ton läuft wie heute über die Medienlautstärke (`USAGE_MEDIA`).

## 5. Ablauf einer Pause

**Beginn** (Nachricht `rest.set`)

1. Pause speichern (`SharedPreferences`), damit sie einen Prozesstod übersteht.
2. Vordergrunddienst starten, Typ `specialUse`, Begründung „Pausen-Timer im Krafttraining“. Er hält für die Dauer der Pause plus 15 s einen `PARTIAL_WAKE_LOCK` mit Ablaufzeit.
3. Laufende Mitteilung zeigen: Titel „Pause“, Text = nächster Satz, Knopf „Weiter“. Den Countdown zeichnet das System (`setUsesChronometer`, `setChronometerCountDown`, `setWhen(ende)`); die Mitteilung wird **nicht** jede Sekunde neu gesendet. Als Live-Update anmelden (`setRequestPromotedOngoing`), damit die Restzeit auch auf dem Sperrbildschirm und oben in der Statusleiste steht. Wird sie nicht hochgestuft, reicht die normale laufende Mitteilung.
4. Sicherheitsnetz: `AlarmManager.setAlarmClock()` auf das Ende.

**Vorwarnungen** (`marks`, Sekunden vor Schluss)

- Je Marke eine kurze, stumme Mitteilung auf eigenem Kanal, immer mit derselben ID.
- Hintergrund: Eine gekoppelte Garmin-Uhr vibriert bei jeder neuen Mitteilung. Sekündliche Mitteilungen gab es schon einmal, das hat gestört. Heute kommen sie bei 10, 5, 4, 3, 2 und 1 Sekunden.

**Ende**

- Dienst oder Wecker: Der Erste gewinnt, der Zweite tut nichts (Abgleich über `id`).
- Ton: `sounds/ding.wav` aus dem Repo, einmal, unverändert. Beim Bau nach `res/raw` kopieren, keine zweite Fassung einchecken. Es ist bewusst **ein** weicher Ton; Alarmfolgen wurden schon verworfen.
- Audiofokus vorher holen und danach sofort zurückgeben: `audio: "duck"` → `GAIN_TRANSIENT_MAY_DUCK` (Musik leiser), `"pause"` → `GAIN_TRANSIENT` (Musik hält kurz an).
- Vibration 300–150–300 ms.
- Mitteilung „Pause vorbei“ mit dem nächsten Satz, Antippen öffnet die App. Sie verschwindet nach 60 s, beim Öffnen der App oder bei der nächsten Pause.
- Laufende Mitteilung entfernen, Dienst beenden, `rest.done` an die Seite.

**Abbruch** (`rest.clear` oder „Weiter“)

- Dienst, Wecker und Mitteilungen sofort weg, kein Ton. „Weiter“ meldet `rest.skip` an die Seite.

**Rückfall:** Ist der Prozess beim Ende tot, weckt `setAlarmClock` einen Receiver. Darf der keinen Ton abspielen, sendet er die Mitteilung über einen Ersatzkanal, der `ding` als Kanalton hat; dann spielt das System den Ton.

**Bekannte Grenze:** „App beenden erzwingen“ in den Einstellungen löscht auch Wecker. Das ist in Ordnung.

## 6. Schnittstelle zur Web-App

`WebViewCompat.addWebMessageListener(webView, "chadShell", setOf("https://waystonecoder.github.io"), …)`, vor `loadUrl`. Nur Hauptrahmen annehmen und zusätzlich prüfen, dass die Seite unter `/chad-app/` liegt. Kein `addJavascriptInterface`.

Alle Nachrichten sind JSON-Texte mit `v: 1` und `type`. Zeiten sind Unix-Millisekunden. Unbekannte Typen und Felder still ignorieren, damit Web-App und Hülle unabhängig voneinander altern können. Kaputte Werte (keine Zahl, Ende in der Vergangenheit, Pause über 30 min) verwerfen.

**Seite → Hülle**

| `type` | Felder | Wirkung |
| --- | --- | --- |
| `hello` | `app` (Version) | Hülle antwortet jedes Mal mit `ready`. Kommt beim Laden der Seite und immer, wenn sie wieder sichtbar wird |
| `rest.set` | `id`, `start`, `total`, `label`, `sound`, `notify`, `vibrate` (Wahrheitswerte), `audio` (`duck`/`pause`), `marks` (Liste) | startet die Pause oder ersetzt die laufende. Dieselbe `id` mit neuen Werten heißt: laufende Pause ändern, ohne neu zu melden |
| `rest.clear` | `id` | bricht ab; eine fremde `id` bleibt wirkungslos |
| `awake` | `on` | Bildschirm anlassen (`FLAG_KEEP_SCREEN_ON`); beim Neuladen der Seite aus |
| `settings.open` | `what`: `notify`, `live` oder `battery` | öffnet die passende Android-Einstellung |

Beispiel:

```json
{"v":1,"type":"rest.set","id":"1799082000000-k7qf","start":1799082000000,"total":150000,
 "label":"60 kg × 8–10","sound":true,"notify":true,"vibrate":true,"audio":"duck","marks":[10,5,4,3,2,1]}
```

**Hülle → Seite**

| `type` | Felder |
| --- | --- |
| `ready` | `shell` (Version), `caps` (`["rest","awake"]`), `perms` (`notify`, `live`, `exact`, `battery`, je wahr/falsch), `rest` (laufende Pause mit `id`, `start`, `total`, `label`, oder `null`), `last` (letztes Ereignis mit `type`, `id`, `at`, oder `null`) |
| `rest.done` | `id`, `at` |
| `rest.skip` | `id`, `at` |

`last` wird gebraucht, weil die Seite im Hintergrund eingefroren oder neu geladen sein kann und Ereignisse verpasst.

**Zuständigkeit:** Hat die Hülle `rest` in `caps`, macht **nur sie** Ton, Vibration und Mitteilung am Pausenende. Sonst klingelt es doppelt.

**Was die Web-App im Einzelnen tut:**

- Läuft eine Pause regulär ab, schickt sie **kein** `rest.clear`. Das kommt nur bei Abbruch, Verwerfen, Halteübung oder „ohne Pause“.
- `rest.done` muss gleich beim Klingeln kommen. Hört die sichtbare Web-App 1,5 s nach dem Ende nichts, klingelt sie selbst.
- Ein `rest.done` mehr als eine Sekunde vor dem Ende ignoriert sie, ebenso fremde `id`s.
- `notify: false` heißt: keine Marken und kein „Pause vorbei“. Die stille laufende Mitteilung bleibt, weil Android sie für den Dienst verlangt.
- `sound: false` heißt: kein Ton, Vibration bleibt.
- Fehlt `perms.notify`, schickt der Schalter in ihren Einstellungen `settings.open` mit `notify`.

## 7. Was die WebView können muss

Die Web-App nutzt diese Dinge heute; jedes einzeln prüfen:

- `localStorage` (alle Daten der App liegen dort), Service Worker (Offline-Start und Updates), View Transitions, WebGL2 (Medaillen)
- Töne ohne vorherigen Tipp (`mediaPlaybackRequiresUserGesture = false`), `navigator.vibrate` (Halteübungen; Recht `VIBRATE`)
- Voraussichtlich fehlen in der WebView `Notification` und `navigator.wakeLock` (Annahme, prüfen). Die Web-App fängt beides ab; Ersatz sind die Mitteilungen der Hülle und die Nachricht `awake`
- Fotoauswahl über `<input type="file" accept="image/*">` (`onShowFileChooser`, Fotoauswahl des Systems, kein Speicherrecht nötig)
- Zurück-Geste: zuerst `goBack()`, sonst App in den Hintergrund. Die Web-App arbeitet mit `pushState`/`popstate`
- Ränder: Das CSS nutzt `env(safe-area-inset-top/bottom)` und `100dvh`. Kommen die Werte in der WebView nicht an, den Abstand in der Hülle setzen. Die Tastatur darf Eingabefelder nicht verdecken
- Fremde Adressen (Link auf openstreetmap.org) im Browser öffnen, nie in der Hülle
- Hochformat; keine Neuerzeugung der Activity beim Drehen oder Wechsel des Dunkelmodus; kein automatisches Nachdunkeln; Hintergrund und Startbild `#0b0d0f`
- `onRenderProcessGone`: Seite neu laden statt abstürzen
- Symbol aus `icons/icon-maskable-512.png`, Mitteilungssymbol aus `icons/badge-96.png`, Name „Chad“

Sicherheit: Dateizugriff aus, kein Klartext-HTTP (nur im Debug-Bau für `localhost`), `allowBackup="false"` und Übertragungsregeln leer, weil der Token im Speicher der WebView liegt. WebView-Debugging nur im Debug-Bau.

## 8. Rechte

| Recht | Wofür | Rückfrage beim Nutzer |
| --- | --- | --- |
| `INTERNET` | Web-App | nein |
| `POST_NOTIFICATIONS` | Mitteilungen | ja, beim ersten `rest.set` |
| `POST_PROMOTED_NOTIFICATIONS` | Live-Update | nein, abschaltbar |
| `USE_EXACT_ALARM` | pünktliches Ende | nein. Google Play erlaubt es nur Weckern und Kalendern; hier unkritisch, weil die App nicht in den Play Store geht |
| `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE` | Dienst während der Pause | nein |
| `WAKE_LOCK`, `VIBRATE` | Dienst, Vibration | nein |

Die Ausnahme vom Akkusparen nicht automatisch anfordern. Erst messen; nur wenn Tests ohne sie scheitern, den Weg über `settings.open` anbieten.

## 9. Etappen

Nach jeder Etappe kurz berichten und erst weitermachen, wenn sie besteht.

**0 – Werkzeuge (einmalig).** Prüfen, was da ist (JDK, Android SDK, `adb`), und den kleinsten Weg vorschlagen, bevor etwas installiert wird. Am Handy: Einstellungen → Über das Telefon → siebenmal auf „Build-Nummer“, dann Entwickleroptionen → USB-Debugging. Unter Windows braucht `adb` meist den Google-USB-Treiber.

**1 – Das Riskante zuerst.** Wegwerf-Oberfläche mit einem Knopf „Pause 90 s“, dazu Dienst, Wecker, Ton und Mitteilung. Tests T1 bis T6. Scheitert hier etwas grundsätzlich, anhalten und berichten, statt die Hülle fertigzubauen.

**2 – Die Hülle.** WebView nach Abschnitt 7. Der Nutzer verbindet die App selbst mit seinem Daten-Repo. Tests T9 bis T11.

**3 – Die Schnittstelle.** Nach Abschnitt 6. Im Debug-Bau gibt es dafür eine kleine Testseite mit Knöpfen für alle Nachrichten (über `WebViewAssetLoader`; ihre Herkunft nur im Debug-Bau erlauben). Modultests für das Lesen der Nachrichten und den Abgleich über `id`. Tests T1 bis T8 über die Testseite, danach T1 mit fünf Pausen in der echten Web-App (freie Einheit, danach verwerfen).

**4 – Übergabe.** Signierter Release-Bau per ADB aufs Handy. Der Schlüssel liegt außerhalb des Repos; der Nutzer wird gebeten, ihn zusätzlich zu sichern. Geht er verloren, lässt sich die App nicht mehr aktualisieren, nur neu installieren, und dabei gehen die Daten in der App verloren. Außerdem `android/README.md` (Bauen, Installieren, Aktualisieren) und `android/ABNAHME.md` (Testergebnisse mit Zahlen).

## 10. Abnahme

| Nr. | Test | Bestanden, wenn |
| --- | --- | --- |
| T1 | 20 Pausen à 90 s: 5 mit offener App, 10 gesperrt, 5 in einer anderen App | alle 20 klingeln genau einmal, höchstens 1 s daneben (Soll und Ist loggen) |
| T2 | Doze erzwingen (`adb shell dumpsys battery unplug`, dann `adb shell dumpsys deviceidle force-idle`), drei Pausen à 2 min hintereinander | alle drei pünktlich. Danach `deviceidle unforce` und `battery reset` |
| T3 | App während der Pause aus der Übersicht wischen; zweiter Lauf: Prozess im Debug-Bau hart beenden (etwa `adb shell run-as io.github.waystonecoder.chad kill -9 <pid>`; `am kill` greift bei laufendem Dienst voraussichtlich nicht) | klingelt pünktlich |
| T4 | Strenge Tonregeln: `adb shell cmd audio set-enable-hardening enable`, Pause gesperrt ablaufen lassen, `logcat` und `dumpsys audio` nach `AudioHardening` durchsuchen | Ton hörbar, kein Eintrag für unser Paket. Danach das Handy neu starten und prüfen, dass wieder der Normalzustand gilt. Nicht mit `disable` enden: Das schaltet die Regeln ganz ab und lässt T1 zu leicht bestehen |
| T5 | Musik über Bluetooth-Kopfhörer, Handy gesperrt | Musik wird kurz leiser und läuft weiter; Ton **nur** im Kopfhörer |
| T6 | Handy auf lautlos bzw. „Bitte nicht stören“ | Ton kommt wie heute über die Medienlautstärke; Verhalten von Vibration und Mitteilung notieren |
| T7 | Pause ersetzen, abbrechen, „Weiter“ in der Mitteilung, dann 5 min warten | kein verspäteter Ton, keine übrig gebliebene Mitteilung, kein Wecker mehr in `adb shell dumpsys alarm` |
| T8 | Seite während der Pause neu laden | `ready` nennt die laufende Pause; nach dem Ende steht das Ereignis in `last` |
| T9 | Web-App in der Hülle: verbinden, Einheit starten und verwerfen, Medaille drehen, Karte öffnen, Foto wählen, Zurück-Geste, Tastatur | wie in Chrome |
| T10 | Flugmodus, App beenden, neu öffnen | startet offline mit Plan |
| T11 | Neue Version der Web-App veröffentlicht | kommt in der Hülle ohne Neuinstallation an |
| T12 | **Im Studio, durch den Nutzer:** eine volle Krafteinheit mit Musik und Uhr | jede Pause hat geklingelt. Notieren: vibriert die Uhr beim Start der laufenden Mitteilung, bei den Marken, am Ende? |

T1 bis T4, T7 und T8 so weit wie möglich per ADB und Log selbst fahren. T5, T6 und T12 braucht der Nutzer; dafür genau sagen, was er tun und worauf er achten soll. Nicht bestandene oder nicht geprüfte Tests offen so nennen.

**Zu beobachten:** `setAlarmClock` zeigt ein Weckersymbol in der Statusleiste, eventuell auch die Uhrzeit als nächsten Wecker. Stört das, zuerst berichten, nicht umbauen.

## Nicht bauen

Widgets, Health Connect, Übertragung im Hintergrund, Teilen, eigene Einstellungsseite, Play-Store-Eintrag. Das kommt erst, wenn sich der Timer bewährt hat.

## Umzug auf dem Handy

Die Hülle hat einen eigenen Speicher. Vor dem Wechsel in der alten App unter Einstellungen prüfen, dass dort „Alles übertragen“ steht. Neu einzugeben sind der Token und selbst gewählte Pausenzeiten je Übung. Eine laufende Einheit zieht nicht um. Die alte App erst löschen, wenn T12 bestanden ist.

## 11. Quellen

- [Ton im Hintergrund unter Android 17](https://developer.android.com/about/versions/17/changes/bg-audio) (Dienst nötig, stilles Scheitern, ADB-Befehle)
- [Doze und App Standby](https://developer.android.com/training/monitoring-device-state/doze-standby) (neun Minuten, `setAlarmClock`)
- [Wecker stellen](https://developer.android.com/training/scheduling/alarms) (`USE_EXACT_ALARM`)
- [Typen von Vordergrunddiensten](https://developer.android.com/develop/background-work/services/fgs/service-types) (`specialUse`, Grenze von `shortService`)
- [Live-Updates](https://developer.android.com/develop/ui/views/notifications/live-update)
- [Brücke zwischen Seite und App](https://developer.android.com/develop/ui/views/layout/webapps/native-api-access-jsbridge) (`addWebMessageListener`)
- [Entwicklerprüfung, häufige Fragen](https://developer.android.com/developer-verification/guides/faq) (ADB ausgenommen; kostenloses Konto für bis zu 50 Geräte)
