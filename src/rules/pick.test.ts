import { describe, expect, it } from "vitest";
import { gardenWith } from "./fixtures";
import { allKeys, freshGarden } from "./garden";
import { nothingGrows, pickNext, weight, type Queue } from "./pick";

const DAY = 20_000;

const queue = (changes: Partial<Queue> = {}): Queue => ({
  qn: 1,
  last: null,
  comeback: [],
  water: [],
  ...changes,
});

describe("weight", () => {
  it("makes a wilted plant the most likely task", () => {
    const wilted = {
      lvl: 0,
      seen: 3,
      right: 1,
      wrong: 2,
      wilt: true,
      grown: 0,
    };
    expect(weight(wilted, DAY)).toBe(16);
    expect(weight({ ...wilted, wrong: 9 }, DAY)).toBe(22);
  });

  it("makes a task rarer with each level", () => {
    const levels = [0, 1, 2, 3, 4].map((lvl) =>
      weight(
        { lvl, seen: 1, right: lvl, wrong: 0, wilt: false, grown: 0 },
        DAY,
      ),
    );
    expect(levels).toEqual([7, 5, 3, 1.4, 0.5]);
  });

  it("makes a plant rare on the day it can not grow", () => {
    const bud = { lvl: 3, seen: 3, right: 3, wrong: 0, wilt: false };
    expect(weight({ ...bud, grown: DAY }, DAY)).toBe(0.5);
    expect(weight({ ...bud, grown: DAY - 1 }, DAY)).toBe(1.4);
    const young = { ...bud, lvl: 1, grown: DAY };
    expect(weight(young, DAY)).toBe(5);
  });

  it("gives a new task a middle weight", () => {
    expect(weight(undefined, DAY)).toBe(2.5);
  });
});

describe("pickNext", () => {
  it("can pick all 100 tasks from the start", () => {
    const garden = freshGarden();
    const tasks = Array.from({ length: 100 }, (_, i) =>
      pickNext(garden, queue(), DAY, () => (i + 0.5) / 100),
    );
    expect(tasks).toEqual(allKeys());
  });

  it("picks by weight", () => {
    const garden = gardenWith({ "1x1": 0, "1x2": 4 });
    garden.facts["1x1"].wilt = true;
    garden.facts["1x1"].wrong = 1;
    const total = 14 + 0.5 + 98 * 2.5;
    expect(pickNext(garden, queue(), DAY, () => 13.9 / total)).toBe("1x1");
    expect(pickNext(garden, queue(), DAY, () => 14.1 / total)).toBe("1x2");
    expect(pickNext(garden, queue(), DAY, () => 14.6 / total)).toBe("1x3");
  });

  it("does not ask the same task two times in a row", () => {
    const garden = freshGarden();
    expect(pickNext(garden, queue({ last: "1x1" }), DAY, () => 0)).toBe("1x2");
  });

  it("brings a task with an error back when it is due", () => {
    const garden = freshGarden();
    const waiting = queue({ qn: 4, comeback: [{ key: "7x8", due: 5 }] });
    expect(pickNext(garden, waiting, DAY, () => 0)).toBe("1x1");
    waiting.qn = 5;
    expect(pickNext(garden, waiting, DAY, () => 0)).toBe("7x8");
    expect(waiting.comeback).toEqual([]);
  });

  it("holds a due task back when it was the last task", () => {
    const garden = freshGarden();
    const waiting = queue({
      qn: 5,
      last: "7x8",
      comeback: [{ key: "7x8", due: 5 }],
    });
    expect(pickNext(garden, waiting, DAY, () => 0)).toBe("1x1");
    expect(waiting.comeback).toHaveLength(1);
  });

  it("asks the thirsty blooms before all other tasks", () => {
    const garden = freshGarden();
    const waiting = queue({
      qn: 5,
      water: ["3x4", "9x9"],
      comeback: [{ key: "7x8", due: 5 }],
    });
    expect(pickNext(garden, waiting, DAY, () => 0)).toBe("3x4");
    expect(pickNext(garden, waiting, DAY, () => 0)).toBe("9x9");
    expect(pickNext(garden, waiting, DAY, () => 0)).toBe("7x8");
  });

  it("skips a thirsty bloom when it was the last task", () => {
    const garden = freshGarden();
    const waiting = queue({ last: "3x4", water: ["3x4", "9x9"] });
    expect(pickNext(garden, waiting, DAY, () => 0)).toBe("9x9");
    expect(waiting.water).toEqual([]);
  });
});

describe("nothingGrows", () => {
  const restingGarden = () => {
    const garden = gardenWith({
      ...Object.fromEntries(allKeys().map((key) => [key, 2])),
      "3x9": 4,
      "3x10": 3,
    });
    for (const fact of Object.values(garden.facts)) fact.grown = DAY;
    return garden;
  };

  it("is true when each plant rests or blooms", () => {
    expect(nothingGrows(restingGarden(), DAY)).toBe(true);
  });

  it("is false on a later day", () => {
    expect(nothingGrows(restingGarden(), DAY + 1)).toBe(false);
  });

  it("is false with a seed or a wilted plant anywhere in the garden", () => {
    const seed = restingGarden();
    delete seed.facts["10x10"];
    expect(nothingGrows(seed, DAY)).toBe(false);
    const wilted = restingGarden();
    wilted.facts["3x5"] = { ...wilted.facts["3x5"], lvl: 1, wilt: true };
    expect(nothingGrows(wilted, DAY)).toBe(false);
  });
});
