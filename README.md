# DUELLS – Version 0.3

Ein frameworkfreies Browser-Partyspiel mit persistenter Spielerlobby, animierter Duellauslosung und Spielauswahl.

## Start

`index.html` im Browser öffnen – ein Webserver, Build-Schritt oder eine Installation sind nicht nötig.

## Funktionen in 0.3

- Startscreen und responsive, zugängliche Lobby
- Spieler hinzufügen, umbenennen und löschen (2–20 Spieler)
- Persistenz im `localStorage`
- Zwei unterschiedliche zufällig animierte Spielerziehungen
- Wiederholung des unmittelbar vorherigen Duells wird bei drei oder mehr Spielern verhindert
- Animierte Auswahl eines vorbereiteten Minispiels
- Spielbares **Higher Lower**: fünf faire Runden mit getrenntem Punktestand und Sudden Death bei Gleichstand
- Spielbares **Allgemeinwissen**: über 300 lokale, schulnahe Fragen für die Zielgruppe 16–29; der Spielleiter vergibt die Punkte
- Spielbares **Assoziation**: Vierer-Teamduell mit Partnerwahl und über 100 Oberkategorien
- Schluckverteilung nach jedem Duell: Summe aller Duellpunkte wird vom Gewinner an Mitspieler verteilt, inklusive Session-Statistik

## Architektur

Die Anwendung verwendet klassische, mit `defer` geladene Skripte statt ES-Modulen. Dadurch funktioniert sie auch beim direkten Öffnen über `file://`. Der einzige globale Namensraum ist `window.DUELS`; alle Funktionen sind darin gekapselte Klassen.

- `storage.js`: Zugriff auf persistente Daten
- `ui.js`: DOM-Rendering und Seitentransitionen
- `lobby.js`: Spieler-Domäne und Lobby-Interaktionen
- `wheel.js`: wiederverwendbare Auslosungsanimation
- `game.js`: Ablauf einer Runde und künftiger Einstiegspunkt für Minispiele
- `higher-lower.js`: gekapselte Higher-Lower-Spielregeln und UI-Ablauf
- `quiz.js` und `data/quiz-data.js`: Quiz-Ablauf und offline verfügbarer Fragenkatalog
- `drinks.js`: Verteilinterface und Session-Statistik für ausgegebene und erhaltene Schlücke
- `association.js`: Teamzuweisung und verdeckte Antworten im Assoziationsduell
- `app.js`: Composition Root und Navigation

Neue Minispiele sollten als eigene Klassen unter `js/games/` ergänzt und über ein Spiel-Register in `game.js` eingebunden werden. Die aktuelle Auswahl nutzt absichtlich nur Namen, bis die einzelnen Spiele implementiert werden.

## Browser-Unterstützung

Aktuelle Desktop- und Mobile-Browser mit `localStorage`, CSS Grid und `requestAnimationFrame`.
