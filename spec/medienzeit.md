# Medienzeit

Diese Datei hat zwei Teile:

1. **So funktioniert es:** die Medienzeit im Spiel.
2. **Entscheidungen:** Was wir festgelegt haben und warum.

## Ziel

Das Kind verdient sich durch Übung im Teich Medienzeit.
Die Eltern lösen die Minuten ein, meist am Wochenende.
Wer an vielen Tagen übt, soll am meisten bekommen.

---

## 1. So funktioniert es

### Von Anfang an

- Die Medienzeit ist **von Anfang an** an.
- Die **PIN** ist am Anfang **0000**.
- Solange die PIN 0000 ist, steht unter „Für Eltern“ ein Hinweis:
  Die Eltern sollen mit „PIN ändern“ eine eigene PIN wählen,
  die die Kinder nicht kennen.
- Ein geladener Spielstand bringt seine PIN mit,
  wenn das Gerät noch die PIN 0000 hat.

### Was die PIN schützt

- das Einlösen von Minuten,
- die Übungszeit am Tag,
- das Laden eines Spielstands.

Die Einstellungen und die Lernwörter des Teichs schützt die PIN nicht.
Das Kind wählt selbst, welche Wörter es übt.

### Die Wünsche

- Wer **an vielen Tagen** übt, bekommt am meisten.
- Wer mehr übt, bekommt **immer ein bisschen mehr**.
- Etwa **45 Minuten** in der Woche sind an 5 Tagen gut erreichbar.
- **60 Minuten** sind die Grenze. Man kommt ihr nahe, erreicht sie aber nie.

### Was zählt: die Zeit im Teich

- Nur die Zeit im **Teich** zählt.
- Die Zeit läuft für ein Wort vom Zeigen bis zum nächsten Wort.
  Dazu gehören Zuhören, Tippen, der Tipp, der zweite Versuch und das Abschreiben.
  Auch die Übung mit Tipp ist echte Übung. Fehler sind keine Strafe.
- **Die Uhr hält an, wenn das Kind 20 Sekunden lang nichts tut.**
  Sie läuft weiter, sobald das Kind wieder tippt oder auf etwas drückt.
  So zählt Trödeln nicht.
- Ein Wort zählt höchstens **2 Minuten**.
- Die Zeit läuft nicht, wenn die Seite im Hintergrund ist
  oder ein Blatt über dem Spiel offen ist,
  zum Beispiel „Meine Sterne“, die PIN oder das Ende einer Runde.
- Das Spiel speichert diese Zeit pro Tag.
  Die Denkzeit für Eltern bleibt, wie sie ist.

Warum keine weitere Regel gegen Schummeln nötig ist:
Es zählt die Zeit, nicht die Zahl der Wörter.
Wer mit Absicht Fehler macht, bekommt pro Minute nicht mehr als wer richtig übt.
Er braucht nur länger für jedes Wort.

### Die Rechnung

Die Rechnung hat zwei Stufen.
Beide werden flacher, je mehr man übt.

**Stufe 1: Punkte pro Tag.**
Jeder Tag bringt höchstens 1 Punkt.
Die ersten Minuten eines Tages zählen am meisten.

```
Punkte am Tag = 1 − e^(−Minuten im Teich / 7,5)
```

| Minuten im Teich | 5    | 10   | 15   | 25   | 50   |
| ---------------- | ---- | ---- | ---- | ---- | ---- |
| Punkte           | 0,49 | 0,74 | 0,86 | 0,96 | 1,00 |

**Stufe 2: Minuten pro Woche.**
Die Punkte von Montag bis Sonntag werden zusammengezählt.

```
Medienzeit der Woche = 60 · (1 − e^(−Punkte der Woche / 3,12))
```

Das Spiel rundet auf ganze Minuten, ab 0,5 nach oben.
Steigt die Medienzeit der Woche, kommt der Zuwachs sofort ins Guthaben.
Die erste Minute kommt deshalb schon nach etwa 12 Sekunden Übung.

### Beispiele

| Woche im Teich           | Übungszeit | Medienzeit |
| ------------------------ | ---------- | ---------- |
| 1 Tag mit 50 Min         | 50 Min     | 16 Min     |
| 2 Tage mit je 25 Min     | 50 Min     | 28 Min     |
| 5 Tage mit je 5 Min      | 25 Min     | 32 Min     |
| 7 Tage mit je 5 Min      | 35 Min     | 40 Min     |
| 5 Tage mit je 10 Min     | 50 Min     | 42 Min     |
| **5 Tage mit je 15 Min** | **75 Min** | **45 Min** |
| 7 Tage mit je 15 Min     | 105 Min    | 51 Min     |

Bei gleicher Übungszeit gewinnt immer die Woche mit mehr Übungstagen.
Mehr als 54 Minuten in einer Woche sind nicht möglich.

### Stellschrauben

| Zahl | Bedeutung                                                                            |
| ---- | ------------------------------------------------------------------------------------ |
| 7,5  | Wie schnell ein Tag voll ist. Das ist die Hälfte der Übungszeit am Tag, siehe unten. |
| 3,12 | So gewählt, dass 5 Tage mit der Übungszeit am Tag genau 45 Minuten ergeben.          |
| 60   | Die Grenze, die man nie erreicht.                                                    |

### Einstellung für Eltern: Übungszeit am Tag

- Die Eltern stellen die **Übungszeit am Tag** ein:
  5, 10, 15, 20, 25 oder 30 Minuten. Am Anfang sind es 15 Minuten.
- Die Übungszeit am Tag heißt:
  An 5 Tagen so lange üben bringt 45 Minuten in der Woche.
- Das Spiel setzt die Zahl 7,5 auf die Hälfte der Übungszeit am Tag.
  Die Zahl 3,12 bleibt.
- Die Einstellung gilt für die ganze laufende Woche.

### Guthaben und Einlösen

- Die Minuten kommen in ein **Guthaben**.
- Sie bleiben dort, bis die Eltern sie einlösen, auch über viele Wochen.
- Die Eltern lösen 5, 10 oder 15 Minuten ein, oder alles.
- Das Spiel zeigt die letzten Einlösungen mit Datum.

### Uhr verstellt

- Das Spiel merkt sich den spätesten Tag, an dem Zeit im Teich gezählt hat.
- Steht die Uhr des Geräts davor, zählt bis zu diesem Tag nichts.
- Das Kind sieht: „Die Uhr des Geräts stimmt nicht.“
- Die Eltern sehen einen Hinweis und können die Sperre aufheben.

### Was das Kind sieht

Im Teich, über dem Wort, und im Blatt „Meine Sterne“:

- das Guthaben in Minuten,
- die Minuten dieser Woche,
- **7 Felder** für Montag bis Sonntag.
  Ein Tag mit Übung im Teich füllt sein Feld.
- eine Zeile, die zeigt, was sich lohnt, zum Beispiel:
  - „Heute 5 Min.: +9 Min.“, solange heute noch nichts geübt ist,
  - „5 Min. mehr heute: +1 Min. · Morgen 5 Min.: +4 Min.“

So merkt das Kind: Ein neuer Tag bringt mehr als noch länger heute.

Kommen neue Minuten ins Guthaben, zeigt der Teich kurz „+1 Min.“.
Im Blatt „Meine Sterne“ steht dazu „gespart, bis du sie einlöst“
und die Minuten im Teich von heute.

### Was Eltern sehen

Unter „Für Eltern“:

- Kacheln für Guthaben, diese Woche und heute im Teich,
- die Knöpfe zum Einlösen,
- die Übungszeit am Tag mit − und +,
- die Minuten im Teich an jedem Tag der Woche,
- die Medienzeit der letzten Wochen, höchstens 4,
- die letzten Einlösungen,
- den Knopf **PIN ändern**.

### Spielstände von vor dem Umbau

- Früher brachte ein Tagesziel in Wörtern 10 Minuten,
  höchstens 45 Minuten in der Woche.
- Das neue Modell gilt sofort, auch für die laufende Woche.
- Tage vor dem Umbau haben keine Zeit im Teich gespeichert. Sie zählen als 0 Minuten.
- Minuten, die das alte Modell in dieser Woche schon gebracht hat, bleiben im Guthaben.
- Das neue Modell bringt in dieser Woche nur das, was über diese Minuten hinausgeht.
  So zählt nichts doppelt.
- Das alte Tagesziel in Wörtern fällt weg. Die Übungszeit am Tag beginnt mit 15 Minuten.

### Sonst

- Die Medienzeit gilt für das Gerät.
- „Diesen Garten zurücksetzen“ lässt die Medienzeit, wie sie ist.
- Das Spiel hält die Tage der Medienzeit 60 Tage lang
  und die letzten 30 Einlösungen.
- Die Sterne haben mit der Medienzeit nichts zu tun.

---

## 2. Entscheidungen

| Frage                  | Entscheidung                                                                      | Warum                                                                               |
| ---------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Was zählt?             | Die Zeit im Teich, nicht die Zahl der Wörter                                      | Ein Wort dauert je nach Kind und Wort sehr verschieden lang.                        |
| Schummeln mit Fehlern? | Keine eigene Regel                                                                | Wer Fehler macht, bekommt pro Minute nicht mehr. Auch die Übung mit Tipp ist Übung. |
| Wörter des Teichs      | Das Kind wählt sie selbst, ohne PIN                                               | Es zählt die Zeit, nicht die Wörter. Leichte Wörter bringen keine Minute mehr.      |
| Trödeln?               | Die Uhr hält nach 20 Sekunden ohne Eingabe an, ein Wort zählt höchstens 2 Minuten | Pausen zählen nicht, langsames, echtes Üben schon.                                  |
| Einstellung für Eltern | Übungszeit am Tag, 5 bis 30 Minuten, am Anfang 15                                 | Eltern denken in Minuten, nicht in einer Zahl wie 7,5.                              |
| Guthaben               | Bleibt über die Wochen                                                            | So lösen die Eltern ein, wann sie wollen, zum Beispiel am Wochenende.               |
| Woche des Umbaus       | Neues Modell sofort, schon verdiente Minuten werden angerechnet                   | Kein Kind verliert Minuten, und nichts zählt doppelt.                               |
| Runden                 | Auf ganze Minuten, ab 0,5 nach oben                                               | Nur so ergeben 5 Tage mit der Übungszeit am Tag genau 45 Minuten.                   |
