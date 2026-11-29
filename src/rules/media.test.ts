import { describe, expect, it } from "vitest";
import { dayOf, type Fact } from "./garden";
import {
  balance,
  clockBack,
  DAY_MINUTES,
  earn,
  freshMedia,
  GOAL_MAX,
  GOAL_MIN,
  KEEP_DAYS,
  KEEP_SPENT,
  monday,
  redeem,
  setGoal,
  unblock,
  validPin,
  WEEK_MINUTES,
  weekMinutes,
  type Media,
} from "./media";

const MON = monday(20_000);

const lily = (lvl: number, best?: number): Fact => ({
  lvl,
  seen: 1,
  right: lvl,
  wrong: 0,
  wilt: false,
  grown: 0,
  best,
});

// A word that is right at the first try and lets its lily grow by one level.
function grow(media: Media, fact: Fact, key: string, day: number) {
  const before = fact.lvl;
  fact.lvl++;
  return earn(media, fact, key, before, day);
}

// `count` new words that grow on `day`.
function goal(media: Media, day: number, count = media.goal) {
  let last;
  for (let i = 0; i < count; i++)
    last = grow(media, lily(0), day + "w" + i, day);
  return last!;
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

describe("earn", () => {
  it("counts a word whose lily grows higher than before", () => {
    const media = freshMedia();
    const fact = lily(0);
    const result = grow(media, fact, "Hund", MON);
    expect(result).toMatchObject({ counted: true, words: 1, reached: false });
    expect(fact.best).toBe(1);
  });

  it("counts each word once a day", () => {
    const media = freshMedia();
    const fact = lily(0);
    grow(media, fact, "Hund", MON);
    expect(grow(media, fact, "Hund", MON).counted).toBe(false);
    expect(fact.best).toBe(2);
    expect(media.days[MON].words).toEqual(["Hund"]);
    expect(grow(media, fact, "Hund", MON + 1).counted).toBe(true);
  });

  it("does not count a lily that wilted and grows again", () => {
    const media = freshMedia();
    const fact = lily(2, 3);
    expect(grow(media, fact, "Hund", MON).counted).toBe(false);
    expect(grow(media, fact, "Hund", MON + 1).counted).toBe(true);
    expect(fact.best).toBe(4);
  });

  it("takes the level of a lily from the time before as its best", () => {
    const media = freshMedia();
    const fact = lily(3);
    expect(earn(media, fact, "Hund", 3, MON).counted).toBe(false);
    expect(fact.best).toBe(3);
  });

  it("does not count a lily that did not grow", () => {
    const media = freshMedia();
    const fact = lily(4, 4);
    expect(earn(media, fact, "Hund", 4, MON).counted).toBe(false);
  });

  it("brings the minutes of a day with the goal, once", () => {
    const media = freshMedia();
    const last = goal(media, MON);
    expect(last).toMatchObject({ reached: true, minutes: DAY_MINUTES });
    expect(balance(media)).toBe(DAY_MINUTES);
    const more = grow(media, lily(0), "Katze", MON);
    expect(more).toMatchObject({ counted: true, reached: false, minutes: 0 });
    expect(balance(media)).toBe(DAY_MINUTES);
  });

  it("brings at most the minutes of a full week", () => {
    const media = freshMedia();
    for (let day = MON; day < MON + 7; day++) goal(media, day);
    expect(weekMinutes(media, MON + 6)).toBe(WEEK_MINUTES);
    expect(media.days[MON + 4].min).toBe(WEEK_MINUTES - 4 * DAY_MINUTES);
    expect(media.days[MON + 5]).toMatchObject({ done: true, min: 0 });
    expect(balance(media)).toBe(WEEK_MINUTES);
    const next = goal(media, MON + 7);
    expect(next.minutes).toBe(DAY_MINUTES);
    expect(weekMinutes(media, MON + 7)).toBe(DAY_MINUTES);
  });

  it("uses the goal that the parents chose", () => {
    const media = freshMedia();
    setGoal(media, 3);
    expect(goal(media, MON, 2).reached).toBe(false);
    expect(grow(media, lily(0), "Katze", MON).reached).toBe(true);
  });

  it("counts nothing while the clock stands before the latest day", () => {
    const media = freshMedia();
    goal(media, MON + 10);
    const back = grow(media, lily(0), "Hund", MON);
    expect(clockBack(media, MON)).toBe(true);
    expect(back.counted).toBe(false);
    expect(goal(media, MON).reached).toBe(false);
    expect(balance(media)).toBe(DAY_MINUTES);
    unblock(media, MON);
    expect(clockBack(media, MON)).toBe(false);
    expect(goal(media, MON).reached).toBe(true);
  });

  it("forgets old days, but keeps the minutes", () => {
    const media = freshMedia();
    goal(media, MON);
    goal(media, MON + KEEP_DAYS);
    expect(media.days[MON]).toBeUndefined();
    expect(media.earned).toBe(2 * DAY_MINUTES);
  });
});

describe("redeem", () => {
  it("takes at most the balance and keeps the last redemptions", () => {
    const media = freshMedia();
    goal(media, MON);
    goal(media, MON + 1);
    expect(redeem(media, 15, MON + 1)).toBe(15);
    expect(redeem(media, 15, MON + 1)).toBe(5);
    expect(redeem(media, 15, MON + 1)).toBe(0);
    expect(balance(media)).toBe(0);
    expect(media.spent).toEqual([
      { day: MON + 1, min: 5 },
      { day: MON + 1, min: 15 },
    ]);
    media.earned = 1000;
    for (let i = 0; i < 40; i++) redeem(media, 1, MON + 2);
    expect(media.spent).toHaveLength(KEEP_SPENT);
  });
});

describe("setGoal", () => {
  it("keeps the goal in its range", () => {
    const media = freshMedia();
    setGoal(media, 0);
    expect(media.goal).toBe(GOAL_MIN);
    setGoal(media, 99);
    expect(media.goal).toBe(GOAL_MAX);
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
