import type { Garden } from "./garden";

// The media time: the child earns minutes of screen time with the time of
// practice in the pond. The reckoning is simple on purpose, so that the child
// and the parents can follow it:
//
// - The daily practice brings DAY_MAX minutes, and less practice brings its
//   part: with 20 minutes of daily practice, 5 minutes bring 2. More practice
//   on the same day brings nothing more: the day is full.
// - A week from Monday to Sunday brings at most WEEK_MAX minutes, so 5 days
//   with the daily practice fill a week.
//
// The minutes go into the balance at once and stay until the parents redeem
// them.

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
/** a word counts at most this long */
export const WORD_MS = 2 * 60_000;
/** the days that the log keeps */
export const KEEP_DAYS = 60;
/** the balance changes by parents that the log keeps */
export const KEEP_SPENT = 30;

export interface MediaDay {
  /** the time of practice in the pond, in ms */
  ms?: number;
  /** the minutes that went into the balance on this day */
  min: number;
}

export interface Spent {
  day: number;
  /** Positive for redemptions as in older saves, negative for credits. */
  min: number;
}

export interface Media {
  /** the minutes of practice that bring DAY_MAX minutes */
  daily: number;
  days: Record<number, MediaDay>;
  /** all minutes earned or credited */
  earned: number;
  /** all minutes redeemed */
  used: number;
  /** the last manual changes, the newest first */
  spent: Spent[];
  /** the latest day of practice, so that a clock set back brings nothing */
  latest: number;
}

export const freshMedia = (): Media => ({
  daily: DAILY,
  days: {},
  earned: 0,
  used: 0,
  spent: [],
  latest: 0,
});

// Media times saved before the time of practice had a goal in words: they get
// the daily practice. Their days keep the minutes that they brought.
export function mediaOf(garden: Garden): Media {
  const media = (garden.media ||= freshMedia());
  if (typeof media.daily !== "number") setDaily(media, DAILY);
  delete (media as { goal?: number }).goal;
  return media;
}

/** the minutes that the child can still redeem */
export const balance = (media: Media) => media.earned - media.used;

/** the Monday of the week of a day, see dayOf: day 0 is a Thursday */
export const monday = (day: number) => day - ((day + 3) % 7);

/** the minutes of practice in the pond on a day */
export const practiced = (media: Media, day: number) =>
  (media.days[day]?.ms || 0) / 60_000;

/** the minutes that went into the balance in the week of `today`, until `today` */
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
export function fill(media: Media, day: number): number {
  const got = (media.days[day]?.min || 0) / DAY_MAX;
  return Math.min(1, Math.max(practiced(media, day) / media.daily, got));
}

/** the minutes of practice that `day` still needs to bring dayCap, whole */
export function toFull(media: Media, day: number): number {
  const need = (media.daily * dayCap(media, day)) / DAY_MAX;
  return Math.max(0, Math.ceil(need - practiced(media, day) - 1e-9));
}

/** more practice on this day brings nothing: the day is full, or the week */
export const dayFull = (media: Media, day: number) =>
  fill(media, day) >= 1 || (media.days[day]?.min || 0) >= dayCap(media, day);

/** the clock of the device stood on a later day: until then nothing counts */
export const clockBack = (media: Media, today: number) => today < media.latest;

// Time of practice in the pond. The minutes that the day brings go into the
// balance at once; returns them. A day keeps the minutes that it brought
// before, also when they were more, so nothing counts twice.
export function practice(media: Media, ms: number, today: number): number {
  if (ms <= 0 || clockBack(media, today)) return 0;
  media.latest = today;
  const day = (media.days[today] ||= { min: 0 });
  day.ms = (day.ms || 0) + ms;
  const want = dayValue(practiced(media, today), media.daily);
  const gain = Math.min(Math.max(0, want - day.min), weekRoom(media, today));
  day.min += gain;
  media.earned += gain;
  for (const key of Object.keys(media.days)) {
    if (+key <= today - KEEP_DAYS) delete media.days[+key];
  }
  return gain;
}

function recordSpent(media: Media, min: number, day: number) {
  media.spent.unshift({ day, min });
  media.spent.length = Math.min(media.spent.length, KEEP_SPENT);
}

/** Manual credits leave daily and weekly practice rewards unchanged. */
export function credit(media: Media, min: number, today: number) {
  if (
    min <= 0 ||
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(media.earned + min)
  )
    return;
  media.earned += min;
  recordSpent(media, -min, today);
}

/** the parents redeem minutes, at most the balance; returns the minutes */
export function redeem(media: Media, min: number, today: number): number {
  const take = Math.min(Math.round(min), balance(media));
  if (take <= 0) return 0;
  media.used += take;
  recordSpent(media, take, today);
  return take;
}

export function setDaily(media: Media, daily: number) {
  const step = Math.round(daily / DAILY_STEP) * DAILY_STEP;
  media.daily = Math.min(DAILY_MAX, Math.max(DAILY_MIN, step));
}

/** the parents trust the clock of today again */
export function unblock(media: Media, today: number) {
  media.latest = today;
}

// The clock of practice. It runs while the pond shows a word and nothing
// covers it, and it stops IDLE_MS after the last tap or key. A word counts at
// most WORD_MS. Times are in ms, as Date.now().
export interface Clock {
  /** the time until which the clock counted */
  mark: number;
  /** the last tap or key, or the new word */
  active: number;
  /** the time that the word counted */
  word: number;
  /** the clock runs since `mark` */
  on: boolean;
}

export const freshClock = (now: number): Clock => ({
  mark: now,
  active: -Infinity,
  word: 0,
  on: false,
});

/** the time of practice since the last tick; `on` says whether the clock runs from now */
export function tick(clock: Clock, now: number, on: boolean): number {
  let ms = 0;
  if (clock.on) {
    const end = Math.min(now, clock.active + IDLE_MS);
    ms = Math.min(Math.max(0, end - clock.mark), WORD_MS - clock.word);
    clock.word += ms;
  }
  clock.mark = now;
  clock.on = on;
  return ms;
}

/** a tap or a key: call it after tick */
export function touch(clock: Clock, now: number) {
  clock.active = now;
}

/** the pond shows a new word: call it after tick */
export function nextWord(clock: Clock, now: number) {
  clock.word = 0;
  clock.active = now;
}

/** the parents protect the media time and the settings with four digits */
export const validPin = (pin: unknown): pin is string =>
  typeof pin === "string" && /^\d{4}$/.test(pin);

/** the media time is on from the start: until the parents choose their own PIN, it is this one */
export const DEFAULT_PIN = "0000";
