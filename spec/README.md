# 1xFlower: Product Spec

Stand: 20. Dezember 2026

## Worum es geht

1xFlower ist ein Lernspiel für Kinder im Grundschulalter.
Das Kind übt im Spiel fünf Dinge:

- das Einmaleins,
- das Teilen,
- die Rechtschreibung,
- englische Wörter,
- französische Wörter.

In den ersten vier Bereichen ist jede Aufgabe eine Pflanze.
Auf dem Wochenmarkt öffnet das Kind neue Stände.
Richtige Antworten lassen die Pflanze wachsen.
So sieht das Kind, was es schon kann.

Das Spiel läuft im Browser: https://1xflower.woitaschek.de/

## Die Ideen dahinter

1. **Jeden Tag ein bisschen.**
   Eine Pflanze blüht erst nach mehreren Tagen.
   Wer viel an einem Tag übt, kommt nicht schneller ans Ziel.
2. **Fehler sind keine Strafe.**
   Eine falsche Antwort lässt die Pflanze welken.
   Die Aufgabe kommt dann bald wieder, und das Kind kann sie retten.
3. **Wiederholen, bevor man vergisst.**
   Eine Blüte bekommt nach einigen Tagen Durst.
   Dann fragt das Spiel die Aufgabe noch einmal.
4. **Schöne Belohnungen.**
   Tiere, Geschenke und Sterne zeigen dem Kind, dass es vorankommt.
5. **Eltern sehen, was passiert.**
   Es gibt einen eigenen Teil für Eltern.

## Die Bereiche

| Bereich             | Was das Kind übt                                           | Datei                            |
| ------------------- | ---------------------------------------------------------- | -------------------------------- |
| Für alle Bereiche   | Speichern, Runden, Punkte, Wachsen, Welken, Durst, Stimmen | [grundlagen.md](grundlagen.md)   |
| Garten              | Einmaleins                                                 | [garten.md](garten.md)           |
| Bauernhof           | Teilen                                                     | [bauernhof.md](bauernhof.md)     |
| Teich               | Rechtschreibung                                            | [teich.md](teich.md)             |
| Obstwiese           | Englische Wörter                                           | [obstwiese.md](obstwiese.md)     |
| Wochenmarkt         | Französische Wörter                                        | [wochenmarkt.md](wochenmarkt.md) |
| Sterne und Tagebuch | Übung an jedem Tag                                         | [sterne.md](sterne.md)           |
| Für Eltern          | Überblick über das Lernen                                  | [eltern.md](eltern.md)           |
| Medienzeit          | Zeit im Teich bringt Medienzeit, mit weicher Grenze        | [medienzeit.md](medienzeit.md)   |

## Wörter in dieser Spec

- **Aufgabe:** eine Rechnung oder ein Wort.
- **Pflanze:** das Bild für eine Aufgabe.
  Im Garten ist es eine Blume, auf dem Bauernhof eine Wiese,
  im Teich eine Seerose, auf der Obstwiese ein Baum.
- **Stufe:** wie weit eine Pflanze gewachsen ist, von 0 bis 4.
  Stufe 4 ist das Ziel: Blüte, Heu, offene Seerose oder Baum mit Früchten.
- **Runde:** eine feste Zahl von Aufgaben am Stück.
- **Tag:** ein Kalendertag in der Zeitzone des Geräts.
