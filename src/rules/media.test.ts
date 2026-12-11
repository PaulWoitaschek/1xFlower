import { describe, expect, it } from "vitest";
import { dayOf, freshGarden } from "./garden";
import {
  balance,
  clockBack,
  DAILY,
  DAILY_MAX,
  DAILY_MIN,
  DAY_MAX,
  dayCap,
  dayFull,
  dayValue,
  fill,
  freshClock,
  freshMedia,
  IDLE_MS,
  KEEP_DAYS,
  KEEP_SPENT,
  mediaOf,
  monday,
  nextWord,
  practice,
  redeem,
  setDaily,
  tick,
  toFull,
  touch,
  unblock,
  validPin,
  WEEK_MAX,
  weekMinutes,
  weekRoom,
  WORD_MS,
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
  it("brings DAY_MAX for the daily practice, and less practice its part", () => {
    expect(DAY_MAX).toBe(9);
    expect(dayValue(0, 15)).toBe(0);
    expect(dayValue(5, 15)).toBe(3);
    expect(dayValue(10, 15)).toBe(6);
    expect(dayValue(12, 15)).toBe(7);
    expect(dayValue(15, 15)).toBe(9);
    expect(dayValue(50, 15)).toBe(9);
  });

  it("brings the minutes of the examples of the spec", () => {
    const examples: [number, number, number][] = [
      [1, 50, 9],
      [2, 25, 18],
      [5, 5, 10],
      [7, 5, 14],
      [5, 10, 20],
      [5, 20, 45],
      [7, 20, 45],
    ];
    for (const [days, minutes, media] of examples) {
      const m = freshMedia();
      week(m, days, minutes);
      expect(weekMinutes(m, MON + 6), days + " × " + minutes).toBe(media);
      expect(balance(m)).toBe(media);
    }
  });

  it("brings at most WEEK_MAX in a week", () => {
    const m = freshMedia();
    week(m, 7, 120);
    expect(weekMinutes(m, MON + 6)).toBe(WEEK_MAX);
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
    week(m, 7, 20);
    practice(m, 5 * MIN, MON + 7);
    expect(weekMinutes(m, MON + 7)).toBe(2);
    expect(balance(m)).toBe(45 + 2);
  });
});

describe("practice", () => {
  it("puts the gain into the balance at once", () => {
    const m = freshMedia();
    expect(practice(m, 5 * MIN, MON)).toBe(2);
    expect(practice(m, 10 * MIN, MON)).toBe(4);
    expect(practice(m, 10 * MIN, MON)).toBe(3);
    expect(practice(m, 10 * MIN, MON)).toBe(0);
    expect(m.days[MON]).toEqual({ ms: 35 * MIN, min: 9 });
    expect(balance(m)).toBe(9);
  });

  it("keeps the minutes that a day brought before, and counts only what goes beyond", () => {
    // a day of the reckoning before, which brought more than DAY_MAX
    const m = freshMedia();
    m.days[MON] = { ms: 12 * MIN, min: 14 };
    m.earned = 14;
    expect(dayFull(m, MON)).toBe(true);
    expect(practice(m, 5 * MIN, MON)).toBe(0);
    expect(m.days[MON].min).toBe(14);
    expect(practice(m, 5 * MIN, MON + 1)).toBe(2);
    expect(balance(m)).toBe(16);
  });

  it("fills the week only up to WEEK_MAX", () => {
    const m = freshMedia();
    m.days[MON] = { min: 40 };
    m.earned = 40;
    expect(dayCap(m, MON + 1)).toBe(5);
    expect(toFull(m, MON + 1)).toBe(12);
    expect(practice(m, 15 * MIN, MON + 1)).toBe(5);
    expect(dayFull(m, MON + 1)).toBe(true);
    expect(weekRoom(m, MON + 1)).toBe(0);
  });

  it("counts nothing while the clock stands before the latest day", () => {
    const m = freshMedia();
    practice(m, 5 * MIN, MON + 10);
    expect(clockBack(m, MON)).toBe(true);
    expect(practice(m, 5 * MIN, MON)).toBe(0);
    expect(m.days[MON]).toBeUndefined();
    unblock(m, MON);
    expect(clockBack(m, MON)).toBe(false);
    expect(practice(m, 5 * MIN, MON)).toBe(2);
  });

  it("forgets old days, but keeps the minutes", () => {
    const m = freshMedia();
    practice(m, 5 * MIN, MON);
    practice(m, 5 * MIN, MON + KEEP_DAYS);
    expect(m.days[MON]).toBeUndefined();
    expect(m.earned).toBe(4);
  });
});

describe("the fill of a day", () => {
  it("fills with the part of the daily practice, and is full with it", () => {
    const m = freshMedia();
    expect(fill(m, MON)).toBe(0);
    expect(toFull(m, MON)).toBe(20);
    practice(m, 5 * MIN, MON);
    expect(fill(m, MON)).toBeCloseTo(1 / 4, 5);
    expect(toFull(m, MON)).toBe(15);
    expect(dayFull(m, MON)).toBe(false);
    practice(m, 15 * MIN, MON);
    expect(dayFull(m, MON)).toBe(true);
    expect(fill(m, MON)).toBe(1);
    expect(toFull(m, MON)).toBe(0);
  });

  it("shows the week of Milan: 12 minutes on Wednesday, 25 on Thursday", () => {
    const m = freshMedia();
    practice(m, 12 * MIN, MON + 2);
    for (let i = 0; i < 25; i++) practice(m, MIN, MON + 3);
    expect(m.days[MON + 2].min).toBe(5);
    expect(m.days[MON + 3].min).toBe(9);
    expect(weekMinutes(m, MON + 3)).toBe(14);
    expect(dayFull(m, MON + 2)).toBe(false);
    expect(dayFull(m, MON + 3)).toBe(true);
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
