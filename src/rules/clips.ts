import {
  FRENCH,
  headword,
  countItems,
  countRequest,
  EXTRA_REQUESTS,
} from "./lists/french";
import { WORDS as POND_WORDS } from "./words";
import { WORDS as VOCAB_WORDS } from "./vocab";

// The recordings of the voice. A voice of ElevenLabs reads each fixed text
// once, with the script `scripts/record.ts`, and the page plays the
// recording. Additional gaps reuse the same sentences. Only unknown words
// from school need the voice of the browser.

export type Lang = "de" | "en" | "fr";

/** the texts that the pond reads: the word, its sentence and the help word */
export function pondTexts(): string[] {
  return POND_WORDS.flatMap((word) => [
    word.text,
    ...(word.sentence ? [word.sentence] : []),
    ...word.spots.flatMap((spot) =>
      spot.help && spot.strategy !== "merken"
        ? [spot.help.replaceAll("-", "")]
        : [],
    ),
  ]);
}

/** the texts that the orchard reads: the English words */
export const orchardTexts = (): string[] => VOCAB_WORDS.map((word) => word.en);

/** Every spoken headword and request, including the combinations at the counter. */
export function marketTexts(): string[] {
  return [
    ...FRENCH.flatMap((word) => [
      headword(word),
      ...(word.group === "numbers"
        ? countItems.map((item) => countRequest(word, item))
        : [word.phrase]),
    ]),
    ...Object.values(EXTRA_REQUESTS),
  ];
}

/** a word in syllables as the voice gets it, as "Scho-ko-la-de" */
export const swingText = (syllables: string[]) => syllables.join("-");

// The words of the pond that the voice says syllable by syllable. A word of
// one syllable has nothing to swing.
export function swingTexts(): string[] {
  return [
    ...new Set(
      POND_WORDS.filter((word) => word.syllables.length > 1).map((word) =>
        swingText(word.syllables),
      ),
    ),
  ];
}

/** all texts with a recording, each once */
export function clipTexts(): Record<Lang, string[]> {
  return {
    de: [...new Set(pondTexts())],
    en: [...new Set(orchardTexts())],
    fr: [...new Set(marketTexts())],
  };
}

// The name of the file of a text: a short hash, the same in the script and
// in the page (FNV-1a over the UTF-16 units).
export function clipName(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

// The noun "Weg" has a long e. Alone the voice reads it like "weg".
export const spokenText = (lang: Lang, text: string) =>
  lang === "de" && text === "Weg" ? "Weeg" : text;

/** the path of the recording, relative to the page */
export const clipPath = (lang: Lang, text: string) =>
  "voice/" + lang + "/" + clipName(spokenText(lang, text)) + ".mp3";

// The path of the recording of a word in syllables, without the ending:
// ".mp3" is the sound, and ".json" lists the second where each syllable starts.
export const swingPath = (text: string) => "voice/swing/" + clipName(text);
