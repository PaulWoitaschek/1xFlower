import { describe, expect, it } from "vitest";
import { freshFarm } from "./farm";
import { gardenWith } from "./fixtures";
import { freshGarden, type Fact, type Garden } from "./garden";
import { DEFAULT_PIN } from "./media";
import {
  activeGarden,
  exportStore,
  importStore,
  loadStore,
  onlyOne,
  saveStore,
  type Store,
} from "./storage";

const V2 = "einmaleins-garten-v2";
const V1 = "einmaleins-garten-v1";

function disk(items: Record<string, string> = {}) {
  return {
    items,
    getItem: (key: string) => items[key] ?? null,
    setItem: (key: string, value: string) => {
      items[key] = value;
    },
  };
}

const blocked = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

describe("loadStore", () => {
  it("starts with one empty garden", () => {
    const store = loadStore(disk());
    expect(store.profiles).toHaveLength(1);
    expect(store.active).toBe(store.profiles[0].id);
    expect(store.data[store.active!]).toEqual(freshGarden());
    expect(store.sound).toBe(true);
    expect(store.music).toBe(true);
  });

  it("plays music for stores saved before the music, if their sounds are on", () => {
    const { music: _, ...withSound } = loadStore(disk());
    const read = (saved: object) =>
      loadStore(disk({ [V2]: JSON.stringify(saved) })).music;
    expect(read(withSound)).toBe(true);
    expect(read({ ...withSound, sound: false })).toBe(false);
    expect(read({ ...withSound, sound: false, music: true })).toBe(true);
  });

  it("reads back what saveStore wrote", () => {
    const storage = disk();
    const store = loadStore(storage);
    store.profiles = [{ id: "a", name: "Lena", flower: 3 }];
    store.data = { a: gardenWith({ "7x8": 2 }) };
    store.active = "a";
    store.sound = false;
    saveStore(storage, store);
    expect(loadStore(storage)).toEqual(store);
  });

  it("starts new when the saved data is broken", () => {
    const fresh = (store: Store) => store.data[store.active!].points === 0;
    expect(fresh(loadStore(disk({ [V2]: "{broken" })))).toBe(true);
    expect(fresh(loadStore(disk({ [V2]: '{"v":2}' })))).toBe(true);
  });

  it("starts new when the browser blocks the storage", () => {
    expect(loadStore(blocked).profiles).toHaveLength(1);
  });

  it("keeps only the profile with the most points", () => {
    const saved = loadStore(disk());
    saved.profiles = [
      { id: "a", name: "Lena", flower: 3 },
      { id: "b", name: "Tom", flower: 4 },
      { id: "c", name: "Mia", flower: 5 },
    ];
    saved.data = {
      a: { ...freshGarden(), points: 120 },
      b: { ...freshGarden(), points: 900 },
      c: { ...freshGarden(), points: 40 },
    };
    saved.active = "a";
    const store = loadStore(disk({ [V2]: JSON.stringify(saved) }));
    expect(store.profiles).toEqual([{ id: "b", name: "Tom", flower: 4 }]);
    expect(Object.keys(store.data)).toEqual(["b"]);
    expect(store.active).toBe("b");
  });

  it("skips a profile without a garden", () => {
    const store = loadStore(disk());
    store.profiles = [
      { id: "a", name: "Lena", flower: 3 },
      { id: "b", name: "Tom", flower: 4 },
    ];
    store.data = { b: { ...freshGarden(), points: 5 } };
    expect(onlyOne(store).active).toBe("b");
  });

  it("moves the garden of the version without profiles into a profile", () => {
    const old = {
      facts: gardenWith({ "7x8": 4, "2x2": 1 }).facts,
      points: 250,
      best: 9,
      rows: [2, 7],
      sound: false,
    };
    const store = loadStore(disk({ [V1]: JSON.stringify(old) }));
    expect(store.profiles).toHaveLength(1);
    expect(store.profiles[0].name).toBe("Spieler 1");
    expect(store.active).toBe(store.profiles[0].id);
    expect(store.sound).toBe(false);
    expect(store.music).toBe(false);
    expect(store.haptic).toBe(true);
    const facts = structuredClone(old.facts);
    Object.assign(facts["7x8"], { watered: 20_000, gap: 0 });
    expect(activeGarden(store, 20_000)).toEqual({
      ...freshGarden(),
      facts,
      points: 250,
      best: 9,
    });
  });

  it("does not take an old garden without progress", () => {
    const store = loadStore(disk({ [V1]: '{"facts":{},"points":0}' }));
    expect(store.profiles[0].name).toBe("");
  });

  it("prefers the profiles to the old garden", () => {
    const saved: Store = { ...loadStore(disk()), sound: false };
    const store = loadStore(
      disk({
        [V2]: JSON.stringify(saved),
        [V1]: JSON.stringify({ facts: gardenWith({ "7x8": 4 }).facts }),
      }),
    );
    expect(store).toEqual(saved);
  });
});

describe("blooms from before the thirst existed", () => {
  it("start the thirst on the day of the upgrade", () => {
    const store = loadStore(disk());
    store.data.a = gardenWith({ "7x8": 4, "2x2": 3 });
    store.active = "a";
    const garden = activeGarden(store, 20_000);
    expect(garden.facts["7x8"]).toMatchObject({ watered: 20_000, gap: 0 });
    expect(garden.facts["2x2"].watered).toBeUndefined();
    garden.facts["7x8"].gap = 2;
    expect(activeGarden(store, 20_005).facts["7x8"]).toMatchObject({
      watered: 20_000,
      gap: 2,
    });
  });
});

describe("saveStore", () => {
  it("does not fail when the browser blocks the storage", () => {
    expect(() => saveStore(blocked, loadStore(disk()))).not.toThrow();
  });
});

describe("activeGarden", () => {
  it("is a new garden when no profile is active", () => {
    expect(activeGarden(loadStore(disk()))).toEqual(freshGarden());
  });

  it("gives a garden from before the gifts and the visitors both lists", () => {
    const store = loadStore(disk());
    const { deco, critters, ...old } = gardenWith({ "7x8": 4 });
    store.data.a = old as Garden;
    store.active = "a";
    const garden = activeGarden(store);
    expect(garden.deco).toEqual(deco);
    expect(garden.critters).toEqual(critters);
    expect(garden.facts["7x8"].lvl).toBe(4);
  });

  it("lets plants from before the rest days grow on the next answer", () => {
    const store = loadStore(disk());
    const old = gardenWith({ "7x8": 3 });
    delete (old.facts["7x8"] as Partial<Fact>).grown;
    store.data.a = old;
    store.active = "a";
    expect(activeGarden(store).facts["7x8"].grown).toBe(0);
  });
});

describe("exportStore and importStore", () => {
  function storeWith(name: string, points: number): Store {
    const store = loadStore(disk());
    const id = name.toLowerCase();
    store.profiles = [{ id, name, flower: 3 }];
    store.data = { [id]: { ...gardenWith({ "7x8": 2 }), points } };
    store.active = id;
    return store;
  }

  it("carries the garden to another device", () => {
    const from = storeWith("Lena", 300);
    const to = loadStore(disk());
    expect(importStore(to, exportStore(from))).toBe(true);
    expect(to.profiles).toEqual(from.profiles);
    expect(to.active).toBe("lena");
    expect(to.data).toEqual({ lena: from.data.lena });
  });

  it("drops old row filters on import and keeps the progress in both games", () => {
    const backup = JSON.parse(exportStore(storeWith("Lena", 300)));
    const farm = { ...freshFarm(), hay: 12 };
    backup.data.lena.rows = [7];
    backup.data.lena.farm = { ...farm, rows: [2, 5, 10] };
    const to = loadStore(disk());
    expect(importStore(to, JSON.stringify(backup))).toBe(true);
    expect(to.data.lena).toEqual({
      ...gardenWith({ "7x8": 2 }),
      points: 300,
      farm,
    });
  });

  it("does not carry the settings of the device", () => {
    const from = { ...storeWith("Lena", 300), sound: false };
    const to = loadStore(disk());
    importStore(to, exportStore(from));
    expect(to.sound).toBe(true);
  });

  it("replaces the garden of the device", () => {
    const to = storeWith("Tom", 900);
    importStore(to, exportStore(storeWith("Lena", 10)));
    expect(to.profiles.map((p) => p.name)).toEqual(["Lena"]);
    expect(Object.keys(to.data)).toEqual(["lena"]);
  });

  it("takes the profile with the most points of an older backup", () => {
    const from = storeWith("Lena", 100);
    from.profiles.push(
      { id: "tom", name: "Tom", flower: 4 },
      { id: "mia", name: "Mia", flower: 5 },
    );
    from.data.tom = { ...freshGarden(), points: 700 };
    from.data.mia = { ...freshGarden(), points: 50 };
    const to = loadStore(disk());
    importStore(to, exportStore(from));
    expect(to.profiles.map((p) => p.name)).toEqual(["Tom"]);
    expect(to.active).toBe("tom");
  });

  it("gives the PIN of the parents to a device with the default PIN", () => {
    const from = { ...storeWith("Lena", 1), pin: "0815" };
    const to = loadStore(disk());
    expect(to.pin).toBe(DEFAULT_PIN);
    importStore(to, exportStore(from));
    expect(to.pin).toBe("0815");
    const other = { ...storeWith("Tom", 1), pin: "4711" };
    importStore(other, exportStore(from));
    expect(other.pin).toBe("4711");
    const broken = JSON.parse(exportStore(storeWith("Lena", 1)));
    broken.pin = "12";
    const third = loadStore(disk());
    importStore(third, JSON.stringify(broken));
    expect(third.pin).toBe(DEFAULT_PIN);
  });

  it("starts the media time with the default PIN", () => {
    expect(loadStore(disk()).pin).toBe(DEFAULT_PIN);
    const saved = storeWith("Lena", 1);
    delete saved.pin;
    expect(loadStore(disk({ [V2]: JSON.stringify(saved) })).pin).toBe(
      DEFAULT_PIN,
    );
    const own = JSON.stringify({ ...saved, pin: "0815" });
    expect(loadStore(disk({ [V2]: own })).pin).toBe("0815");
  });

  it("refuses a text that is no backup", () => {
    const to = storeWith("Tom", 5);
    const before = structuredClone(to);
    const empty = JSON.parse(exportStore(to));
    empty.data = {};
    for (const text of [
      "{broken",
      "null",
      '{"profiles":[],"data":{}}',
      JSON.stringify(to),
      JSON.stringify(empty),
    ])
      expect(importStore(to, text)).toBe(false);
    expect(to).toEqual(before);
  });

  it("skips a profile without a garden", () => {
    const from = storeWith("Lena", 1);
    from.profiles.push({ id: "tom", name: "Tom", flower: 4 });
    const to = loadStore(disk());
    expect(importStore(to, exportStore(from))).toBe(true);
    expect(to.profiles.map((p) => p.id)).toEqual(["lena"]);
  });
});
