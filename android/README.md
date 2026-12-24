# Chad für Android

Kleine Hülle um die Web-App `https://waystonecoder.github.io/chad-app/`. Sie zeigt die Seite in einer WebView an und übernimmt eine einzige Aufgabe selbst: den Pausen-Timer, der auch bei gesperrtem Handy pünktlich klingelt.

Neue Versionen der Web-App kommen von allein an. Die Hülle muss nur neu gebaut werden, wenn sich unter `android/` etwas ändert.

- Auftrag, Entscheidungen und Schnittstelle: [BAUAUFTRAG.md](BAUAUFTRAG.md)
- Testergebnisse: [ABNAHME.md](ABNAHME.md)

## Voraussetzungen

- JDK 21
- Android SDK mit Plattform 37 und Platform-Tools (`adb`)
- ein Handy ab Android 13 mit eingeschaltetem USB-Debugging

`android/local.properties` anlegen. Die Datei wird nicht eingecheckt:

```properties
sdk.dir=C\:/Pfad/zum/Android/Sdk
chad.signing=C\:/Pfad/zum/Schluessel/keystore.properties
```

Ohne die Zeile `chad.signing` entsteht ein unsignierter Release-Bau. Der Testbau braucht sie nicht.

## Signaturschlüssel

Schlüssel und Kennwort liegen außerhalb des Repos, im selben Ordner. `keystore.properties` enthält:

```properties
storeFile=chad-release.p12
storePassword=…
keyAlias=chad
```

**Diesen Ordner zusätzlich sichern**, am besten im Passwortmanager oder auf einem anderen Gerät. Android nimmt Aktualisierungen nur mit demselben Schlüssel an. Geht er verloren, muss die App gelöscht und neu installiert werden, und dabei gehen die Daten in der App verloren. Das gilt für beide Dateien: Ohne das Kennwort ist der Schlüssel wertlos.

## Bauen

In PowerShell, im Ordner `android`:

```powershell
$env:JAVA_HOME = 'C:\Pfad\zum\jdk-21'
.\gradlew.bat testDebugUnitTest lintRelease assembleRelease
```

Die App liegt danach unter `app\build\outputs\apk\release\app-release.apk`.

## Installieren und aktualisieren

```powershell
adb install -r app\build\outputs\apk\release\app-release.apk
```

`-r` aktualisiert und behält alle Daten. Vor jeder Aktualisierung in `app/build.gradle.kts` den `versionCode` erhöhen und `versionName` anpassen. Der Name steht in der Web-App unten in den Einstellungen („Android-App 1.0.0“).

Meldet `adb` `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, ist auf dem Handy eine App mit anderer Signatur installiert. **Nicht einfach löschen:** Vorher in der App unter Einstellungen prüfen, dass „Alles übertragen“ steht. Nach der Neuinstallation den Token und selbst gewählte Pausenzeiten neu eingeben. Eine laufende Einheit geht verloren.

Beim ersten Pausenstart fragt die App nach Mitteilungen. Ohne diese Erlaubnis klingelt es trotzdem, aber Restzeit und „Weiter“ fehlen.

## Testen

Der Testbau heißt „Chad Test“, hat den Paketnamen `io.github.waystonecoder.chad.debug` und einen eigenen Speicher. Er steht neben der echten App und berührt deren Daten nicht.

```powershell
.\gradlew.bat installDebug
.\pruefung\pausen.ps1 -Szenario gesperrt -Anzahl 10 -Sek 90
```

`pausen.ps1` startet Pausen über eine Testseite, stellt die Lage her (gesperrt, andere App, weggewischt, Prozess beendet, Doze) und vergleicht Soll und Ist. Die Szenarien stehen oben im Skript. Die Testseite hat Knöpfe für alle Nachrichten der Schnittstelle und steckt nur im Testbau.

Die echte App protokolliert ihre Pausen ebenfalls, nur mit Kennung und Zeiten:

```powershell
adb logcat -s ChadRest
```

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `MainActivity.kt` | WebView, Fotoauswahl, Zurück-Geste, Frage nach Mitteilungen |
| `Site.kt` | welche Adresse in der App bleibt; alles andere öffnet der Browser |
| `Bridge.kt`, `Message.kt` | Nachrichten zwischen Seite und Hülle |
| `Rest.kt` | laufende Pause, gespeichert und ohne Android testbar |
| `RestTimer.kt` | Beginn, Ende und Abbruch; Dienst oder Wecker, der Erste gewinnt |
| `RestService.kt` | Vordergrunddienst während der Pause |
| `Ding.kt` | Ton, Audiofokus, Vibration |
| `Notes.kt` | Mitteilungen und Kanäle |

Der Ton kommt beim Bauen aus `sounds/ding.wav` der Web-App. Es gibt keine zweite Fassung.

## Bekannte Grenzen

- „App beenden erzwingen“ in den Android-Einstellungen löscht auch den Wecker. Beim nächsten Öffnen läuft die Pause weiter.
- Während einer Pause zeigt Android einen Wecker an, weil nur `setAlarmClock` im Stromsparschlaf pünktlich ist.
- Bei „Bitte nicht stören“ kommen Ton und Vibration, die Mitteilung „Pause vorbei“ erscheint aber nicht auf dem Sperrbildschirm.
