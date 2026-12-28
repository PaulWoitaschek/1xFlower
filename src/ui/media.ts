import { dayOf } from "../rules/garden";
import {
  clockBack,
  dayCap,
  dayFull,
  DAY_MAX,
  fill,
  freshClock,
  mediaOf,
  modeTime,
  monday,
  nextTask,
  practice,
  selectedModes,
  tick,
  toFull,
  touch,
  validPin,
  WEEK_MAX,
  weekRoom,
  weekMinutes,
  type Media,
} from "../rules/media";
import type { Mode } from "../rules/storage";
import { $, mk, reduce } from "./dom";
import { haptic } from "./haptics";
import { sfx } from "./sound";
import { garden, save, store } from "./state";

export const PRACTICE_NAMES: Record<Mode, string> = {
  garden: "1×1-Garten",
  farm: "Teilen",
  pond: "Rechtschreibung",
  orchard: "Englisch",
  market: "Französisch",
};

// The parents' PIN protects the practice goals and the loading of a backup.
// After the PIN the parents have some minutes without asking again.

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

// Charge the elapsed interval to the game that was visible at its start.
const clock = freshClock(Date.now());
let previousMode = store.mode ?? "garden";
let unsaved = false;
let running = () => false;
/** the time between two ticks of the timer */
const TICK_MS = 5000;

function tock(persist = false) {
  const now = Date.now();
  const mode = previousMode;
  previousMode = store.mode ?? "garden";
  const media = mediaOf(garden);
  const ms = tick(clock, now, running() && !!media.goals[previousMode]);
  if (ms) {
    const t = today();
    const full = dayFull(media, t);
    const gain = practice(media, ms, t, mode);
    unsaved = true;
    if (gain) {
      persist = true;
      gained(gain);
    } else renderStrip();
    if (!full && dayFull(media, t)) dayFilled();
  }
  // A tap may have counted the last interval just before opening a sheet.
  if (persist && unsaved) {
    save();
    unsaved = false;
  }
}

/** the game shows a new task */
export function taskShown() {
  tock();
  nextTask(clock, Date.now());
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
  // Pause and resume immediately when a sheet opens or closes between ticks.
  const sheets = new MutationObserver(() => tock(true));
  for (const sheet of document.querySelectorAll(".overlay"))
    sheets.observe(sheet, { attributeFilter: ["hidden"] });
  document.addEventListener("visibilitychange", () => tock(true));
  addEventListener("pagehide", () => tock(true));
  setInterval(() => tock(true), TICK_MS);
}

/** what today brings and what it still needs, in a line for the child */
export function todayText(media: Media, t: number, mode?: Mode): string {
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
  const today =
    "Heute: " +
    (media.days[t]?.min || 0) +
    " von " +
    dayCap(media, t) +
    " Min.";
  const left = toFull(media, t);
  const modes = selectedModes(media);
  if (mode && modes.length > 1) {
    const remaining = (m: Mode) =>
      media.goals[m]! - modeTime(media, t, m) / 60_000;
    const here = Math.ceil(remaining(mode));
    if (here > 0)
      return today + " · hier noch " + Math.min(here, left) + " Min.";
    const next = modes.find((m) => remaining(m) > 0);
    if (next) return today + " · Weiter mit " + PRACTICE_NAMES[next];
  }
  return today + " · noch " + left + " Min. üben";
}

const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

// 7 fields from Monday to Sunday. The practice fills the field of
// its day until the daily practice, so the child sees why a long day stops
// bringing minutes and a new day brings more.
export function weekFields(media: Media, t: number): HTMLElement {
  const mon = monday(t);
  const box = mk("span", "mdays");
  box.setAttribute("aria-label", "Tage mit Übung");
  DAYS.forEach((name, i) => {
    const day = mon + i;
    const level = fill(media, day, t);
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

// Show the strip only in games that count towards today's reward.
export function renderStrip() {
  const strip = $("mstrip");
  const media = mediaOf(garden);
  const mode = store.mode ?? "garden";
  const on = mediaOn() && !!media.goals[mode];
  strip.hidden = !on;
  if (!on) return;
  const t = today();
  const hint = todayText(media, t, mode);
  const key = [
    weekMinutes(media, t),
    t,
    hint,
    Math.round(fill(media, t) * 20),
  ].join("|");
  if (key === stripKey && strip.childElementCount) return;
  stripKey = key;
  const total = mk("span", "mweek");
  total.append(
    "🎬 Woche: ",
    mk("b", null, String(weekMinutes(media, t))),
    " von " + WEEK_MAX + " Min.",
  );
  strip.replaceChildren(total, weekFields(media, t), mk("span", "mhint", hint));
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
