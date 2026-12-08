import type { Garden } from "./garden";

// The media time: the child earns minutes of screen time with the time of
// practice in the pond. The reckoning has two steps, and both grow flatter
// the more the child practices:
//
// - A day brings at most 1 point, and its first minutes count the most:
//   points of a day = 1 − e^(−minutes / (daily / 2))
// - The points of a week from Monday to Sunday give its minutes:
//   minutes of a week = WEEK_LIMIT · (1 − e^(−points / WEEK_SCALE))
//
// So 5 days with the daily practice bring 45 minutes, more practice always
// brings a bit more, and a week never reaches WEEK_LIMIT. When the minutes of
// the week rise, the gain goes into the balance at once. The minutes stay
// until the parents redeem them.

/** the minutes that a week comes near, but never reaches */
export const WEEK_LIMIT = 60;
/** chosen so that 5 days with the daily practice bring 45 minutes */
export const WEEK_SCALE = 3.12;
/** the minutes of practice a day, until the parents choose */
export const DAILY = 15;
export const DAILY_MIN = 5;
export const DAILY_MAX = 30;
export const DAILY_STEP = 5;
/** without a tap or a key for this long, the clock stops */
export const IDLE_MS = 20_000;
/** a word counts at most this long */
export const WORD_MS = 2 * 60_000;
/** the days that the log keeps */
export const KEEP_DAYS = 60;
/** the redemptions that the log keeps */
export const KEEP_SPENT = 30;

export interface MediaDay {
  /** the time of practice in the pond, in ms */
  ms?: number;
  /** the minutes that went into the balance on this day */
  min: number;
}

export interface Spent {
  day: number;
  min: number;
}

export interface Media {
  /** the minutes of practice a day: 5 days with them bring 45 minutes */
  daily: number;
  days: Record<number, MediaDay>;
  /** all minutes earned */
  earned: number;
  /** all minutes redeemed */
  used: number;
  /** the last redemptions, the newest first */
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

/** the points of a day with this practice, at most 1 */
export const dayPoints = (minutes: number, daily: number) =>
  1 - Math.exp(-minutes / (daily / 2));

/** the minutes of a week with these points, rounded */
export const weekValue = (points: number) =>
  Math.round(WEEK_LIMIT * (1 - Math.exp(-points / WEEK_SCALE)));

/** the minutes of the week of `day`, until `day`, with `more` minutes of practice on `day` */
export function worth(media: Media, day: number, more = 0): number {
  let points = 0;
  for (let d = monday(day); d <= day; d++)
    points += dayPoints(
      practiced(media, d) + (d === day ? more : 0),
      media.daily,
    );
  return weekValue(points);
}

/** what 5 more minutes of practice bring: today, and tomorrow */
export function outlook(media: Media, today: number) {
  const gain = (day: number) =>
    Math.max(0, worth(media, day, 5) - weekMinutes(media, day));
  return { today: gain(today), tomorrow: gain(today + 1) };
}

/** the clock of the device stood on a later day: until then nothing counts */
export const clockBack = (media: Media, today: number) => today < media.latest;

// Time of practice in the pond. The minutes of the week that it adds go into
// the balance at once; returns them. Minutes that the week brought before
// stay: only what goes beyond them counts, so nothing counts twice.
export function practice(media: Media, ms: number, today: number): number {
  if (ms <= 0 || clockBack(media, today)) return 0;
  media.latest = today;
  const day = (media.days[today] ||= { min: 0 });
  day.ms = (day.ms || 0) + ms;
  const gain = Math.max(0, worth(media, today) - weekMinutes(media, today));
  day.min += gain;
  media.earned += gain;
  for (const key of Object.keys(media.days)) {
    if (+key <= today - KEEP_DAYS) delete media.days[+key];
  }
  return gain;
}

/** the parents redeem minutes, at most the balance; returns the minutes */
export function redeem(media: Media, min: number, today: number): number {
  const take = Math.min(Math.round(min), balance(media));
  if (take <= 0) return 0;
  media.used += take;
  media.spent.unshift({ day: today, min: take });
  media.spent.length = Math.min(media.spent.length, KEEP_SPENT);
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
