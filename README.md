# BodyCoach 26

Mobile Trainings-PWA in deutscher Sprache. Statische Dateien über HTTPS im Projektverzeichnis ausliefern, z. B. GitHub Pages vom Root des Hauptbranches. Keine Laufzeitpakete, Konten oder Analyse-Skripte.

## Verwendung

In Safari öffnen, Teilen → Zum Home-Bildschirm wählen und die installierte App online öffnen, bis „Offline-Version bereit“ erscheint. Nach einem Update alle alten Fenster schließen und die App erneut online öffnen. Bei Änderungen am App-Code die Cache-Version in sw.js erhöhen und die alte Version bei der Aktivierung entfernen.

Der erste Aufruf startet 182 lokale Kalendertage. Montag, Mittwoch und Freitag sind Krafttage mit ausdrücklicher Freigabe, sonst leichte Bewegung. Dienstag und Samstag sind Bewegungstage. Donnerstag und Sonntag sind Ruhetage. Die Freigabe wird bei jedem Laden neu abgefragt. Bei Beschwerden entfällt die Einheit. Jede schmerzhafte Bewegung sofort abbrechen. Die App kann Schmerzen, Technik und medizinische Eignung nicht beurteilen.

Der Katalog enthält zwölf stumme, lokal gespeicherte Filmausschnitte. Sie zeigen echte Demonstrationen. Alle Quellen sind unten einzeln aufgeführt.

Die letzte Bewertung derselben Trainingsart bestimmt die nächste Dauer. 1–4 erhöht die Basiszeit um zwei Sekunden, 5–7 hält sie konstant, 8–10 reduziert sie um drei Sekunden. Grenzen sind 15 bis 40 Sekunden und höchstens 20 plus Programmwoche. Am Bewegungstag dauern die erste und letzte Station jeweils zwei Basiszeiten. Jeder Krafttag kombiniert vier Kraftstationen zwischen Aufwärmen und Abschluss. Ab Woche drei kommt nach mindestens vier Krafteinheiten eine zweite Runde hinzu, wenn beide letzten Kraftbewertungen höchstens 7 waren. Zeiten in der Übersicht enthalten 60 Sekunden Pause pro Wechsel. Vor jeder Übung laufen drei zusätzliche Sekunden Vorbereitung. Erst danach beginnt die volle Übungszeit. Die anschließende Wartezeit ist offen. Die Bewertung beendet und speichert die Einheit, Abbruch verwirft sie.

## Morgenmobilität und Vorschau

Die Morgenroutine ist täglich auch an regulären Ruhetagen verfügbar. Fünf Übungen mit je drei Sekunden Vorbereitung und 57 Sekunden Mobilität ergeben fünf Minuten. Der Modus läuft ohne Ton, Sprachsteuerung, Belastungsbewertung oder Eintrag in die reguläre Trainingsprogression. Bei angegebenen Beschwerden bleibt der Start gesperrt.

Der Link mit dem Fragment #morgen öffnet den Morgenbereich. Auf dem iPhone eine persönliche Automation für den Fokus „Schlafen“ beim Deaktivieren anlegen. Den bereitgestellten Kurzbefehl ausführen oder die URL mit „URLs öffnen“ öffnen. Die Starttaste beginnt den Ablauf, sobald die Person bereit ist. Die Automation hat keine feste Uhrzeit.

Die Vorschau verwendet die 182 lokalen Kalendertage ab Programmstart. Sie zeigt für jede der 26 Wochen den Plan aller sieben Tage mit der aktuellen Freigabe und dem aktuellen Belastungsstand.

## Safari und Datenschutz

- Die App pausiert beim Wechsel in den Hintergrund. Für kontinuierliche Timer den Bildschirm aktiv lassen. Die männliche deutsche Trainerstimme ist lokal mit Piper und dem [Thorsten-high-Modell](https://huggingface.co/rhasspy/piper-voices/blob/main/de/de_DE/thorsten/high/MODEL_CARD) erzeugt und als MP3 offline verfügbar. „Trainerstimme anhören“ spielt eine Vorschau. Wenn die Audiowiedergabe nicht verfügbar ist, versucht die App eine deutsche Systemstimme.
- Die freiwillige [Spracherkennung](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) kann Ton an den Browserdienst senden und Internet benötigen. Die App fordert keine eigenen Audiostreams an. Sie beginnt die Erkennung erst nach einer Ansage im Warte- oder Bewertungszustand und wartet vor dem Übungswechsel auf das Ende des Dienstes. Bei ausbleibender Bestätigung neu laden. Die tatsächliche Mikrofonanzeige muss am Gerät geprüft werden. Bei verweigerter Berechtigung, Stille oder fehlendem Sprachdienst die Schaltflächen verwenden.
- Kalenderdatei einmal laden und in einen Kalender mit Hinweisen importieren. Falls Safari nur eine Vorschau zeigt, Datei auf einem Mac in Kalender importieren und den gewünschten synchronisierten Kalender wählen. Zwei Ereignisse prüfen, tägliche Serie ab dem nächsten lokalen Termin um 18:45 Uhr und Auswertung sechs Kalendermonate nach Start. Kalender und Fokus bestimmen die Zustellung. Termine bei Neustart separat entfernen. Die Auswertung erscheint ab dem Stichtag in der App. Kalenderimport vermeidet einen eigenen [Web-Push-Dienst](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
- Verlauf und Messungen liegen unverschlüsselt im lokalen Browser-Speicher unter bodycoach-v1. Der Schlüssel übernimmt Daten des Prototyps. Safari und Home-Bildschirm können getrennte Speicher haben. Browserbereinigung oder Speicherverdrängung kann Daten entfernen. Alle Skripte derselben Origin können auf den Speicher zugreifen. Für reale Gesundheitsdaten eine isolierte Origin verwenden. Der Hostinganbieter erhält übliche Webanfragen. Die App überträgt keine Messwerte.
- Ein Kalenderexport enthält Termine ohne Messwerte. Die Geräteeinstellungen bestimmen, ob sie synchronisiert werden.

## Prüfung des Ausgangsstands bf6a7b4

Geprüft wurden index.html einschließlich Styles und Skript, sw.js, manifest.json, icon.svg und README.md. Die Startsperre war bei Beschwerden gewollt, ihr Grund am Button schwer erkennbar. Weitere Befunde waren fehlende Ruhetage, ungebundene verzögerte Sprachaufrufe, mögliche Überlappung beim Mikrofonende, unzureichende Rückmeldung bei Speicherfehlern, fehlende Verlaufsansicht und Kalenderfunktion, identische Platzhalterbewegungen und zu breit gefasstes Caching gleicher Origin. Der neue Worker erlaubt nur die App-Dateien. Die CSP beschränkt Ressourcen auf die eigene Origin. Fehlerhafte lokale Daten werden nicht automatisch überschrieben.

## Reproduzierbare Tests

Node.js 22 oder neuer. Im Projektverzeichnis ausführen.

```sh
node --test test.mjs
npm install --prefix .test-tools --no-save playwright@1.58.2
.test-tools/node_modules/.bin/playwright install chromium
node browser-test.mjs
```

Alternativ CHROMIUM_PATH auf eine vorhandene Chromium-Datei setzen. Das Browserprogramm startet einen temporären lokalen HTTP-Server und ein leeres Profil. Alle Testwerte sind synthetisch. Die Testwerkzeuge gehören nicht zur PWA.

| Prüfung | Beobachtung |
| --- | --- |
| Node.js 26 | 4 Tests bestanden, u. a. 182 Tage, Grenzen, Progression, Altformat, Sprachwerte, Kalender |
| Chromium, 375 × 740, Touch | Durchlauf bestanden, Startblockade, Timer, Pause, Weiter, eine Erinnerung, Bewertung, Offline-Neustart, Hintergrundwechsel, Speicherfehler |
| Sicherheitsregression | Keine fremden HTTP-Anfragen im Test, beschädigter Speicher blieb erhalten, keine ungefangenen Seitenfehler |
| macOS WKWebView, flüchtiges Profil | Separater Kurztest mit Startblockade, Start, automatischer Pause im unsichtbaren Fenster, Fortsetzen, Pause und Ende bestanden |

Uhr und Sprachschnittstellen im Chromium-Test sind simuliert. Kein Penetrationstest oder Nachweis der iPhone-Kompatibilität. Auf einem echten iPhone noch Installation und Flugmodus, Ansagen, Erlauben und Ablehnen der Spracherkennung, Mikrofonindikator bei jedem Wechsel, Sperrbildschirm, Kalenderimport und Alarmzustellung prüfen.
## Filmquellen

Stumme Ausschnitte aus den folgenden bei DVIDS als Public Domain gekennzeichneten Demonstrationen. Für die App wurden sie gekürzt, skaliert und teilweise zugeschnitten. Die Quellenangaben dienen der Zuordnung. Es besteht keine Verbindung der App zu den gezeigten Organisationen.

- [Kniebeuge – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/517502/body-weight-squat)
- [Liegestütz – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/590723/follow-me-fitness-normal-base-push-up)
- [Ausfallschritte – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/551862/walking-lunge)
- [Gesäßbrücke – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/757660/one-minute-glute-bridge-challenge)
- [Unterarmstütz – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/825280/forearm-plank)
- [Seitstütz – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/640254/side-plank)
- [Fersen- und Zehenheben – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/551384/heel-toe-raises)
- [Armkreisen – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/551356/arm-circles)
- [Beckenkreisen – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/551844/trunk-circles)
- [Rumpfdrehung – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/551848/trunk-twists)
- [Knie zur Brust – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/551850/walking-knee-hug)
- [Oberschenkelvorderseite dehnen – Originalfilm und Urheberangabe](https://www.dvidshub.net/video/551863/walking-quad-stretch)
