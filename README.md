# chad-app

Trainings-App für Chad: Plan laden, Sätze mit Ist-Werten erfassen, an Chad übertragen. Installierbare Web-App ohne Build-Schritt; läuft im Studio auch ohne Netz.

Dieses Repo ist öffentlich und enthält **keine Trainingsdaten**. Die Daten liegen in einem privaten Repo; die App greift mit einem Token darauf zu, der nur auf dem Handy gespeichert ist.

## Stand

Version 0.45.0 (Phase 6, Stufe 1):

- Mitteilungen aufs Handy (Einstellungen → Mitteilungen, einmal einschalten): Dein Tag, sobald die Nacht da ist, Monatsrückblick am 20. als Zwischenstand und am 1. fertig, Medaillen, die allein über die Uhr kamen. Chads Auswertung und neuer Wochenplan sind wählbar und zunächst aus. Antippen öffnet die passende Seite; ist die App offen, kommt keine Mitteilung. Verschickt werden sie von der Action im Daten-Repo als verschlüsselter Web-Push. In der Android-Hülle geht das nicht, weil eine WebView keinen Push-Dienst hat. Der Schalter für das Pausenende ist mit auf die neue Seite gezogen
- Kalender: Ein Tipp wählt den Tag, darunter stehen Nacht, Einheiten mit Karte und Chads Auswertung, Geplantes und der Monatsrückblick; jede Zeile führt hinein. Hohle Punkte sind geplante Einheiten. Die Zahlen über dem Kalender öffnen den Monat einer Sportart: Summen, ein Balken je Einheit und die Liste; ist der Monat vorbei, dazu Vergleich mit dem Vormonat, Highlights, Erkenntnisse und bei Kraft die Veränderung je Übung. Einheiten von vor der App zeigen ihre Sätze. Die Auswertung kommt aus dem Daten-Repo (`msp`)
- Dein Tag: Nach dem Check-in öffnet sich die Tagesseite, danach steht sie als Karte auf der Startseite. Schlaf, Puls und HRV gegen den üblichen Bereich mit den Nächten davor, was dahintersteckt (nur bei Anlass, höchstens drei Funde), Empfehlung für heute und Ausblick auf morgen. Vor dem Check-in bleibt sie bis mittags zu. Vergangene Tage über die Pfeile, durch Wischen oder im Kalender (violetter Punkt: ungewöhnliche Nacht); „Verläufe“ führt zu den Insights. Messwerte und Funde kommen aus dem Daten-Repo (`day`), die Empfehlung rechnet die App aus Plan und Check-in
- Check-in mit Fragen je Anlass: Täglich nur noch Energie und Muskelkater, der Schlaf kommt von der Uhr. Dazu fragt die App, was an dem Tag passt: Erholung am ersten und zweiten Tag nach Legs, langen und harten Einheiten, die nächste Woche am Sonntag, laufende Tests von Dienstag bis Freitag. Nach dem Senden steht da, was das für heute heißt („Heute leichter“ bei Readiness unter 65 oder „Noch platt“ vor einer harten Einheit), und erst dann die Nacht gegen den üblichen Bereich; nach einer sehr auffälligen Nacht folgt „Was war gestern?“ (Alkohol, Stress, kränklich). Ergebnisse in Insights unter „Deine Tests“. Fragen und Auswertung kommen aus dem Daten-Repo (`ask`)
- Monatsrückblicke bleiben: Im Kalender steht unter jedem Monat ab Oktober 2026 sein Rückblick, wischen oder die Knöpfe oben blättern zwischen den Monaten. Auf der Startseite steht der fertige Monat nur vom 1. bis 4. oder bis er einmal offen war, danach trägt die Kachel im Kalender „neu“, bis sie geöffnet wird. Unter Fortschritt steht keine Monatskachel mehr. Der Rückblick zeigt jetzt auch die Schlafzeiten des Monats. Das Daten-Repo schreibt fertige Monate nach 14 Tagen fest (`data/months/`)
- Monatsrückblick (Fortschritt → Rückblick, vom 1. bis 14. auch auf der Startseite, bis er einmal offen war): Kalenderblatt, Highlights und fünf Fragen (Plan realistisch, stärker geworden, welcher Muskel kam zu kurz, reicht die Ausdauer, wie weit trägt der lange Lauf), jede mit Bild und einem Satz für den nächsten Monat; dazu eine Zeile Schlaf und die Ziele des Folgemonats. Ab dem 20. steht der laufende Monat als Zwischenstand da. Zahlen und Sätze rechnet das Daten-Repo (`scripts/month_review.py`, `mon` in `data/app.json`)
- Insights (Fortschritt, ganz oben): Schlafzeiten je Nacht, Puls im Schlaf und HRV gegen den eigenen Bereich (4 Wochen, 3 Monate, 1 Jahr), Belastung je Woche gegen die üblichen Wochen, Anteil lockerer Ausdauer, Einschlafzeit gegen Schlafdauer und was die Nacht beeinflusst, mit Unsicherheit statt Note. Oben steht Chads kurze Einordnung. Alles rechnet das Daten-Repo (`scripts/insights.py`, `ins` in `data/app.json`), die App zeichnet nur
- Nachtwerte von der Uhr: Der Check-in übernimmt die Schlafdauer der letzten Nacht (änderbar im Ergebnis). Eine Karte auf der Startseite erscheint nur, wenn drei Nächte hintereinander deutlich neben der eigenen Basis lagen (Puls im Schlaf höher und HRV niedriger); sie fragt „Wie geht es dir?“ und führt zu „Heute leichter“ oder „Krank“. Regel und Werte rechnet das Daten-Repo (`scripts/night_check.py`, `night` in `data/app.json`)
- Beim Öffnen stößt die App den Abruf im Daten-Repo an (`repository_dispatch`, `refresh`): morgens, solange die letzte Nacht fehlt, sonst höchstens alle drei Stunden. Neue Läufe und Fahrten von Garmin kommen damit auch dann an, wenn GitHub den Zeitplan auslässt
- Pause läuft weiter, wenn man einen offenen Satz antippt: Der Satz geht nur auf, die Restzeit steht oben und führt zurück zum Ring. Erst wer den Satz abhakt, beginnt eine neue Pause. Eingaben während der Pause gelten als Vorbereitung und verkürzen die nächste Pause nicht. Eine Zahl, die man gerade eintippt, bleibt stehen, auch wenn die Pause abläuft oder die Wiederholungszahl erscheint
- Vibration abschaltbar (Einstellungen, unter dem Ton): gilt für Pausenende, Halteübungen, Abschluss und Medaillen, auch in der Android-Hülle; ohne die Hülle kommt die Mitteilung am Pausenende dann still
- Vorbereitet für die Android-Hülle (`android/`): Läuft die App darin, stellt die Hülle den Wecker für die Pause und macht Ton, Vibration und Mitteilung; „Weiter“ in der Mitteilung beendet die Pause. Bleibt die Hülle stumm, klingelt die App selbst. Im Browser ändert sich nichts
- Körperkarte mit zweiter Ansicht „Erholung“ (Fortschritt → Kraft): kräftiges Orange braucht noch über einen Tag, helles unter einem, Grün ist frisch, Blau kam zwei Wochen lang zu kurz. Ein Tipp auf den Muskel nennt, wann er etwa frisch ist und woher die Last kam; Läufe und Radfahrten zählen für die Beine mit. Eine Schätzung, nur zur Anzeige. Beginn und Ende je Muskel rechnet das Repo (`scripts/recovery.py`), den Stand die App aus der Uhrzeit, auch ohne Netz
- Gesamt (Fortschritt, ganz oben): die letzten zwölf Monate in vier Bildern. Trainingstage als Heatmap (je heller, desto härter; ein Tipp öffnet den Tag), Kraft-Index, Laufform und Ausdauerstunden über derselben Monatsachse (ein Tipp wählt den Monat für alle drei), Arbeitssätze je Muskel und Monat gegen das Ziel, alle Strecken übereinander auf der eigenen Karte. Erklärungen stehen hinter dem Info-Knopf. Die Zahlen rechnet das Repo (`scripts/overall.py`, `all` in `data/app.json`), die Strecken kommen erst beim Öffnen aus `data/routes.json` und bleiben am Gerät
- Rückkehr nach einer Kraftpause ab 8 Tagen: Am Tag der ersten Krafteinheit steht oben „Wiedereinstieg“ (Antippen zeigt, wo die erste Einheit nach früheren Pausen lag). Hat Chad die Einheit nicht schon als Wiedereinstieg geplant, ist der letzte Satz je Übung optional. Der Abschluss sagt „Wieder da!“ und zeigt den Rückweg je Übung: e1RM gegen den Stand vor der Pause. Auf der Startseite bleibt „Rückweg“ stehen, bis alle Übungen bei 97 % sind, höchstens 28 Tage. Schwellen und Bänder rechnet das Repo (`scripts/comeback.py`)
- Trainingswochen statt „Tage in Folge“: Die Flamme oben rechts zählt Wochen mit mindestens drei Krafteinheiten. Urlaub und Krankheit pausieren die Serie, ein Joker je Quartal überbrückt eine schwache Woche. Reißt sie, steht dort „x/y Wochen“ statt einer Null. Antippen zeigt die letzten zwölf Wochen; Regel und Joker rechnet das Repo (`scripts/build_goals.py`)
- Schwer und leicht getrennt: Endet der geplante Korridor bei höchstens 8 Wdh., heißt die Übung „schwer“, sonst „leicht“. Vergleichswerte im Satz (↺), Verlauf, Trend und die Grafik nach der Einheit nehmen die letzte Einheit im selben Bereich (höchstens zwölf Wochen alt). Kennzeichen an Einheit und Übung; die Übungsseite zeigt „Zuletzt schwer“ und „Zuletzt leicht“, ein Tipp darauf filtert den Graphen. Ausweichübungen starten mit der Last aus demselben Bereich, sonst aus dem e1RM; bei weiten Korridoren (8–15) ist die Vorgabe im ersten Satz die letzte Leistung plus eins statt der oberen Grenze
- Krafteinheit als Grafik: „Soll und Ist“ mit vier Ringen (Sätze, Last, Wiederholungen, RIR) und der Dauer; je Übung ein Bild der Sätze (Punkt = Satz, Zahl = Wiederholungen, grünes Band = Ziel, Farbe = Anstrengung nach RIR: blau leichter, grün im Ziel, gelb härter, rot am Limit; grauer Punkt = derselbe Satz vom letzten Mal), dazu e1RM gegen das letzte Mal mit kleinem Verlauf, Minuten und geschätzte Pause. Tipp auf einen Satz ändert ihn, die Fußzeile klappt Aufwärmsätze und Notiz auf. Darunter die harten Sätze je Muskel: Beitrag der Einheit, Rest der Woche, Wochenziel. Der Textabsatz „Soll/Ist“ im Feedback entfällt. Neu im Export: geplante Pause und Minuten je Übung, ausgelassene Übungen, bewusst gekürzte Sätze
- Auswertung von Lauf und Rad aus der Aufzeichnung der Uhr: Eine Wahl (Puls, Pace, Kadenz; Rad: Puls, Leistung, Tempo) färbt Karte und Kurve zugleich; mit dem Finger über die Kurve wandert die Marke auf der Karte mit. Farben nach der Vorgabe des Tages (unter dem Ziel blau, im Ziel grün, darüber gelb, über der Grenze rot), ohne Vorgabe nach Zonen. Dazu die Zeit je Bereich, Soll und Ist als Zielbänder, Kilometer bzw. Viertel gegen den Schnitt, Drift (nur bei langen, gleichmäßigen Einheiten) und die Pace bei Puls 138. Der Textabsatz „Soll/Ist“ im Feedback entfällt dann. Kopfzeile: Mit Aufzeichnung gelten deren Dauer und Distanz
- Laufform: Fortschritt → Lauf öffnet mit „Form“: Pace bei Puls 138 je Lauf, Schnitt über sechs Wochen und darunter „schneller“, „gleich“ oder „langsamer“ gegen die sechs Wochen davor. Das Urteil ändert sich erst, wenn der Unterschied größer ist als die Streuung der Läufe. Nach einem 30-min-Lauftest steht dort und beim Ziel „Halbmarathon“ eine Zeitspanne (Faustformel, zwölf Wochen gültig), dazu der längste Lauf; die Einheit selbst zeigt den besten 30-Minuten-Block
- Route von Lauf und Rad: In der erledigten Einheit steht die Strecke auf einer eigenen, schlichten Karte (dunkel, nur Wasser, Grün, Straßen, Wege und wenige Ortsnamen); ein Tipp öffnet sie groß zum Verschieben und Zoomen. Auf Kacheln und Zeilen (Startseite, Kalender, Fortschritt → Letzte Einheiten) steht die Route als kleine Linie. Die Spur kommt aus der FIT-Datei (Daten-Repo, `data/tracks/`). Die Karte für Hamburg und Umgebung liegt in diesem Repo (`map/`) und bleibt nach dem ersten Laden am Gerät; nur für Strecken außerhalb der Region holt die App Kacheln von OpenStreetMap, abgedunkelt
- Zielbezug: Vorschau, Einheiten-Blatt, Abschluss und Detailseite zeigen, auf welchen Meilenstein eine Einheit einzahlt (heller Bogen = heute möglich, der Ring wächst nach der Einheit) und wo die Woche steht. Zuordnung: Satz-Ziele über die Übung, lange Läufe und Ausfahrten über die Distanz, sonst Stunden und Einheiten. Etappen für Monat und Woche kommen aus dem Repo (`stages`, `week` in `cockpit/goals`)
- Medaillen: jeder Meilenstein ist eine Medaille aus Metall und Emaille (`medal.js`, WebGL2 ohne Bibliothek, ohne WebGL2 ein flaches Bild). Sammlung unter Fortschritt, antippen öffnet sie groß zum Drehen und Wenden. Oben das Verdiente, darunter je Reihe nur die nächste Stufe
- Medaillen für Summen (`sets` in `cockpit/goals`, Quelle `plans/medaillen.md` im Daten-Repo): Gesamt in Kupfer (Krafteinheiten, bewegte Last, Bankdrücken, Laufen Hamburg → Rom, Rad Hamburg → Kapstadt), Jahr in Silber (Lauf- und Radkilometer), letzte Stufe in Gold. Kein Datum, kein Planungsziel. Die Reisen zeigen Strecke und Standort auf einer eigenen Karte (`land.json`, Umrisse aus Natural Earth, gebaut mit `tools/build_land.mjs`)
- Feier in vier Stufen: Einheit (Ring wächst), Woche voll (Flamme), Etappe (Ring schließt sich, daraus dreht sich die Medaille heran), Hauptziel (goldene Medaille mit dem ganzen Weg). Etappen aus Garmin-Importen feiert die App beim nächsten Öffnen. Bei reduzierter Bewegung steht das Endbild sofort
- Jahresrückblick: acht Seiten zum Tippen oder Wischen (jeder Tag als Punkt, bewegte Last, stärker geworden, Rad, Lauf, Regelmäßigkeit, Wochentag und häufigste Übungen, Ziele fürs nächste Jahr). Auf der Startseite vom 15. Dezember bis Ende Januar, bis er einmal offen war, danach unter Fortschritt; ab dem 1. Januar einmal in der fertigen Fassung. Die Zahlen rechnet das Repo (`scripts/year_review.py`, `year` in `data/app.json`)
- Neues Rep-Ziel: Weicht der Wiederholungsbereich vom letzten Mal im selben Bereich (schwer oder leicht) ab, steht er in der Pause und vor dem ersten Arbeitssatz groß da, daneben „zuletzt 6–8“. Eine alte Zahl außerhalb des Ziels steht nicht mehr am Wiederholungsfeld
- Einheit von Garmin ohne Angaben aus der App: Die Kachel fragt „Wie hart?“; Minuten und Kilometer stehen schon fest, es fehlen nur Härte, Beschwerden und Schuh (die letzten sieben Tage)
- Plus und Minus überspringen Gewichte, die es am Gerät nicht gibt (`data/load_steps.csv` im Daten-Repo)
- Ausrüstung: Beim Abhaken von Lauf und Rad das Paar Schuhe bzw. Rad und Bedingung (trocken, nass, Rolle) wählen. Unter Fortschritt → Ausrüstung stehen Kilometer je Paar, Rotation der letzten Läufe und der Verschleiß am Rad (Wachs, Kette, Reifen, Bremsbeläge) mit Wartungseinträgen; die App nennt das nächste Wachsen (Flüssig- oder Heißwachs) und die Kilometer bis dahin. Statt der Zeichnung geht ein eigenes, freigestelltes Foto. Die Startseite meldet nur, was fällig ist. Stammdaten und Grenzwerte liest die App aus dem Daten-Repo
- Eine gestrichene oder ausgefallene Einheit aus einer vergangenen Woche wird nicht mehr jeden Tag als „heute“ angeboten
- Übertrag auf die nächste Übung derselben Hauptmuskelgruppe: Lagen die Arbeitssätze mehr als 1 RIR unter dem Ziel (oder musste die Last gesenkt werden), startet die Folgeübung eine Stufe tiefer (etwa −5 %); nach oben nur ein Hinweis mit „eine Stufe mehr?“. Der Hinweis steht am ersten Arbeitssatz, ein Tipp stellt die Planlast wieder her. Im Export steht `carry` an der Übung
- Zeitblatt mit Uhrzeit: zweite Steuerung „Fertig bis“ (±5 min oder Uhrzeit eintippen, z. B. 1745), und jede Kürzungsstufe zeigt neben der Dauer die Uhrzeit, zu der sie endet
- Zeit im Blick: Beim Start fragt die App, ob die geplante Zeit heute passt. Die Uhr oben rechts zeigt Minuten/Budget und, wenn es nicht reicht, den Überhang; ein Tipp öffnet das Zeitblatt. Dort lässt sich das Budget ändern und in Stufen kürzen (ohne Add-on · letzter Satz der Nebenübungen optional · zwei Sätze je Übung), jeweils mit der voraussichtlichen Dauer. Gekürzte Sätze sind nur „optional“: gepunktet, weiter machbar, zählen aber nicht mehr mit. Reicht die Zeit unterwegs nicht mehr, meldet die App es einmal je Stufe. Im Export steht `time` (Plan, Budget, Stufe)
- Verschieben auf einen belegten Tag: neben „Tauschen“ gibt es „Mit verschieben“; die Einheit dort rückt einen Tag in dieselbe Richtung weiter (und was ihr im Weg steht, ebenfalls)
- Körperzeichnung (`body/`): anatomische Figur vorn und hinten für „Beschwerde melden“ und die Körperkarte unter „Kraft“. Antippen zoomt zur Region, die genaue Stelle lässt sich dort als Punkt wählen. Zeichnung und Muskelflächen nach js-rich-body-highlighter (MIT, `body/LICENSE.txt`)
- „Nicht fit?“ auf der Startseite: müde (heute letzter Satz je Übung optional, Hartes locker), krank (Einheiten absagen nach Bestätigung, bei Fieber sofort) und volle Woche (Rest auf Plan B). „Wieder fit“ holt Einheiten zurück; die erste Krafteinheit danach startet mit zwei Sätzen je Übung. Alles lässt sich zurücknehmen und wirkt auch ohne Netz
- Beschwerden: Melden mit Körperkarte, genauer Stelle, Stärke, Art, Auslöser und Warnzeichen (Startseite, Check-in, Abschluss, Notiz einer Übung, Befinden). Gefragt wird nur nach gemeldeten Beschwerden und nur bei Anlass: nach Einheiten, die die Stelle belasten, und am Morgen danach; aktive einmal am Tag. Den Status (aktiv, beobachten, ruht) rechnet das Daten-Repo, die App legt nur eigene, noch nicht übertragene Angaben darüber
- Check-in: Wurde heute schon einer gesendet, stehen die Werte wieder da und lassen sich ändern und neu senden; die Kachel auf der Startseite zeigt dann einen Haken
- Die Pause läuft weiter, wenn man nach dem letzten Satz schon die nächste Übung öffnet und dort einen Satz antippt (Pausenzeit steht dann oben im Editor). Nach „Besetzt“ gilt die Sekunden-Vorgabe einer Halteübung nicht mehr für die Ersatzübung
- Stoppuhr für Halteübungen (Plank, Side Plank und alles, was der Plan in Sekunden angibt, etwa `2 × 30–40 s`): Start per Tipp, 3 Sekunden Vorlauf, der Ring zählt hoch (grau bis zum Ziel, grün im Zielbereich, gelb darüber) und meldet die untere und die obere Grenze mit Ton und Vibration; Tipp auf den Ring stoppt und trägt die Sekunden ein. Bei „/Seite“ zwei Durchgänge, die zweite Seite richtet sich nach der ersten. Die Sekunden stehen wie bisher in `reps`, die Satznotiz sagt „Sekunden statt Wdh.: …“. Bei Übungen ohne Last lässt sich am Etikett zwischen Wdh. und Sek. umschalten; die Wahl bleibt auf dem Gerät
- Pause einstellen bei selbst hinzugefügten Übungen und in freien Einheiten: Knopf mit der Pausenzeit in der Werkzeugzeile; die Wahl gilt sofort, auch für die laufende Pause, und bleibt für die Übung auf dem Gerät gemerkt
- Seiten wischen: auf der Startseite tageweise (auch über die Wochengrenze), in der Einheit zwischen den Übungen, im Kalender monatsweise; die Geste gilt auf der ganzen Fläche und federt am Rand zurück
- Bewegung mit System: Puls bei Erfolg (Satz, Übung, Speichern), Kacheln wachsen in ihre Seite (View Transitions), Icons blenden mit Unschärfe über, Wischen federt am Rand zurück, Inhalte decken sich mit Maske auf; Blätter lassen sich am Griff herunterziehen. Abschaltbar in den Einstellungen, aus bei „Bewegung reduzieren“
- Ziele (Fortschritt → Ziele): Monatsringe für Kraft, Läufe und Rad; je Weg eine Karte mit Ring, nächstem Meilenstein und Balken; im Weg der Graph Ist gegen Soll-Linie und die Leiter der Meilensteine mit Haken. Die Daten rechnet das Repo (`cockpit/goals` aus `plans/ziele-<Jahr>.md`), Haken entstehen aus dem Log
- Plus und Minus beim Gewicht folgen den echten Stufen der Übung (aus dem Log gelernt: Raster je Gerät plus schon benutzte Zwischengewichte), ebenso die automatische Anpassung der Folgesätze
- Gerät je Übung (Langhantel, SZ-Stange, Scheiben je Seite, Kurzhanteln, Steckgewichte, Körpergewicht): die App fragt einmal und merkt es sich im Repo (`data/exercises.csv`, Spalte `equipment`); den Scheibenplan gibt es nur bei Scheiben
- Scheibenplan vom Aufwärmen zur Arbeitslast: große Scheiben innen und möglichst drauf lassen, gewechselt wird außen; Aufwärmlasten dürfen dafür leicht abweichen und lassen sich übernehmen
- In der Einheit nach links und rechts wischen, um durch die Übungen zu blättern; eine laufende Pause bleibt oben als kleine Anzeige stehen, Tipp führt zurück
- Vorgeplante Krafteinheiten der Woche (`strength_plans`): an jedem Kraft-Tag die Kachel mit den Übungen, Vorschau und Start auch vorab mit Rückfrage; Stand „Vorplan“ oder „neu“ als Chip, was sich geändert hat in den Hinweisen
- Einheiten verschieben, tauschen oder für die Woche streichen (im Blatt der Einheit und in der Vorschau), mit Hinweisen nach den Regeln zur Wochenverteilung; die App zeigt die Änderung sofort, das Repo übernimmt sie in den Wochenplan
- Zahl der Kraft- und Laufeinheiten je Woche wünschen (Tipp auf die Wochenzeile); geplant wird von Chad

- Fortschritt (früher Verlauf): Einstieg über Kraft, Lauf und Rad; neue Bestwerte der letzten 30 Tage
- Kraft: Sätze je Muskel gegen den Zielbereich, Muskelgruppen als Kacheln mit Symbol, Übungen mit Mini-Graph
- Übung: Graph für e1RM, Höchstlast oder Volumen; Bestwerte (e1RM, schwerster Satz, bester Satz, beste Einheit) und Bestwerte je Wiederholungszahl 1–12
- Lauf und Rad: Wochenumfang, Verlauf je Einheit (Pace, Puls, Distanz bzw. Leistung, Puls, Dauer), Bestwerte, Zonenverteilung, letzte Einheiten

- Heute: Wochenleiste mit Haken je Einheit; wischen oder Pfeile blättern zur vorigen und nächsten Woche; ein Tag antippen zeigt seine Einheiten in den großen Kacheln
- Ausdauereinheit als Blatt mit Zielkarten (Distanz, Puls, Dauer, Leistung), Grenzen, Hinweisen und den letzten drei Einheiten
- Schutz vor doppelten Einheiten: kein Start bei abgeschlossenem Plan oder laufender Einheit, Rückfrage bei einem Plan für einen späteren Tag, laufende Einheit verwerfen, freie Einheit ohne Satz zählt nicht, erledigte Einheit löschen
- nächste Krafteinheit, „Als Nächstes“, Check-in, freie Einheit
- Erledigt: abgeschlossene Einheiten sind grün umrandet und abgehakt, lassen sich nicht neu starten, aber ansehen und korrigieren (Sätze, Härte, Minuten, Beschwerden, Notiz)
- Abhaken: Ausdauer und andere Aktivitäten ohne Aufzeichnung als erledigt melden; die FIT-Datei kann später folgen
- Abschluss in zwei Schritten (Härte, Umfang und Notiz); der Schritt „Beschwerden“ kommt nur dazu, wenn es etwas nachzufragen gibt
- Abschlussbild mit Highlights, wenn es einen Anlass gibt: Bestwerte, längster oder schnellster Lauf, höchste Last, Trainingswoche voll, Plan komplett
- Plan und Verlauf aktualisieren sich von selbst (beim Öffnen und nach dem Hochladen)
- Vorschau: Einheit ansehen, ohne sie zu starten
- Einheit: ein Satz im Fokus mit Plus und Minus für kg, Wiederholungen und RIR; Supersätze im Wechsel; Zeitstempel je Satz
- Folgesätze passen sich an: Last und Vorgabe richten sich nach dem letzten Satz (Regel aus `rules/strength.md` VI.1)
- Wiederholungen: erst der Zielbereich, nach 15 Sekunden die vorbelegte Zahl
- Pausen-Ring mit einem weichen Ton am Ende und Mitteilungen bei 10 Sekunden und von 5 abwärts; auch nach Aufwärmsätzen
- „Besetzt“: später machen oder auf eine Ausweichübung wechseln
- Verlauf: Übungen nach Muskelgruppen und Bereich im Studio, Mini-Graph und Trend; e1RM-Graph, Antippen zeigt die Sätze des Tages
- Kalender mit Symbolen je Sportart

Noch nicht enthalten: Wochenplaner zum Umplanen, Ausdauer-Aufzeichnung (bleibt bei Garmin).

Grenze: Ton und Mitteilung hängen davon ab, dass Android die App im Hintergrund weiterlaufen lässt. Eine Web-App kann keinen System-Wecker stellen; das übernimmt die Android-Hülle, sobald sie gebaut ist.

Gestaltungsregel: ein Thema je Bildschirm, Symbole und Kreise statt Text, keine Rohdaten; Details nur auf Antippen.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | die App |
| `medal.js` | zeichnet die Medaillen |
| `land.json` | Küsten und Grenzen für die Reisekarten (Natural Earth, gemeinfrei) |
| `sw.js` | Offline-Hülle: App-Dateien aus dem Cache; zeigt Mitteilungen an und öffnet das Ziel |
| `manifest.webmanifest`, `icons/` | Installation auf dem Startbildschirm |
| `android/BAUAUFTRAG.md` | Auftrag für eine Android-Hülle mit zuverlässigem Pausen-Timer (noch nicht gebaut) |
| `map/` | Kartendaten für Hamburg und Umgebung (53,10–53,85° N, 9,40–10,85° O) als eigene Kacheln in zwei Stufen, dazu Ortsnamen. © OpenStreetMap-Mitwirkende, ODbL (`map/LICENSE.txt`) |
| `tools/build_basemap.py`, `.github/workflows/basemap.yml` | bauen `map/` aus den OSM-Auszügen von Geofabrik neu: Actions → „Karte bauen“ → Run workflow. Alle paar Monate reicht; die Region steht als `BBOX` im Skript |
| `vendor/leaflet/` | Leaflet 1.9.4 (BSD-2-Clause) für die Kartenansicht; wird erst geladen, wenn eine Karte aufgeht |

Das Datenformat steht im Daten-Repo unter `docs/app-format.md`.

Die Inhaltsrichtlinie in `index.html` erlaubt Abrufe nur von der eigenen Adresse (Kartendaten) und von `api.github.com` (Daten-Repo), Bilder zusätzlich von `tile.openstreetmap.org` (Karte außerhalb der Region).

## Veröffentlichen

GitHub Pages: Settings → Pages → „Deploy from a branch“ → `main`, Ordner `/ (root)`. Danach liegt die App unter `https://<konto>.github.io/chad-app/`.

## Lokal ansehen

```
python3 -m http.server 8765
```

Dann `http://localhost:8765/` öffnen.
