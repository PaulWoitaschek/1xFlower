import type { Fact, Garden } from "./garden";

// The media time: the child earns minutes of screen time in the pond. A word
// counts when its lily grows to a level that it never had before, so a word
// that wilts on purpose and grows again brings nothing, and each word counts
// once a day. The goal of a day brings DAY_MINUTES, and a week from Monday to
// Sunday brings at most WEEK_MINUTES. The minutes stay until the parents
// redeem them.

/** the minutes of a day with the goal */
export const DAY_MINUTES = 10;
/** the most minutes of a week */
export const WEEK_MINUTES = 45;
/** the words of a day for the goal, until the parents choose */
export const GOAL = 6;
export const GOAL_MIN = 2;
export const GOAL_MAX = 30;
/** the days that the log keeps */
export const KEEP_DAYS = 60;
/** the redemptions that the log keeps */
export const KEEP_SPENT = 30;

export interface MediaDay {
  /** the words that counted on this day */
  words: string[];
  /** the goal of the day is reached */
  done: boolean;
  /** the minutes of the day, fewer when the week was full */
  min: number;
}

export interface Spent {
  day: number;
  min: number;
}

export interface Media {
  goal: number;
  days: Record<number, MediaDay>;
  /** all minutes earned */
  earned: number;
  /** all minutes redeemed */
  used: number;
  /** the last redemptions, the newest first */
  spent: Spent[];
  /** the latest day of a word, so that a clock set back brings nothing */
  latest: number;
}

export const freshMedia = (): Media => ({
  goal: GOAL,
  days: {},
  earned: 0,
  used: 0,
  spent: [],
  latest: 0,
});

export const mediaOf = (garden: Garden): Media =>
  (garden.media ||= freshMedia());

/** the minutes that the child can still redeem */
export const balance = (media: Media) => media.earned - media.used;

/** the Monday of the week of a day, see dayOf: day 0 is a Thursday */
export const monday = (day: number) => day - ((day + 3) % 7);

/** the minutes of the week of `today`, until `today` */
export function weekMinutes(media: Media, today: number): number {
  let sum = 0;
  for (let day = monday(today); day <= today; day++)
    sum += media.days[day]?.min || 0;
  return sum;
}

/** the clock of the device stood on a later day: until then nothing counts */
export const clockBack = (media: Media, today: number) => today < media.latest;

export interface Earned {
  /** the word counted for the goal of today */
  counted: boolean;
  /** the words of today */
  words: number;
  goal: number;
  /** this word reached the goal of today */
  reached: boolean;
  /** the minutes that the goal brought */
  minutes: number;
}

// A right first try of a word in the pond. `before` is the level of its lily
// before the word, and `fact` holds the new level.
export function earn(
  media: Media,
  fact: Fact,
  key: string,
  before: number,
  today: number,
): Earned {
  // lilies from the time before the media time: their level is the best so far
  const best = Math.max(fact.best ?? before, before);
  const higher = fact.lvl > best;
  fact.best = Math.max(best, fact.lvl);
  const out = {
    counted: false,
    words: media.days[today]?.words.length || 0,
    goal: media.goal,
    reached: false,
    minutes: 0,
  };
  if (clockBack(media, today)) return out;
  media.latest = today;
  const day = (media.days[today] ||= { words: [], done: false, min: 0 });
  if (!higher || day.words.includes(key)) return out;
  day.words.push(key);
  out.counted = true;
  out.words = day.words.length;
  if (!day.done && day.words.length >= media.goal) {
    day.done = true;
    day.min = Math.max(
      0,
      Math.min(DAY_MINUTES, WEEK_MINUTES - weekMinutes(media, today)),
    );
    media.earned += day.min;
    out.reached = true;
    out.minutes = day.min;
  }
  for (const key of Object.keys(media.days)) {
    if (+key <= today - KEEP_DAYS) delete media.days[+key];
  }
  return out;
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

export function setGoal(media: Media, goal: number) {
  media.goal = Math.min(GOAL_MAX, Math.max(GOAL_MIN, Math.round(goal)));
}

/** the parents trust the clock of today again */
export function unblock(media: Media, today: number) {
  media.latest = today;
}

/** the parents protect the media time and the settings with four digits */
export const validPin = (pin: unknown): pin is string =>
  typeof pin === "string" && /^\d{4}$/.test(pin);

/** the media time is on from the start: until the parents choose their own PIN, it is this one */
export const DEFAULT_PIN = "0000";
