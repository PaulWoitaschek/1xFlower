import { MODES } from "./diary";
import type { Garden } from "./garden";
import type { Mode } from "./storage";

// The child earns minutes of screen time by practicing in the selected games.
// The reckoning is simple so that both child and parents can follow it:
//
// - The daily practice brings DAY_MAX minutes, and less practice brings its
//   part: with 20 minutes of daily practice, 5 minutes bring 2. More practice
//   on the same day brings nothing more: the day is full.
// - A week from Monday to Sunday brings at most WEEK_MAX minutes, so 5 days
//   with the daily practice fill a week.

/** the minutes that a week brings at most */
export const WEEK_MAX = 45;
/** the days with the daily practice that fill a week */
export const FULL_DAYS = 5;
/** the minutes that a day brings at most */
export const DAY_MAX = WEEK_MAX / FULL_DAYS;
/** the minutes of practice that bring DAY_MAX minutes, until the parents choose */
export const DAILY = 20;
export const DAILY_MIN = 5;
export const DAILY_MAX = 30;
export const DAILY_STEP = 5;
/** without a tap or a key for this long, the clock stops */
export const IDLE_MS = 20_000;
/** a task counts at most this long */
export const TASK_MS = 2 * 60_000;

type ByMode = Partial<Record<Mode, number>>;

export interface MediaDay {
  /** Total practice in ms, including time beyond a game's goal. */
  ms?: number;
  /** Older days with only a total were entirely in the pond. */
  byMode?: ByMode;
  /** Keep past days' fill levels when the parents change the goals. */
  progress?: number;
  /** the minutes that this day brought */
  min: number;
}

export interface Media {
  /** the minutes of practice that bring DAY_MAX minutes */
  daily: number;
  /** Each selected game has a goal in whole minutes. They add up to daily. */
  goals: ByMode;
  days: Record<number, MediaDay>;
  /** the latest day of practice, so that a clock set back brings nothing */
  latest: number;
}

export const freshMedia = (): Media => ({
  daily: DAILY,
  goals: { pond: DAILY },
  days: {},
  latest: 0,
});

function validGoals(media: Media) {
  if (!media.goals) return false;
  let total = 0;
  for (const mode of MODES) {
    const goal = media.goals[mode];
    if (goal === undefined) continue;
    if (!Number.isInteger(goal) || goal < 1) return false;
    total += goal;
  }
  return total === media.daily;
}

// Older saves counted only the pond. Keep their daily goal and awards.
export function mediaOf(garden: Garden): Media {
  const media = (garden.media ||= freshMedia());
  if (
    !Number.isInteger(media.daily) ||
    media.daily < DAILY_MIN ||
    media.daily > DAILY_MAX ||
    media.daily % DAILY_STEP !== 0
  )
    media.daily = DAILY;
  if (!validGoals(media)) media.goals = { pond: media.daily };
  // Older saves also tracked a running balance and manual transactions.
  const legacy = media as Media &
    Partial<Record<"goal" | "earned" | "used" | "spent", unknown>>;
  delete legacy.goal;
  delete legacy.earned;
  delete legacy.used;
  delete legacy.spent;
  return media;
}

/** the Monday of the week of a day, see dayOf: day 0 is a Thursday */
export const monday = (day: number) => day - ((day + 3) % 7);

export const selectedModes = (media: Media) =>
  MODES.filter((mode) => media.goals[mode]);

/** Practice in a single game, including time beyond its goal, in ms. */
export function modeTime(media: Media, day: number, mode: Mode): number {
  const entry = media.days[day];
  if (!entry?.byMode) return mode === "pond" ? entry?.ms || 0 : 0;
  return entry.byMode[mode] || 0;
}

/** Only practice up to each game's goal contributes to today's reward. */
export function practiced(media: Media, day: number): number {
  let ms = 0;
  for (const mode of selectedModes(media))
    ms += Math.min(modeTime(media, day, mode), media.goals[mode]! * 60_000);
  return ms / 60_000;
}

/** the minutes that were earned in the week of `today`, until `today` */
export function weekMinutes(media: Media, today: number): number {
  let sum = 0;
  for (let day = monday(today); day <= today; day++)
    sum += media.days[day]?.min || 0;
  return sum;
}

/** the minutes that a day with this practice brings, before the limit of the week */
export const dayValue = (minutes: number, daily: number) =>
  Math.floor((DAY_MAX * Math.min(minutes, daily)) / daily + 1e-9);

/** the minutes that the week of `day` can still bring, until `day` */
export const weekRoom = (media: Media, day: number) =>
  Math.max(0, WEEK_MAX - weekMinutes(media, day));

/** the minutes that `day` brings at most: DAY_MAX, or less when the week is nearly full */
export const dayCap = (media: Media, day: number) =>
  Math.min(DAY_MAX, (media.days[day]?.min || 0) + weekRoom(media, day));

/**
 * How full a day is, from 0 to 1: the part of the daily practice. A day of a
 * media time saved before this reckoning is full when it brought DAY_MAX.
 */
export function fill(media: Media, day: number, today = day): number {
  const entry = media.days[day];
  if (!entry) return 0;
  const progress =
    day === today
      ? practiced(media, day) / media.daily
      : (entry.progress ?? (entry.ms || 0) / 60_000 / media.daily);
  return Math.min(1, Math.max(progress, entry.min / DAY_MAX));
}

/** the minutes of practice that `day` still needs to bring dayCap, whole */
export function toFull(media: Media, day: number): number {
  const need = (media.daily * dayCap(media, day)) / DAY_MAX;
  return Math.max(0, Math.ceil(need - practiced(media, day) - 1e-9));
}

/** more practice on this day brings nothing: the day is full, or the week */
export const dayFull = (media: Media, day: number, today = day) =>
  fill(media, day, today) >= 1 ||
  (media.days[day]?.min || 0) >= dayCap(media, day);

/** the clock of the device stood on a later day: until then nothing counts */
export const clockBack = (media: Media, today: number) => today < media.latest;

// Return only newly earned minutes, keeping previous awards even under older rules.
export function practice(
  media: Media,
  ms: number,
  today: number,
  mode: Mode = "pond",
): number {
  if (ms <= 0 || !media.goals[mode] || clockBack(media, today)) return 0;
  media.latest = today;
  const day = (media.days[today] ||= { min: 0 });
  const times = (day.byMode ??= day.ms ? { pond: day.ms } : {});
  times[mode] = (times[mode] || 0) + ms;
  day.ms = (day.ms || 0) + ms;
  const minutes = practiced(media, today);
  day.progress = minutes / media.daily;
  const want = dayValue(minutes, media.daily);
  const gain = Math.min(Math.max(0, want - day.min), weekRoom(media, today));
  day.min += gain;
  return gain;
}

export function setDaily(media: Media, daily: number) {
  const step = Math.round(daily / DAILY_STEP) * DAILY_STEP;
  media.daily = Math.min(DAILY_MAX, Math.max(DAILY_MIN, step));
  splitDaily(media, selectedModes(media));
}

/** Divide the daily total evenly, giving any leftover minutes to the first games. */
function splitDaily(media: Media, modes: Mode[]) {
  const each = Math.floor(media.daily / modes.length);
  const extra = media.daily % modes.length;
  media.goals = {};
  modes.forEach((mode, i) => (media.goals[mode] = each + (i < extra ? 1 : 0)));
}

export function toggleMode(media: Media, mode: Mode) {
  const modes = MODES.filter((m) =>
    m === mode ? !media.goals[m] : media.goals[m],
  );
  if (modes.length) splitDaily(media, modes);
}

/** Move one minute between games, keeping at least one for each. */
export function adjustGoal(media: Media, mode: Mode, delta: 1 | -1) {
  const goals = media.goals;
  if (!goals[mode] || goals[mode] + delta < 1) return;
  const others = selectedModes(media).filter((other) => other !== mode);
  // Take from the largest goal or give to the smallest.
  const other = others.sort((a, b) => delta * (goals[b]! - goals[a]!))[0];
  if (!other || goals[other]! - delta < 1) return;
  goals[mode] += delta;
  goals[other]! -= delta;
}

/** the parents trust the clock of today again */
export function unblock(media: Media, today: number) {
  media.latest = today;
}

// The clock of practice. It runs while the game shows a task and nothing
// covers it, and it stops IDLE_MS after the last tap or key. A task counts at
// most TASK_MS. Times are in ms, as Date.now().
export interface Clock {
  /** the time until which the clock counted */
  mark: number;
  /** the last tap or key, or the new task */
  active: number;
  /** the time that the task counted */
  task: number;
  /** the clock runs since `mark` */
  on: boolean;
}

export const freshClock = (now: number): Clock => ({
  mark: now,
  active: -Infinity,
  task: 0,
  on: false,
});

/** the time of practice since the last tick; `on` says whether the clock runs from now */
export function tick(clock: Clock, now: number, on: boolean): number {
  let ms = 0;
  if (clock.on) {
    const end = Math.min(now, clock.active + IDLE_MS);
    ms = Math.min(Math.max(0, end - clock.mark), TASK_MS - clock.task);
    clock.task += ms;
  }
  clock.mark = now;
  clock.on = on;
  return ms;
}

/** a tap or a key: call it after tick */
export function touch(clock: Clock, now: number) {
  clock.active = now;
}

/** the game shows a new task: call it after tick */
export function nextTask(clock: Clock, now: number) {
  clock.task = 0;
  clock.active = now;
}

/** the parents protect the media time and the settings with four digits */
export const validPin = (pin: unknown): pin is string =>
  typeof pin === "string" && /^\d{4}$/.test(pin);

/** the media time is on from the start: until the parents choose their own PIN, it is this one */
export const DEFAULT_PIN = "0000";
