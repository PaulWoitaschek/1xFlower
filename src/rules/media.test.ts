import { describe, expect, it } from "vitest";
import { dayOf, freshGarden } from "./garden";
import {
  balance,
  clockBack,
  DAILY,
  DAILY_MAX,
  DAILY_MIN,
  dayPoints,
  freshClock,
  freshMedia,
  IDLE_MS,
  KEEP_DAYS,
  KEEP_SPENT,
  mediaOf,
  monday,
  nextWord,
  outlook,
  practice,
  redeem,
  setDaily,
  tick,
  touch,
  unblock,
  validPin,
  WEEK_LIMIT,
  weekMinutes,
  weekValue,
  WORD_MS,
  worth,
  type Media,
} from "./media";

const MON = monday(20_000);
const MIN = 60_000;

// `minutes` of practice on each of `days` days from Monday, in steps of a minute.
function week(media: Media, days: number, minutes: number) {
  for (let day = MON; day < MON + days; day++)
    for (let m = 0; m < minutes; m++) practice(media, MIN, day);
}

describe("monday", () => {
  it("finds the Monday of a week", () => {
    // 2026-11-30 is a Monday
    const day = dayOf(new Date(2026, 10, 30, 12).getTime());
    expect(monday(day)).toBe(day);
    expect(monday(day + 6)).toBe(day);
    expect(monday(day - 1)).toBe(day - 7);
  });
});

describe("the reckoning", () => {
  it("gives a day at most one point, the first minutes the most", () => {
    expect(dayPoints(0, 15)).toBe(0);
    expect(dayPoints(5, 15)).toBeCloseTo(0.49, 2);
    expect(dayPoints(15, 15)).toBeCloseTo(0.86, 2);
    expect(dayPoints(50, 15)).toBeCloseTo(1, 2);
  });

  it("brings the minutes of the examples of the spec", () => {
    const examples: [number, number, number][] = [
      [1, 50, 16],
      [2, 25, 28],
      [5, 5, 32],
      [7, 5, 40],
      [5, 10, 42],
      [5, 15, 45],
      [7, 15, 51],
    ];
    for (const [days, minutes, media] of examples) {
      const m = freshMedia();
      week(m, days, minutes);
      expect(weekMinutes(m, MON + 6), days + " × " + minutes).toBe(media);
      expect(balance(m)).toBe(media);
    }
  });

  it("never reaches the limit", () => {
    expect(weekValue(7)).toBeLessThan(WEEK_LIMIT);
    const m = freshMedia();
    week(m, 7, 120);
    expect(weekMinutes(m, MON + 6)).toBeLessThan(WEEK_LIMIT);
  });

  it("brings more for the same time on more days", () => {
    const one = freshMedia();
    week(one, 1, 50);
    const five = freshMedia();
    week(five, 5, 10);
    expect(weekMinutes(five, MON + 6)).toBeGreaterThan(
      weekMinutes(one, MON + 6),
    );
  });

  it("follows the daily practice that the parents chose", () => {
    const m = freshMedia();
    setDaily(m, 10);
    week(m, 5, 10);
    expect(weekMinutes(m, MON + 6)).toBe(45);
  });

  it("starts each week anew", () => {
    const m = freshMedia();
    week(m, 7, 15);
    practice(m, 5 * MIN, MON + 7);
    expect(weekMinutes(m, MON + 7)).toBe(9);
    expect(balance(m)).toBe(51 + 9);
  });
});

describe("practice", () => {
  it("puts the gain into the balance at once", () => {
    const m = freshMedia();
    expect(practice(m, 5 * MIN, MON)).toBe(9);
    expect(practice(m, 10 * MIN, MON)).toBe(6);
    expect(m.days[MON]).toEqual({ ms: 15 * MIN, min: 15 });
    expect(balance(m)).toBe(15);
  });

  it("keeps the minutes that the week brought before, and counts only what goes beyond", () => {
    // a day of the goal in words of the time before
    const m = freshMedia();
    m.days[MON] = { min: 10 };
    m.earned = 10;
    expect(practice(m, 5 * MIN, MON + 1)).toBe(0);
    expect(practice(m, 5 * MIN, MON + 1)).toBe(3);
    expect(weekMinutes(m, MON + 1)).toBe(worth(m, MON + 1));
    expect(balance(m)).toBe(13);
  });

  it("counts nothing while the clock stands before the latest day", () => {
    const m = freshMedia();
    practice(m, 5 * MIN, MON + 10);
    expect(clockBack(m, MON)).toBe(true);
    expect(practice(m, 5 * MIN, MON)).toBe(0);
    expect(m.days[MON]).toBeUndefined();
    unblock(m, MON);
    expect(clockBack(m, MON)).toBe(false);
    expect(practice(m, 5 * MIN, MON)).toBe(9);
  });

  it("forgets old days, but keeps the minutes", () => {
    const m = freshMedia();
    practice(m, 5 * MIN, MON);
    practice(m, 5 * MIN, MON + KEEP_DAYS);
    expect(m.days[MON]).toBeUndefined();
    expect(m.earned).toBe(18);
  });
});

describe("outlook", () => {
  it("shows that a new day brings more than longer today", () => {
    const m = freshMedia();
    expect(outlook(m, MON).today).toBe(9);
    practice(m, 15 * MIN, MON);
    expect(outlook(m, MON)).toEqual({ today: 0, tomorrow: 6 });
  });

  it("starts the next week on Sunday", () => {
    const m = freshMedia();
    week(m, 7, 15);
    expect(outlook(m, MON + 6).tomorrow).toBe(9);
  });
});

describe("the clock", () => {
  it("runs from the word until the next word", () => {
    const c = freshClock(0);
    tick(c, 0, true);
    nextWord(c, 0);
    expect(tick(c, 5000, true)).toBe(5000);
    touch(c, 5000);
    expect(tick(c, 15_000, true)).toBe(10_000);
  });

  it("stops after a while without a tap and runs on with the next tap", () => {
    const c = freshClock(0);
    tick(c, 0, true);
    nextWord(c, 0);
    expect(tick(c, 60_000, true)).toBe(IDLE_MS);
    expect(tick(c, 70_000, true)).toBe(0);
    touch(c, 70_000);
    expect(tick(c, 75_000, true)).toBe(5000);
  });

  it("counts a word at most two minutes", () => {
    const c = freshClock(0);
    tick(c, 0, true);
    nextWord(c, 0);
    let sum = 0;
    for (let t = 10_000; t <= 300_000; t += 10_000) {
      sum += tick(c, t, true);
      touch(c, t);
    }
    expect(sum).toBe(WORD_MS);
    nextWord(c, 300_000);
    expect(tick(c, 305_000, true)).toBe(5000);
  });

  it("stands while something covers the pond", () => {
    const c = freshClock(0);
    tick(c, 0, true);
    nextWord(c, 0);
    expect(tick(c, 3000, false)).toBe(3000);
    expect(tick(c, 10_000, true)).toBe(0);
    touch(c, 10_000);
    expect(tick(c, 12_000, false)).toBe(2000);
  });
});

describe("redeem", () => {
  it("takes at most the balance and keeps the last redemptions", () => {
    const m = freshMedia();
    m.earned = 20;
    expect(redeem(m, 15, MON + 1)).toBe(15);
    expect(redeem(m, 15, MON + 1)).toBe(5);
    expect(redeem(m, 15, MON + 1)).toBe(0);
    expect(balance(m)).toBe(0);
    expect(m.spent).toEqual([
      { day: MON + 1, min: 5 },
      { day: MON + 1, min: 15 },
    ]);
    m.earned = 1000;
    for (let i = 0; i < 40; i++) redeem(m, 1, MON + 2);
    expect(m.spent).toHaveLength(KEEP_SPENT);
  });
});

describe("setDaily", () => {
  it("keeps the daily practice in steps of five minutes in its range", () => {
    const m = freshMedia();
    setDaily(m, 0);
    expect(m.daily).toBe(DAILY_MIN);
    setDaily(m, 99);
    expect(m.daily).toBe(DAILY_MAX);
    setDaily(m, 12);
    expect(m.daily).toBe(10);
  });
});

describe("mediaOf", () => {
  it("gives a media time with a goal in words the daily practice", () => {
    const garden = freshGarden();
    garden.media = {
      goal: 6,
      days: { [MON]: { words: ["Hund"], done: true, min: 10 } },
      earned: 10,
      used: 0,
      spent: [],
      latest: MON,
    } as unknown as Media;
    const m = mediaOf(garden);
    expect(m.daily).toBe(DAILY);
    expect(m).not.toHaveProperty("goal");
    expect(weekMinutes(m, MON)).toBe(10);
  });
});

describe("validPin", () => {
  it("takes four digits", () => {
    expect(validPin("0815")).toBe(true);
    expect(validPin("815")).toBe(false);
    expect(validPin("08a5")).toBe(false);
    expect(validPin(815)).toBe(false);
  });
});
