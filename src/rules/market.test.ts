import { describe, expect, it } from "vitest";
import { newRound, type Play } from "./answer";
import { clipTexts } from "./clips";
import { curve, note, starsOf, tricky } from "./diary";
import { gardenWith } from "./fixtures";
import { freshGarden } from "./garden";
import { FRENCH, GROUPS, byFrench } from "./lists/french";
import {
  finishOrder,
  learned,
  MARKET_ROUND,
  marketOf,
  orderFor,
  pickMarket,
  served,
  stallFor,
  STALLS,
} from "./market";
import { activeGarden, exportStore, importStore, loadStore } from "./storage";
import { thirsty } from "./thirst";

const session = (): Play => ({
  qn: 1,
  streak: 0,
  round: newRound(MARKET_ROUND),
  last: null,
  comeback: [],
  water: [],
});
const apple = byFrench.get("la pomme")!;
const day = 20800;
describe("French market", () => {
  it("covers the 200 words once, in five stalls of three groups", () => {
    const recordings = new Set(clipTexts().fr);
    expect(byFrench.size).toBe(200);
    expect(Object.keys(GROUPS)).toHaveLength(15);
    expect(STALLS.map((s) => s.order.length)).toEqual([40, 40, 40, 40, 40]);
    expect(new Set(STALLS.flatMap((s) => s.order))).toEqual(new Set(FRENCH));
    const m = marketOf(freshGarden());
    for (const w of FRENCH) {
      expect(w.fr && w.de && w.pic && w.phrase).toBeTruthy();
      expect(stallFor(w).order).toContain(w);
      for (const lvl of [-1, 0, 1, 2, 3, 4]) {
        if (lvl >= 0) m.facts[w.fr] = gardenWith({ [w.fr]: lvl }).facts[w.fr];
        const order = orderFor(m, w);
        if (order.kind !== "name")
          expect(recordings.has(order.prompt), order.prompt).toBe(true);
        if (lvl === -1) expect(order.kind).toBe("discover");
        if (lvl === 3) expect(order.kind).toBe("name");
        if (order.kind === "count") {
          expect(order.quantity).toBeGreaterThanOrEqual(1);
          expect(order.quantity).toBeLessThanOrEqual(10);
        } else {
          expect(order.choices).toHaveLength(3);
          expect(order.choices).toContain(w);
          expect(new Set(order.choices.map((o) => o.de)).size).toBe(3);
        }
      }
    }
  });
  it("shows three pictures for free, then asks without help and queues a missed word", () => {
    const g = freshGarden(),
      m = marketOf(g),
      p = session();
    for (const key of ["la pomme", "la poire", "la carotte"]) {
      const w = pickMarket(m, p, day);
      expect(w.fr).toBe(key);
      expect(finishOrder(g, p, orderFor(m, w), false, day)).toBeNull();
      p.qn++;
    }
    expect(p.round.n).toBe(0);
    expect(g.points).toBe(0);
    expect(m.facts).toEqual({});
    const find = orderFor(m, pickMarket(m, p, day));
    expect(find.kind).toBe("find");
    expect(find.word).toBe(apple);
    finishOrder(g, p, find, true, day);
    expect(m.facts[apple.fr]).toMatchObject({
      lvl: 0,
      seen: 1,
      wrong: 1,
      right: 0,
    });
    expect(p.round.marks).toEqual(["tip"]);
    expect(p.round.right).toBe(0);
    expect(tricky(g)[0].key).toBe(apple.fr);
    p.last = "la poire";
    p.qn += 3;
    expect(pickMarket(m, p, day)).toBe(apple);
  });
  it("reaches every word in the automatic tour and keeps new words in small batches", () => {
    const g = freshGarden(),
      m = marketOf(g),
      p = session();
    for (let i = 0; i < 600; i++) {
      if (p.round.n === 10) p.round = newRound(10);
      const word = pickMarket(m, p, day, () => 0.5);
      expect(stallFor(word).at).toBeLessThanOrEqual(served(m));
      const o = orderFor(m, word);
      finishOrder(g, p, o, false, day);
      p.qn++;
      if (i === 14) expect(served(m)).toBe(5);
    }
    expect(served(m)).toBe(200);
    expect(learned(m)).toBe(0);
    m.focus = "clothes";
    expect(stallFor(pickMarket(m, p, day)).main).toBe("clothes");
  });
  it("combines familiar quantities and colours, then reverses direction on later days", () => {
    const g = freshGarden(),
      m = marketOf(g),
      p = session();
    m.pending = [apple.fr];
    const answer = (date: number) =>
      finishOrder(g, p, orderFor(m, apple), false, date);
    answer(day);
    expect(orderFor(m, apple).prompt).toBe("Je voudrais une pomme.");
    answer(day);
    expect(orderFor(m, apple).quantity).toBe(1);
    Object.assign(m.facts, gardenWith({ deux: 1, rouge: 1 }).facts);
    expect(orderFor(m, apple)).toMatchObject({
      quantity: 2,
      prompt: "Deux pommes rouges, s’il te plaît !",
    });
    answer(day);
    expect(m.facts[apple.fr].lvl).toBe(2);
    answer(day + 1);
    expect(orderFor(m, apple)).toMatchObject({
      kind: "name",
      prompt: "der Apfel",
    });
    answer(day + 2);
    expect(learned(m)).toBe(1);
    expect(thirsty(m.facts[apple.fr], day + 3)).toBe(true);
    answer(day + 3);
    expect(m.facts[apple.fr].gap).toBe(1);
  });
  it("retains pending discoveries, market progress and stars in backups", () => {
    const store = loadStore({ getItem: () => null });
    const g = activeGarden(store),
      m = marketOf(g);
    m.pending = ["la pomme"];
    m.focus = "produce";
    m.facts = gardenWith({ "la poire": 4 }).facts;
    for (let i = 0; i < 10; i++) note(g, "market", true, 200, day);
    const other = loadStore({ getItem: () => null });
    expect(importStore(other, exportStore(store))).toBe(true);
    const saved = activeGarden(other);
    expect(saved.market).toEqual(m);
    expect(starsOf(saved.days![day])).toBe(1);
    expect(curve(saved, day, 1)[0]?.market).toBe(1);
  });
});
