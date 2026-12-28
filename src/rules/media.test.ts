import { describe, expect, it } from "vitest";
import { dayOf, freshGarden } from "./garden";
import {
  adjustGoal,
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
  mediaOf,
  modeTime,
  monday,
  nextTask,
  practice,
  practiced,
  selectedModes,
  setDaily,
  tick,
  toFull,
  toggleMode,
  touch,
  unblock,
  validPin,
  WEEK_MAX,
  weekMinutes,
  weekRoom,
  TASK_MS,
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
    expect(weekMinutes(m, MON + 6)).toBe(45);
  });
});

describe("practice", () => {
  it("records the gain on the same day", () => {
    const m = freshMedia();
    expect(practice(m, 5 * MIN, MON)).toBe(2);
    expect(practice(m, 10 * MIN, MON)).toBe(4);
    expect(practice(m, 10 * MIN, MON)).toBe(3);
    expect(practice(m, 10 * MIN, MON)).toBe(0);
    expect(m.days[MON]).toMatchObject({ ms: 35 * MIN, min: 9 });
    expect(modeTime(m, MON, "pond")).toBe(35 * MIN);
    expect(weekMinutes(m, MON)).toBe(9);
  });

  it("keeps the minutes that a day brought before, and counts only what goes beyond", () => {
    // a day of the reckoning before, which brought more than DAY_MAX
    const m = freshMedia();
    m.days[MON] = { ms: 12 * MIN, min: 14 };
    expect(dayFull(m, MON)).toBe(true);
    expect(practice(m, 5 * MIN, MON)).toBe(0);
    expect(m.days[MON].min).toBe(14);
    expect(practice(m, 5 * MIN, MON + 1)).toBe(2);
    expect(weekMinutes(m, MON + 1)).toBe(16);
  });

  it("fills the week only up to WEEK_MAX", () => {
    const m = freshMedia();
    m.days[MON] = { min: 40 };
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

  it("keeps earlier weeks after a long break", () => {
    const m = freshMedia();
    practice(m, 5 * MIN, MON);
    practice(m, 5 * MIN, MON + 70);
    expect(weekMinutes(m, MON + 6)).toBe(2);
    expect(weekMinutes(m, MON + 70)).toBe(2);
  });
});

describe("daily practice by game", () => {
  function gardenAndMarket() {
    const m = freshMedia();
    toggleMode(m, "garden");
    toggleMode(m, "pond");
    toggleMode(m, "market");
    return m;
  }

  it("counts only selected games and rounds down after combining their capped times", () => {
    const m = gardenAndMarket();
    expect(m.goals).toEqual({ garden: 10, market: 10 });
    expect(practice(m, 30 * MIN, MON, "pond")).toBe(0);
    expect(m.days[MON]).toBeUndefined();
    expect(m.latest).toBe(0);
    expect(practice(m, 20 * MIN, MON, "garden")).toBe(4);
    expect(fill(m, MON)).toBe(0.5);
    expect(toFull(m, MON)).toBe(10);
    expect(dayFull(m, MON)).toBe(false);
    expect(practice(m, 10 * MIN - 1, MON, "market")).toBe(4);
    expect(practice(m, 1, MON, "market")).toBe(1);
    expect(dayFull(m, MON)).toBe(true);
    expect(practiced(m, MON)).toBe(20);
    expect(m.days[MON].ms).toBe(30 * MIN);
    expect(practiced(m, MON + 1)).toBe(0);
  });

  it("moves minutes without changing the daily total or dropping a game", () => {
    const m = gardenAndMarket();
    adjustGoal(m, "garden", 1);
    adjustGoal(m, "market", -1);
    expect(m.goals).toEqual({ garden: 12, market: 8 });
    for (let i = 0; i < 10; i++) adjustGoal(m, "garden", 1);
    expect(m.goals).toEqual({ garden: 19, market: 1 });
    adjustGoal(m, "market", -1);
    adjustGoal(m, "pond", 1);
    expect(m.goals).toEqual({ garden: 19, market: 1 });
    toggleMode(m, "garden");
    toggleMode(m, "market");
    adjustGoal(m, "market", -1);
    expect(m.goals).toEqual({ market: 20 });
  });

  it("shares odd totals in whole minutes and supports all five games", () => {
    const m = gardenAndMarket();
    setDaily(m, 15);
    expect(m.goals).toEqual({ garden: 8, market: 7 });
    for (const mode of ["pond", "orchard", "farm"] as const)
      toggleMode(m, mode);
    setDaily(m, 5);
    expect(selectedModes(m)).toHaveLength(5);
    for (const mode of selectedModes(m)) {
      expect(m.goals[mode]).toBe(1);
      practice(m, 2 * MIN, MON, mode);
    }
    expect(m.days[MON].min).toBe(DAY_MAX);
  });

  it("keeps earlier fill levels and earned minutes when the goals change", () => {
    const m = gardenAndMarket();
    practice(m, 24 * MIN, MON, "garden");
    practice(m, 10 * MIN, MON + 1, "market");
    toggleMode(m, "market");
    expect(fill(m, MON, MON + 1)).toBe(0.5);
    expect(dayFull(m, MON, MON + 1)).toBe(false);
    expect(practice(m, 10 * MIN, MON + 1, "garden")).toBe(0);
    expect(practice(m, 10 * MIN, MON + 1, "garden")).toBe(5);
    expect(weekMinutes(m, MON + 1)).toBe(13);
  });

  it("attributes older totals to the pond without losing or doubling minutes", () => {
    const garden = freshGarden();
    garden.media = {
      daily: 15,
      latest: MON,
      days: { [MON]: { min: 3, ms: 5 * MIN } },
    } as Media;
    const m = mediaOf(garden);
    expect(m.goals).toEqual({ pond: 15 });
    toggleMode(m, "garden");
    expect(modeTime(m, MON, "garden")).toBe(0);
    expect(modeTime(m, MON, "pond")).toBe(5 * MIN);
    expect(practice(m, 8 * MIN, MON, "garden")).toBe(4);
    expect(modeTime(m, MON, "pond")).toBe(5 * MIN);
    expect(practice(m, 2 * MIN, MON, "pond")).toBe(2);
    expect(m.days[MON].min).toBe(9);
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
  it("runs from the task until the next task", () => {
    const c = freshClock(0);
    tick(c, 0, true);
    nextTask(c, 0);
    expect(tick(c, 5000, true)).toBe(5000);
    touch(c, 5000);
    expect(tick(c, 15_000, true)).toBe(10_000);
  });

  it("stops after a while without a tap and runs on with the next tap", () => {
    const c = freshClock(0);
    tick(c, 0, true);
    nextTask(c, 0);
    expect(tick(c, 60_000, true)).toBe(IDLE_MS);
    expect(tick(c, 70_000, true)).toBe(0);
    touch(c, 70_000);
    expect(tick(c, 75_000, true)).toBe(5000);
  });

  it("counts a task at most two minutes", () => {
    const c = freshClock(0);
    tick(c, 0, true);
    nextTask(c, 0);
    let sum = 0;
    for (let t = 10_000; t <= 300_000; t += 10_000) {
      sum += tick(c, t, true);
      touch(c, t);
    }
    expect(sum).toBe(TASK_MS);
    nextTask(c, 300_000);
    expect(tick(c, 305_000, true)).toBe(5000);
  });

  it("stands while something covers the task", () => {
    const c = freshClock(0);
    tick(c, 0, true);
    nextTask(c, 0);
    expect(tick(c, 3000, false)).toBe(3000);
    expect(tick(c, 10_000, true)).toBe(0);
    touch(c, 10_000);
    expect(tick(c, 12_000, false)).toBe(2000);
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
  it("falls back to the pond if a backup has an unusable split", () => {
    const garden = freshGarden();
    const media = mediaOf(garden);
    for (const goals of [{}, { garden: 8 }, { pond: -1, market: 21 }]) {
      media.goals = goals;
      expect(mediaOf(garden).goals).toEqual({ pond: DAILY });
    }
  });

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
    for (const key of ["goal", "earned", "used", "spent"])
      expect(m).not.toHaveProperty(key);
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
