import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  type Lang,
  clipName,
  clipPath,
  clipTexts,
  pondTexts,
  spokenText,
  swingPath,
  swingTexts,
} from "./clips";
import { WORDS, SENTENCE_SOURCES, gap, taskSentence } from "./words";

const dir = new URL("../../public/", import.meta.url);

describe("the recordings", () => {
  it("exist for each fixed text, run scripts/record.ts after a change to the words", () => {
    const missing = Object.entries(clipTexts()).flatMap(([lang, texts]) =>
      texts.filter(
        (text) => !existsSync(new URL(clipPath(lang as Lang, text), dir)),
      ),
    );
    expect(missing).toEqual([]);
  });

  it("have no file without a text", () => {
    for (const [lang, texts] of Object.entries(clipTexts())) {
      const files = readdirSync(new URL("voice/" + lang + "/", dir));
      expect(files.sort()).toEqual(
        texts
          .map((text) =>
            clipPath(lang as Lang, text)
              .split("/")
              .pop(),
          )
          .sort(),
      );
    }
  });

  it("lengthen the e only in the standalone noun Weg", () => {
    expect(spokenText("de", "Weg")).toBe("Weeg");
    expect(spokenText("de", "weg")).toBe("weg");
    expect(spokenText("de", "Der Weg ist weit.")).toBe("Der Weg ist weit.");
  });

  it("gives every extra word an existing recording and one unambiguous gap per context", () => {
    const sentences = new Set(SENTENCE_SOURCES.map((w) => w.sentence));
    for (const word of WORDS) {
      const used = new Set<string>();
      for (let seen = 0; seen <= sentences.size; seen++) {
        const sentence = taskSentence(word, seen)!;
        if (seen && sentence === word.sentence) break;
        expect(sentences.has(sentence), word.text).toBe(true);
        expect(used.has(sentence), sentence).toBe(false);
        used.add(sentence);
        const prompt = gap({ ...word, sentence });
        expect(prompt.replace("___", word.text)).toBe(sentence);
        expect(prompt.toLowerCase().match(/\p{L}+/gu) ?? []).not.toContain(
          word.text.toLowerCase(),
        );
      }
    }
  });

  it("record syllables for all multisyllabic words", () => {
    const swings = new Set(swingTexts());
    const recordings = new Set(pondTexts());
    for (const word of WORDS) {
      expect(recordings.has(word.text), word.text).toBe(true);
      for (const spot of word.spots) {
        if (spot.help && spot.strategy !== "merken")
          expect(recordings.has(spot.help.replaceAll("-", "")), word.text).toBe(
            true,
          );
      }
      if (word.syllables.length > 1)
        expect(swings.has(word.syllables.join("-")), word.text).toBe(true);
    }
    expect(swingTexts()).not.toContain("Hund");
  });

  it("exist for each word in syllables, with no file left over", () => {
    const files = readdirSync(new URL("voice/swing/", dir));
    expect(files.sort()).toEqual(
      swingTexts()
        .flatMap((text) => [clipName(text) + ".json", clipName(text) + ".mp3"])
        .sort(),
    );
  });

  it("know the start of each syllable", () => {
    for (const text of swingTexts()) {
      const starts: number[] = JSON.parse(
        readFileSync(new URL(swingPath(text) + ".json", dir), "utf8"),
      );
      expect(starts, text).toHaveLength(text.split("-").length);
      expect(
        [...starts].sort((a, b) => a - b),
        text,
      ).toEqual(starts);
    }
  });

  it("read the word, the sentence and the help word of the pond", () => {
    const word = WORDS.find((w) =>
      w.spots.some((s) => s.strategy === "verlaengern"),
    )!;
    const help = word.spots.find((s) => s.strategy === "verlaengern")!.help!;
    expect(pondTexts()).toEqual(
      expect.arrayContaining([
        word.text,
        word.sentence,
        help.replaceAll("-", ""),
      ]),
    );
  });

  it("do not read the note of a word to remember", () => {
    const notes = WORDS.flatMap((w) =>
      w.spots.flatMap((s) =>
        s.strategy === "merken" && s.help ? [s.help] : [],
      ),
    );
    expect(notes.length).toBeGreaterThan(0);
    for (const note of notes) expect(pondTexts()).not.toContain(note);
  });

  it("name each file with a short hash", () => {
    expect(clipName("Fahrrad")).toMatch(/^[0-9a-f]{8}$/);
    expect(clipName("Fahrrad")).not.toBe(clipName("fahrrad"));
  });
});
