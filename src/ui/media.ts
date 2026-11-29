import { validPin, type Earned } from "../rules/media";
import { $ } from "./dom";
import { haptic } from "./haptics";
import { sfx } from "./sound";
import { save, store } from "./state";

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

/** the line under a right word of the pond, about the goal of the day */
export function mediaLine(earned: Earned | null): string {
  if (!earned?.counted) return "";
  const text = earned.reached
    ? earned.minutes
      ? "🎬 Tagesziel geschafft: +" + earned.minutes + " Minuten Medienzeit!"
      : "🎬 Tagesziel geschafft! Die Medienzeit dieser Woche ist schon voll."
    : earned.words < earned.goal
      ? "🎬 " + earned.words + " von " + earned.goal + " Wörtern für heute"
      : "";
  return text ? '<span class="sub media">' + text + "</span>" : "";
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
