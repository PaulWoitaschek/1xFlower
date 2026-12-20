import { dayOf, freshGarden, uid, type Garden } from "./garden";
import { DEFAULT_PIN, validPin } from "./media";
import { stampBlooms } from "./thirst";

export interface Profile {
  id: string;
  name: string;
  flower: number;
}

/** the garden practices the multiplication, the farm the division, the pond the spelling, the orchard English words, the market French */
export type Mode = "garden" | "farm" | "pond" | "orchard" | "market";

export interface Store {
  v: 2;
  mode?: Mode;
  sound: boolean;
  music: boolean;
  haptic: boolean;
  active: string | null;
  profiles: Profile[];
  data: Record<string, Garden>;
  /** the PIN of the parents, it starts the media time, see validPin */
  pin?: string;
}

const KEY = "einmaleins-garten-v2";
const OLD_KEY = "einmaleins-garten-v1";

// Gardens saved before the gifts and the visitors existed have no such fields.
// Plants saved before the rest days existed may grow on the next answer.
// Blooms saved before the thirst existed start it today.
export function upgrade(garden: Garden, today = dayOf(Date.now())): Garden {
  // Discard the row filters of older saves, including imported backups.
  if ("rows" in garden) delete garden.rows;
  if (garden.farm && "rows" in garden.farm) delete garden.farm.rows;
  garden.deco = garden.deco || [];
  garden.critters = garden.critters || [];
  for (const fact of Object.values(garden.facts)) fact.grown ??= 0;
  stampBlooms(garden, today);
  return garden;
}

// A device keeps one garden. Of the profiles of older versions the one with
// the most points stays, and a new device gets a profile at once. The media
// time is on from the start: a device without a PIN gets DEFAULT_PIN.
export function onlyOne(store: Store): Store {
  if (!validPin(store.pin)) store.pin = DEFAULT_PIN;
  const best = store.profiles
    .filter((p) => store.data[p.id])
    .sort((a, b) => store.data[b.id].points - store.data[a.id].points)[0];
  if (best) {
    store.profiles = [best];
    store.data = { [best.id]: store.data[best.id] };
  } else {
    const id = uid();
    store.profiles = [{ id, name: "", flower: 1 }];
    store.data = { [id]: freshGarden() };
  }
  store.active = store.profiles[0].id;
  return store;
}

export function loadStore(storage: Pick<Storage, "getItem">): Store {
  try {
    const saved = JSON.parse(storage.getItem(KEY) || "null");
    if (saved && Array.isArray(saved.profiles) && saved.data) {
      // Stores saved before the music existed: music only if the sounds are on.
      saved.music ??= saved.sound !== false;
      return onlyOne(saved);
    }
  } catch {}
  const store: Store = {
    v: 2,
    sound: true,
    music: true,
    haptic: true,
    active: null,
    profiles: [],
    data: {},
  };
  // carry over progress from the version without profiles
  try {
    const old = JSON.parse(storage.getItem(OLD_KEY) || "null");
    if (old && old.facts && Object.keys(old.facts).length) {
      const id = uid();
      store.profiles.push({ id, name: "Spieler 1", flower: 1 });
      store.data[id] = {
        ...freshGarden(),
        facts: old.facts,
        points: old.points || 0,
        best: old.best || 0,
      };
      store.active = id;
      if (old.sound === false) store.sound = store.music = false;
      if (old.haptic === false) store.haptic = false;
    }
  } catch {}
  return onlyOne(store);
}

export function saveStore(storage: Pick<Storage, "setItem">, store: Store) {
  try {
    storage.setItem(KEY, JSON.stringify(store));
  } catch {}
}

export function activeGarden(store: Store, today = dayOf(Date.now())): Garden {
  return upgrade(
    (store.active && store.data[store.active]) || freshGarden(),
    today,
  );
}

/** the file that carries the garden to another device */
export interface Backup {
  app: "einmaleins-garten";
  v: 2;
  profiles: Profile[];
  data: Record<string, Garden>;
  /** the PIN of the parents protects the loaded profiles on the other device too */
  pin?: string;
}

export function exportStore(store: Store): string {
  const backup: Backup = {
    app: "einmaleins-garten",
    v: 2,
    profiles: store.profiles,
    data: store.data,
  };
  if (store.pin) backup.pin = store.pin;
  return JSON.stringify(backup);
}

function isProfile(p: unknown): p is Profile {
  const q = p as Profile;
  return (
    !!q &&
    typeof q.id === "string" &&
    !!q.id &&
    typeof q.name === "string" &&
    typeof q.flower === "number"
  );
}

/**
 * Reads a backup into the store. Its garden replaces the garden of the device; of a
 * backup with several profiles, from an older version, the one with the most points comes.
 * A device without a PIN gets the PIN of the backup.
 * Returns false when the text is no backup.
 */
export function importStore(store: Store, text: string): boolean {
  let backup: Backup;
  try {
    backup = JSON.parse(text);
  } catch {
    return false;
  }
  if (
    !backup ||
    backup.app !== "einmaleins-garten" ||
    !Array.isArray(backup.profiles) ||
    !backup.data ||
    typeof backup.data !== "object"
  )
    return false;
  const profiles = backup.profiles.filter(
    (p) =>
      isProfile(p) &&
      !!backup.data[p.id] &&
      typeof backup.data[p.id].facts === "object",
  );
  if (!profiles.length) return false;
  const points = (p: Profile) => +backup.data[p.id].points || 0;
  const best = profiles.sort((a, b) => points(b) - points(a))[0];
  store.profiles = [
    { id: best.id, name: best.name.slice(0, 20), flower: best.flower },
  ];
  store.data = { [best.id]: upgrade(backup.data[best.id]) };
  store.active = best.id;
  if (store.pin === DEFAULT_PIN && validPin(backup.pin)) store.pin = backup.pin;
  return true;
}
