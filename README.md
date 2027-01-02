# Trainingsbuch für Home Assistant

Trainingstagebuch fürs Fitnessstudio und für zuhause, als eigene Seite in der Seitenleiste von Home Assistant.

- 1.015 Übungen auf Deutsch, 873 davon mit Bildern, filterbar nach Muskel und Gerät
- 27 fertige Trainingspläne mit 53 Trainingstagen, eigene Pläne und eigene Übungen, Trainingstage lassen sich zwischen Plänen verschieben
- Sätze mit Gewicht, Wiederholungen, Zeit oder Strecke abhaken, dazu Aufwärmsätze, Dropsätze und Supersätze
- Werte vom letzten Mal in jedem Satz und ein Vorschlag, wann mehr Gewicht dran ist
- Pausentimer, auf Wunsch mit Benachrichtigung am Handy
- Jahresziel auf der Startseite: Trainings seit 6. Oktober, Soll bis heute und nötiges Tempo
- Scheibenrechner, Verlauf mit Kalender, Rekorde, Statistik und Körpermaße
- Import aus Gym Day: Trainings, eigene Pläne, Übungen samt Fotos und Notizen aus der ZIP-Sicherung, oder Trainings aus dem CSV-Export
- Sicherung als Datei und Export als CSV
- Jeder Benutzer von Home Assistant hat sein eigenes Trainingsbuch und sieht nur seines
- Eine Übungsdatenbank für alle, auch für selbst angelegte Übungen mit eigenem Foto (Kamera oder Galerie)

Benötigt Home Assistant 2026.10 oder neuer.

## Installation

1. In Home Assistant **Einstellungen → Marketplace** öffnen (früher HACS).
2. **Über Link hinzufügen** wählen und die Adresse dieses Repositorys einfügen.
3. **Installieren** wählen und Home Assistant neu starten.
4. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** nach „Trainingsbuch“ suchen.

## Entitäten

Sensoren sind anfangs aus, weil sie für alle Benutzer von Home Assistant sichtbar sind. Jeder kann sie im Trainingsbuch unter Einstellungen für sich einschalten. Dann entstehen: Letztes Training, Nächstes Training, Trainings diese Woche, Bewegtes Gewicht diese Woche und Training läuft. Das Körpergewicht bleibt zunächst deaktiviert.

## Mehrere Benutzer

Benutzer legst du in Home Assistant unter **Einstellungen → Personen** an, mit eigener Anmeldung. Das Trainingsbuch erkennt sie von selbst. Selbst angelegte Übungen stehen allen zur Verfügung, ändern und löschen kann sie nur der Ersteller oder ein Administrator.

Nach jedem Training wird das Ereignis `trainingsbuch_workout_finished` ausgelöst, mit `user_id`, `name`, `minutes`, `sets`, `volume` und `records`.

## Daten

Alle Einträge liegen nur in deinem Home Assistant (`.storage/trainingsbuch`) und sind Teil der normalen Sicherung. Fotos zu eigenen Übungen liegen im Ordner `trainingsbuch` neben der Konfiguration. Ohne Empfang werden Eingaben in der geöffneten Seite zwischengespeichert und später übertragen.

## Hinweis

Übungen und Pläne sind allgemeine Vorlagen und ersetzen keine Beratung durch Trainer oder Arzt.

## Lizenz

MIT, siehe [LICENSE](LICENSE). Übungsbilder und englische Anleitungen stammen aus [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense, gemeinfrei). Schrift Saira Semi Condensed unter der SIL Open Font License, siehe `frontend/fonts/OFL.txt`.
