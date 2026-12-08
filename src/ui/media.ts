import { dayOf } from "../rules/garden";
import {
  balance,
  clockBack,
  freshClock,
  mediaOf,
  monday,
  nextWord,
  outlook,
  practice,
  practiced,
  tick,
  touch,
  validPin,
  weekMinutes,
  type Media,
} from "../rules/media";
import { $, mk, reduce } from "./dom";
import { haptic } from "./haptics";
import { sfx } from "./sound";
import { garden, save, store } from "./state";

// The PIN of the parents. It starts the media time and protects what could
// bring media time without learning: the settings and the words of the pond
// and the loading of a backup. After the PIN the parents have
// some minutes without asking again.

/** the time after the PIN without asking again */
export const UNLOCK_MS = 5 * 60_000;

let until = 0;
let relock: ReturnType<typeof setTimeout> | undefined;
let pending: (() => void) | null = null;
/** "check": the PIN opens; "new" and "repeat": the parents choose a PIN */
let step: "check" | "new" | "repeat" = "check";
let chosen = "";

export const mediaOn = () => validPin(store.pin);
export const unlocked = () => !mediaOn() || Date.now() < until;
export const pinOpen = () => !$("pin").hidden;

function unlock() {
  until = Date.now() + UNLOCK_MS;
  clearTimeout(relock);
  relock = setTimeout(applyLocks, UNLOCK_MS + 50);
  applyLocks();
}

/** runs `action` at once when nothing is locked, else after the right PIN */
export function withPin(action: () => void) {
  if (unlocked()) return action();
  openPin("check", action);
}

/** the parents choose a new PIN, then `done` runs */
export function choosePin(done: () => void) {
  openPin("new", done);
}

function openPin(next: typeof step, action: () => void) {
  pending = action;
  step = next;
  chosen = "";
  showStep();
  $("pin").hidden = false;
  $("pinInput").focus();
}

function showStep() {
  $("pinTitle").textContent = step === "check" ? "Eltern-PIN" : "Neue PIN";
  $("pinText").textContent =
    step === "check"
      ? "Das dürfen nur die Eltern. Gib die PIN ein."
      : step === "new"
        ? "Wähle vier Ziffern. Die Kinder sollten sie nicht kennen."
        : "Gib die PIN noch einmal ein.";
  $<HTMLInputElement>("pinInput").value = "";
  error(null);
}

function error(text: string | null) {
  $("pinErr").hidden = !text;
  $("pinErr").textContent = text || "";
}

export function closePin() {
  $("pin").hidden = true;
  pending = null;
}

function submitPin() {
  const input = $<HTMLInputElement>("pinInput");
  const pin = input.value.trim();
  if (!validPin(pin)) {
    error("Die PIN hat vier Ziffern.");
    input.focus();
    return;
  }
  if (step === "check" && pin !== store.pin) {
    error("Diese PIN stimmt nicht.");
    input.value = "";
    input.focus();
    sfx("bad");
    haptic("bad");
    return;
  }
  if (step === "new") {
    chosen = pin;
    step = "repeat";
    showStep();
    input.focus();
    return;
  }
  if (step === "repeat") {
    if (pin !== chosen) {
      step = "new";
      showStep();
      error("Die beiden PINs waren nicht gleich. Bitte noch einmal.");
      input.focus();
      return;
    }
    store.pin = pin;
    save();
  }
  const action = pending;
  closePin();
  unlock();
  sfx("tap");
  action?.();
}

// The settings of the pond: locked, they show a button for the parents.
export function applyLocks() {
  const locked = !unlocked();
  const settings = $("pondSettings");
  settings.inert = locked;
  settings.classList.toggle("locked", locked);
  $("pondLock").hidden = !locked;
}

export function initPin() {
  $("pinForm").onsubmit = (e) => {
    e.preventDefault();
    submitPin();
  };
  $("pinCancel").onclick = closePin;
  $("pin").onclick = (e) => {
    if (e.target === $("pin")) closePin();
  };
  $("pondLock").onclick = () => withPin(() => {});
  applyLocks();
}

const today = () => dayOf(Date.now());

// The clock of practice in the pond. `running` says whether the pond shows a
// word that nothing covers. Each tap or key, each new word and each change of
// the page ticks the clock, and a timer ticks it every few seconds.
const clock = freshClock(Date.now());
let running = () => false;
/** the time between two ticks of the timer */
const TICK_MS = 5000;

function tock(persist = false) {
  const now = Date.now();
  const ms = tick(clock, now, running());
  if (!ms) return;
  const gain = practice(mediaOf(garden), ms, today());
  if (persist || gain) save();
  if (gain) gained(gain);
  else renderStrip();
}

/** the pond shows a new word */
export function wordShown() {
  tock();
  nextWord(clock, Date.now());
}

export function initClock(isRunning: () => boolean) {
  running = () => mediaOn() && isRunning();
  const active = () => {
    tock();
    touch(clock, Date.now());
  };
  // capture: the tick comes before a tap can open a sheet
  document.addEventListener("pointerdown", active, true);
  document.addEventListener("keydown", active, true);
  document.addEventListener("visibilitychange", () => tock(true));
  addEventListener("pagehide", () => tock(true));
  setInterval(() => tock(true), TICK_MS);
}

/** what 5 more minutes in the pond bring, in a line for the child */
export function outlookText(media: Media, t: number): string {
  if (clockBack(media, t)) return "Die Uhr des Geräts stimmt nicht.";
  const more = outlook(media, t);
  if (!practiced(media, t)) return "Heute 5 Min.: +" + more.today + " Min.";
  return (
    "5 Min. mehr heute: +" +
    more.today +
    " Min. · Morgen 5 Min.: +" +
    more.tomorrow +
    " Min."
  );
}

const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/** 7 fields from Monday to Sunday: a day with practice in the pond fills its field */
export function weekFields(media: Media, t: number): HTMLElement {
  const box = mk("span", "mdays");
  const mon = monday(t);
  box.setAttribute("aria-label", "Tage mit Übung in dieser Woche");
  DAYS.forEach((name, i) => {
    const day = mon + i;
    const field = mk(
      "i",
      (practiced(media, day) ? "on" : "") + (day === t ? " now" : ""),
      name,
    );
    field.title = practiced(media, day) ? name + ": geübt" : name;
    box.append(field);
  });
  return box;
}

let stripKey = "";

// The media time in the pond: the balance, the minutes and the days of this
// week, and what 5 more minutes bring.
export function renderStrip() {
  const strip = $("mstrip");
  const on = mediaOn() && store.mode === "pond";
  strip.hidden = !on;
  if (!on) return;
  const media = mediaOf(garden);
  const t = today();
  const hint = outlookText(media, t);
  const key = [balance(media), weekMinutes(media, t), t, hint].join("|");
  if (key === stripKey && strip.childElementCount) return;
  stripKey = key;
  const total = mk("span", "mbal");
  total.append("🎬 ", mk("b", null, String(balance(media))), " Min.");
  total.title = "Gespart, bis du sie einlöst";
  strip.replaceChildren(
    total,
    weekFields(media, t),
    mk("span", "mweek", "Woche: " + weekMinutes(media, t) + " Min."),
    mk("span", "mhint", hint),
  );
}

// New minutes of media time: the strip shows them for a moment.
function gained(min: number) {
  renderStrip();
  const strip = $("mstrip");
  if (strip.hidden) return;
  const pop = mk("span", "mgain", "+" + min + " Min.");
  pop.setAttribute("role", "status");
  strip.append(pop);
  setTimeout(() => pop.remove(), reduce ? 2500 : 1800);
  sfx("streak");
}
