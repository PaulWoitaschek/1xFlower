# Medienzeit

Diese Datei hat drei Teile:

1. **Heute:** So funktioniert die Medienzeit im Spiel jetzt.
2. **Geplant:** So soll das Verdienen der Minuten künftig funktionieren.
3. **Entscheidungen:** Was wir für den Umbau festgelegt haben.

## Ziel

Das Kind verdient sich durch Übung im Teich Medienzeit.
Die Eltern lösen die Minuten ein, meist am Wochenende.
Wer an vielen Tagen übt, soll am meisten bekommen.

---

## 1. Heute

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
- das Tagesziel,
- die Einstellungen und die Lernwörter des Teichs,
- das Laden eines Spielstands.

### Was zählt

- Nur Wörter im **Teich** zählen.
- Ein Wort zählt, wenn seine Seerose **größer wird als je zuvor**.
- Jedes Wort zählt höchstens **einmal am Tag**.
- Deshalb zählen diese Wörter nicht:
  - ein Wort, das erst mit dem Tipp richtig war,
  - ein abgeschriebenes Wort,
  - ein Wort, das das Kind schon kann,
  - ein Wort, das das Kind mit Absicht falsch schreibt und dann wieder wachsen lässt.

### Tagesziel und Minuten

- Das **Tagesziel** ist am Anfang 6 Wörter.
  Die Eltern können es zwischen 2 und 30 Wörtern einstellen.
- Ein geschafftes Tagesziel bringt **10 Minuten**.
- Eine Woche von Montag bis Sonntag bringt höchstens **45 Minuten**.
  Ist die Woche voll, bringt ein Tagesziel keine Minuten mehr.

### Guthaben und Einlösen

- Die Minuten kommen in ein **Guthaben**.
- Sie bleiben dort, bis die Eltern sie einlösen, auch über mehrere Wochen.
- Die Eltern lösen 5, 10 oder 15 Minuten ein, oder alles.
- Das Spiel zeigt die letzten Einlösungen mit Datum.

### Uhr verstellt

- Das Spiel merkt sich den spätesten Tag, an dem ein Wort gezählt hat.
- Steht die Uhr des Geräts davor, zählt bis zu diesem Tag nichts.
- Das Kind sieht: „Die Uhr des Geräts stimmt nicht.“
- Die Eltern sehen einen Hinweis und können die Sperre aufheben.

### Was das Kind sieht

- Im Teich, nach einem Wort, das zählt:
  - „🎬 4 von 6 Wörtern für heute“
  - „🎬 Tagesziel geschafft: +10 Minuten Medienzeit!“
- Im Blatt „Meine Sterne“:
  - das Guthaben in Minuten, „gespart, bis du sie einlöst“,
  - einen Balken für heute im Teich,
  - einen Balken für diese Woche, „x von 45 Min.“

### Was Eltern sehen

Unter „Für Eltern“:

- Kacheln für Guthaben, diese Woche und heute,
- die Knöpfe zum Einlösen,
- das Tagesziel mit − und +,
- die letzten Einlösungen,
- den Knopf **PIN ändern**.

### Sonst

- Die Medienzeit gilt für das Gerät.
- „Diesen Garten zurücksetzen“ lässt die Medienzeit, wie sie ist.
- Das Spiel hält die Tage der Medienzeit 60 Tage lang
  und die letzten 30 Einlösungen.

---

## 2. Geplant: Minuten nach Zeit, mit weicher Grenze

Status: **noch nicht gebaut**.

Das Tagesziel in Wörtern wird ersetzt.
Statt der Wörter zählt die **Zeit im Teich**.
PIN, Guthaben, Einlösen und die Sperre bei verstellter Uhr bleiben, wie sie sind.

### Die Wünsche

- Wer **an vielen Tagen** übt, bekommt am meisten.
- Wer mehr übt, bekommt **immer ein bisschen mehr**.
- Etwa **45 Minuten** in der Woche sind an 5 Tagen gut erreichbar.
- **60 Minuten** sind die Grenze. Man kommt ihr nahe, erreicht sie aber nie.

### Wie das Spiel die Zeit misst

- Die Zeit läuft für ein Wort vom Zeigen bis zum nächsten Wort.
  Dazu gehören Zuhören, Tippen, der Tipp, der zweite Versuch und das Abschreiben.
  Auch die Übung mit Tipp ist echte Übung. Fehler sind keine Strafe.
- **Die Uhr hält an, wenn das Kind 20 Sekunden lang nichts tut.**
  Sie läuft weiter, sobald das Kind wieder tippt oder auf etwas drückt.
  So zählt Trödeln nicht.
- Ein Wort zählt höchstens **2 Minuten**.
- Die Zeit läuft nicht, wenn die Seite im Hintergrund ist
  oder ein Blatt über dem Spiel offen ist.
- Das Spiel speichert diese Zeit pro Tag.
  Die Denkzeit für Eltern bleibt, wie sie ist.

Warum keine weitere Regel gegen Schummeln nötig ist:
Es zählt die Zeit, nicht die Zahl der Wörter.
Wer mit Absicht Fehler macht, bekommt pro Minute nicht mehr als wer richtig übt.
Er braucht nur länger für jedes Wort.
Die Regel von heute („nur Seerosen, die größer werden als je zuvor“) fällt deshalb weg.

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

Das Spiel rundet auf ganze Minuten ab.
Steigt die Medienzeit der Woche, kommt der Zuwachs sofort ins Guthaben.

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

### Stellschrauben

| Zahl | Bedeutung                                                                            |
| ---- | ------------------------------------------------------------------------------------ |
| 7,5  | Wie schnell ein Tag voll ist. Das ist die Hälfte der Übungszeit am Tag, siehe unten. |
| 3,12 | So gewählt, dass 5 Tage mit der Übungszeit am Tag genau 45 Minuten ergeben.          |
| 60   | Die Grenze, die man nie erreicht.                                                    |

### Einstellung für Eltern: Übungszeit am Tag

- Das **Tagesziel in Wörtern** fällt weg.
- Stattdessen stellen die Eltern die **Übungszeit am Tag** ein:
  5, 10, 15, 20, 25 oder 30 Minuten. Am Anfang sind es 15 Minuten.
- Die Übungszeit am Tag heißt:
  An 5 Tagen so lange üben bringt 45 Minuten in der Woche.
- Das Spiel setzt die Zahl 7,5 auf die Hälfte der Übungszeit am Tag.
  Die Zahl 3,12 bleibt.
- Die PIN schützt diese Einstellung, wie heute das Tagesziel.

### Was das Kind sieht

Im Teich und im Blatt „Meine Sterne“:

- das Guthaben, wie heute,
- die Minuten dieser Woche,
- **7 Felder** für Montag bis Sonntag.
  Ein Tag mit Übung im Teich füllt sein Feld.
- eine Zeile, die zeigt, was sich lohnt, zum Beispiel:
  - „5 Min mehr heute: +1 Min“
  - „Morgen 5 Min: +4 Min“

So merkt das Kind: Ein neuer Tag bringt mehr als noch länger heute.

### Was Eltern sehen

- wie heute: Guthaben, Einlösen, PIN,
- die Minuten im Teich an jedem Tag der Woche,
- die Medienzeit der letzten Wochen.

### Die Woche des Umbaus

- Das neue Modell gilt sofort, auch für die laufende Woche.
- Tage vor dem Umbau haben keine Zeit im Teich gespeichert. Sie zählen als 0 Minuten.
- Minuten, die das alte Modell in dieser Woche schon gebracht hat, bleiben im Guthaben.
- Das neue Modell bringt in dieser Woche nur das, was über diese Minuten hinausgeht.
  So zählt nichts doppelt.

### Was gleich bleibt

- Das **Guthaben** bleibt.
  Nicht eingelöste Minuten bleiben darin, auch über viele Wochen.
- PIN, Einlösen und die Sperre bei verstellter Uhr bleiben.
- Die Sterne bleiben, wie sie sind.
  Sie haben mit der Medienzeit nichts zu tun.

---

## 3. Entscheidungen

| Frage                  | Entscheidung                                                                      | Warum                                                                               |
| ---------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Was zählt?             | Die Zeit im Teich, nicht die Zahl der Wörter                                      | Ein Wort dauert je nach Kind und Wort sehr verschieden lang.                        |
| Schummeln mit Fehlern? | Keine eigene Regel                                                                | Wer Fehler macht, bekommt pro Minute nicht mehr. Auch die Übung mit Tipp ist Übung. |
| Trödeln?               | Die Uhr hält nach 20 Sekunden ohne Eingabe an, ein Wort zählt höchstens 2 Minuten | Pausen zählen nicht, langsames, echtes Üben schon.                                  |
| Einstellung für Eltern | Übungszeit am Tag, 5 bis 30 Minuten, am Anfang 15                                 | Eltern denken in Minuten, nicht in einer Zahl wie 7,5.                              |
| Guthaben               | Bleibt über die Wochen                                                            | So lösen die Eltern ein, wann sie wollen, zum Beispiel am Wochenende.               |
| Woche des Umbaus       | Neues Modell sofort, schon verdiente Minuten werden angerechnet                   | Kein Kind verliert Minuten, und nichts zählt doppelt.                               |
