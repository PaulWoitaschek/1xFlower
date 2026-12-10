import { dayOf } from "../rules/garden";
import {
  balance,
  clockBack,
  dayCap,
  dayFull,
  DAY_MAX,
  fill,
  freshClock,
  mediaOf,
  monday,
  nextWord,
  practice,
  tick,
  toFull,
  touch,
  validPin,
  WEEK_MAX,
  weekRoom,
  weekMinutes,
  type Media,
} from "../rules/media";
import { $, mk, reduce } from "./dom";
import { haptic } from "./haptics";
import { sfx } from "./sound";
import { garden, save, store } from "./state";

// The PIN of the parents. It starts the media time and protects the redeeming,
// the daily practice and the loading of a backup. The child chooses the words
// of the pond alone: the time counts, not the words. After the PIN the parents
// have some minutes without asking again.

/** the time after the PIN without asking again */
export const UNLOCK_MS = 5 * 60_000;

let until = 0;
let pending: (() => void) | null = null;
/** "check": the PIN opens; "new" and "repeat": the parents choose a PIN */
let step: "check" | "new" | "repeat" = "check";
let chosen = "";

export const mediaOn = () => validPin(store.pin);
const unlocked = () => !mediaOn() || Date.now() < until;
export const pinOpen = () => !$("pin").hidden;

function unlock() {
  until = Date.now() + UNLOCK_MS;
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

export function initPin() {
  $("pinForm").onsubmit = (e) => {
    e.preventDefault();
    submitPin();
  };
  $("pinCancel").onclick = closePin;
  $("pin").onclick = (e) => {
    if (e.target === $("pin")) closePin();
  };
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
  const media = mediaOf(garden);
  const t = today();
  const full = dayFull(media, t);
  const gain = practice(media, ms, t);
  if (persist || gain) save();
  if (gain) gained(gain);
  else renderStrip();
  if (!full && dayFull(media, t)) dayFilled();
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

/** what today brings and what it still needs, in a line for the child */
export function todayText(media: Media, t: number): string {
  if (clockBack(media, t)) return "Die Uhr des Geräts stimmt nicht.";
  if (!weekRoom(media, t))
    return "Deine Woche ist voll! Ab Montag gibt es wieder Minuten.";
  if (dayFull(media, t)) {
    const next = monday(t + 1) === monday(t) ? weekRoom(media, t) : WEEK_MAX;
    return (
      "Dein Tag ist voll! Morgen gibt es wieder bis zu " +
      Math.min(DAY_MAX, next) +
      " Min."
    );
  }
  return (
    "Heute: " +
    (media.days[t]?.min || 0) +
    " von " +
    dayCap(media, t) +
    " Min. · noch " +
    toFull(media, t) +
    " Min. üben"
  );
}

const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

// 7 fields from Monday to Sunday. The practice in the pond fills the field of
// its day until the daily practice, so the child sees why a long day stops
// bringing minutes and a new day brings more.
export function weekFields(media: Media, t: number): HTMLElement {
  const box = mk("span", "mdays");
  const mon = monday(t);
  box.setAttribute("aria-label", "Tage mit Übung in dieser Woche");
  DAYS.forEach((name, i) => {
    const day = mon + i;
    const level = fill(media, day);
    const full = level === 1;
    const field = mk(
      "i",
      (level ? "on" : "") + (full ? " full" : "") + (day === t ? " now" : ""),
      name,
    );
    field.style.setProperty("--fill", String(level));
    field.title = full
      ? name + ": voll"
      : level
        ? name + ": " + Math.round(level * 100) + " % voll"
        : name;
    box.append(field);
  });
  return box;
}

let stripKey = "";

// The media time in the pond: the balance, the minutes and the days of this
// week, and what today brings.
export function renderStrip() {
  const strip = $("mstrip");
  const on = mediaOn() && store.mode === "pond";
  strip.hidden = !on;
  if (!on) return;
  const media = mediaOf(garden);
  const t = today();
  const hint = todayText(media, t);
  const key = [
    balance(media),
    weekMinutes(media, t),
    t,
    hint,
    Math.round(fill(media, t) * 20),
  ].join("|");
  if (key === stripKey && strip.childElementCount) return;
  stripKey = key;
  const total = mk("span", "mbal");
  total.append("🎬 ", mk("b", null, String(balance(media))), " Min.");
  total.title = "Gespart, bis du sie einlöst";
  strip.replaceChildren(
    total,
    weekFields(media, t),
    mk(
      "span",
      "mweek",
      "Woche: " + weekMinutes(media, t) + " von " + WEEK_MAX + " Min.",
    ),
    mk("span", "mhint", hint),
  );
}

// New minutes of media time: the strip shows them for a moment.
function gained(min: number) {
  renderStrip();
  if (popStrip("+" + min + " Min.")) sfx("streak");
}

// The day became full: the strip says so for a moment.
function dayFilled() {
  renderStrip();
  popStrip("Tag voll ✓", true);
}

function popStrip(text: string, long = false): boolean {
  const strip = $("mstrip");
  if (strip.hidden) return false;
  strip.querySelector(".mgain")?.remove();
  const pop = mk("span", "mgain" + (long ? " long" : ""), text);
  pop.setAttribute("role", "status");
  strip.append(pop);
  setTimeout(() => pop.remove(), long ? 4000 : reduce ? 2500 : 1800);
  return true;
}
