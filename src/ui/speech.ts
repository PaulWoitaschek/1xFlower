import {
  clipPath,
  clipTexts,
  swingPath,
  swingText,
  swingTexts,
  type Lang as RecordedLang,
} from "../rules/clips";
import { context, hushMusic, voiceOut } from "./sound";

// Recorded sentences sound the same on every device. The browser reads
// school words and tips without a recording if it has a suitable voice.

export type Lang = RecordedLang | "fr";

// Names of good voices. The English voice is British.
const GOOD: Record<Lang, RegExp> = {
  de: /Anna|Petra|Markus|Viktor|Yannick|Helena|Katja|Google Deutsch/i,
  fr: /Thomas|Amélie|Audrey|Google français/i,
  en: /Daniel|Kate|Serena|Oliver|Arthur|Google UK English/i,
};
/** the language tag of the utterance, and the region that ranks first */
const TAG: Record<Lang, string> = { de: "de-DE", en: "en-GB", fr: "fr-FR" };

/** the pause between two recordings, in seconds */
const GAP = 0.5;
/** the time from the call to the first sound, in seconds */
const LEAD = 0.05;

const voices: Record<Lang, SpeechSynthesisVoice | null> = {
  de: null,
  en: null,
  fr: null,
};

const synth = (): SpeechSynthesis | null =>
  "speechSynthesis" in window ? window.speechSynthesis : null;

function rank(v: SpeechSynthesisVoice, lang: Lang): number {
  return (
    (v.lang.replace("_", "-").startsWith(TAG[lang]) ? 4 : 0) +
    (/premium|enhanced|erweitert/i.test(v.name) ? 3 : 0) +
    (GOOD[lang].test(v.name) ? 2 : 0) +
    (v.localService ? 1 : 0)
  );
}

function pickVoices() {
  const all = synth()?.getVoices() || [];
  for (const lang of ["de", "en", "fr"] as const) {
    const found = all.filter((v) =>
      v.lang.replace("_", "-").toLowerCase().startsWith(lang),
    );
    voices[lang] =
      found.sort((a, b) => rank(b, lang) - rank(a, lang))[0] || null;
  }
}

// The browser plays sound only after the first tap or key. What the voice
// should read before it, as the first word when the game starts in the pond,
// it reads at the first tap.
let tapped = false;
let waiting: (() => void) | null = null;

function wake() {
  tapped = true;
  document.removeEventListener("pointerdown", wake, true);
  document.removeEventListener("keydown", wake, true);
  const read = waiting;
  waiting = null;
  read?.();
}

export function initSpeech() {
  document.addEventListener("pointerdown", wake, true);
  document.addEventListener("keydown", wake, true);
  const s = synth();
  if (!s) return;
  pickVoices();
  // the voices load late in some browsers
  s.addEventListener?.("voiceschanged", pickVoices);
}

let recorded: Record<RecordedLang, Set<string>> | null = null;

function hasClip(text: string, lang: Lang): boolean {
  if (lang === "fr") return false;
  if (!recorded) {
    const texts = clipTexts();
    recorded = { de: new Set(texts.de), en: new Set(texts.en) };
  }
  return recorded[lang].has(text);
}

// Tells if the page can read the text, so that the orchard can say it when
// the child hears nothing.
export function canSay(text: string, lang: Lang): boolean {
  return hasClip(text, lang) || !!voices[lang];
}

/** the loaded recordings by path, null for a recording that fails */
const buffers = new Map<string, Promise<AudioBuffer | null>>();

function load(ac: AudioContext, path: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(path);
  if (!buffer) {
    buffer = fetch(path)
      .then((response) => (response.ok ? response.arrayBuffer() : null))
      .then((data) => (data ? ac.decodeAudioData(data) : null))
      .catch(() => null);
    buffers.set(path, buffer);
  }
  return buffer;
}

/** counts each start and stop, so that a late recording stays quiet */
let turn = 0;
let playing: AudioBufferSourceNode[] = [];

// Plays the recordings one after the other. The voice of the browser reads
// the texts when a recording fails to load.
async function play(texts: string[], rate: number, lang: RecordedLang) {
  const mine = turn;
  const ac = context();
  const out = voiceOut();
  if (!ac || !out) return speak(texts, rate, lang);
  const loaded = await Promise.all(
    texts.map((text) => load(ac, clipPath(lang, text))),
  );
  if (mine !== turn) return;
  if (loaded.some((buffer) => !buffer)) return speak(texts, rate, lang);
  try {
    start(ac, out, loaded as AudioBuffer[]);
  } catch {}
}

function start(ac: AudioContext, out: GainNode, sounds: AudioBuffer[]) {
  let at = ac.currentTime + LEAD;
  for (const buffer of sounds) {
    const source = ac.createBufferSource();
    source.buffer = buffer;
    source.connect(out);
    source.start(at);
    playing.push(source);
    at += buffer.duration + GAP;
  }
  hushMusic(at - ac.currentTime);
}

// The voice of the browser reads the texts, slowly.
function speak(texts: string[], rate: number, lang: Lang) {
  const s = synth();
  if (!s) return;
  try {
    let seconds = 0.4;
    for (const text of texts) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = TAG[lang];
      if (voices[lang]) utterance.voice = voices[lang];
      utterance.rate = rate;
      s.speak(utterance);
      seconds += 0.5 + text.length * 0.09;
    }
    hushMusic(seconds);
  } catch {}
}

// Reads the texts one after the other. It stops what the voice reads now.
export function say(texts: string[], rate = 0.8, lang: Lang = "de") {
  hush();
  if (!tapped) waiting = () => say(texts, rate, lang);
  if (lang !== "fr" && texts.every((text) => hasClip(text, lang)))
    void play(texts, rate, lang);
  else speak(texts, rate, lang);
}

let swings: Set<string> | null = null;

// Says a word of the pond syllable by syllable. It gives the time from now
// to the start of each syllable, in seconds. It gives null when the word has
// no such recording, or when the voice reads something else by now.
export async function saySwing(syllables: string[]): Promise<number[] | null> {
  hush();
  swings ??= new Set(swingTexts());
  const text = swingText(syllables);
  const ac = context();
  const out = voiceOut();
  if (!swings.has(text) || !ac || !out) return null;
  const mine = turn;
  const path = swingPath(text);
  const [sound, starts] = await Promise.all([
    load(ac, path + ".mp3"),
    fetch(path + ".json")
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null) as Promise<number[] | null>,
  ]);
  if (mine !== turn || !sound || starts?.length !== syllables.length)
    return null;
  try {
    start(ac, out, [sound]);
  } catch {
    return null;
  }
  return starts.map((second) => second + LEAD);
}

export function hush() {
  turn++;
  waiting = null;
  for (const source of playing)
    try {
      source.stop();
    } catch {}
  playing = [];
  try {
    synth()?.cancel();
  } catch {}
}
