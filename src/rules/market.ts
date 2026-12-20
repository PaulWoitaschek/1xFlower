import { see, type Play } from "./answer";
import type { Fact, Garden } from "./garden";
import { FRENCH, type FrenchGroup, type FrenchWord } from "./lists/french";
import { pickWeighted } from "./pick";
import { grow, tipRight, wordWeight } from "./pond";

export const MARKET_ROUND = 10;
export interface Market {
  facts: Record<string, Fact>;
  /** Shown with help, but not yet counted as an answer. */
  pending: string[];
  focus?: FrenchGroup;
}

export function marketOf(garden: Garden): Market {
  return (garden.market ??= { facts: {}, pending: [] });
}

function stall(
  name: string,
  color: string,
  at: number,
  main: FrenchGroup,
  first: FrenchGroup,
  second: FrenchGroup,
) {
  const words = (group: FrenchGroup) => FRENCH.filter((w) => w.group === group);
  const items = words(main),
    a = words(first),
    b = words(second);
  // Start with three familiar pictures, then mix in quantities, colours etc.
  // The first counting game should take more than one tap.
  if (first === "numbers") [a[0], a[1]] = [a[1], a[0]];
  const order = [...items.slice(0, 3), a[0], b[0], items[3]];
  for (let i = 1; i < a.length; i++)
    order.push(a[i], b[i], ...items.slice(2 * i + 2, 2 * i + 4));
  return { name, color, at, main, groups: [main, first, second], order };
}
export const STALLS = [
  stall("Obststand", "#df5140", 0, "produce", "numbers", "colors"),
  stall("Café", "#bc6734", 5, "cafe", "feelings", "qualities"),
  stall("Kleiderstand", "#8760ad", 10, "clothes", "body", "weather"),
  stall("Schule & Spiel", "#2c83ad", 15, "school", "actions", "family"),
  stall("Blumenstand", "#34835c", 20, "flowers", "places", "positions"),
];

export const stallFor = (w: FrenchWord) =>
  STALLS.find((s) => s.groups.includes(w.group))!;
export const learned = (m: Market) =>
  FRENCH.filter((w) => m.facts[w.fr]?.lvl === 4).length;
export const served = (m: Market) =>
  FRENCH.filter((w) => m.facts[w.fr]?.right > 0).length;

// The automatic tour opens the next stall as soon as the child has served
// enough different orders. Always revisit all open stalls on the tour.
export function pickMarket(
  m: Market,
  play: Play,
  today: number,
  random = Math.random,
): FrenchWord {
  const count = served(m);
  const open = STALLS.filter((s) => count >= s.at);
  const focus = open.find((s) => s.main === m.focus);
  const stalls = focus ? [focus] : open;
  const pool = stalls.flatMap((s) => s.order);
  const known = pool.filter((w) => m.facts[w.fr]);
  const pending = pool.filter((w) => m.pending.includes(w.fr));
  // Persist the allowance through reloads and stall changes. Three pictures
  // to discover at first, then up to five new words per ten orders.
  const answers = Object.values(m.facts).reduce((sum, f) => sum + f.seen, 0);
  const introduced = Object.keys(m.facts).length + m.pending.length;
  const limit =
    5 * Math.floor(answers / MARKET_ROUND) +
    Math.min(5, 3 + Math.floor((answers % MARKET_ROUND) / 2));
  // Give the newest stall a turn, then distribute new words evenly.
  const untried = stalls.map((s) =>
    s.order.filter((w) => !m.facts[w.fr] && !m.pending.includes(w.fr)),
  );
  const next = untried.sort((a, b) => b.length - a.length)[0][0];
  const due = play.comeback.some(
    (c) =>
      c.due <= play.qn &&
      c.key !== play.last &&
      known.some((w) => w.fr === c.key),
  );
  if (
    !due &&
    next &&
    pending.length < 3 &&
    (introduced < limit || known.length + pending.length < 3)
  )
    return next;
  if (!due && pending.length) return pending[0];
  const key = pickWeighted(
    known.map((w) => w.fr),
    play,
    (k) => wordWeight(m.facts[k], today),
    random,
  );
  return known.find((w) => w.fr === key)!;
}

export interface Order {
  word: FrenchWord;
  kind: "discover" | "find" | "count" | "name";
  prompt: string;
  choices: FrenchWord[];
  /** More than one item can be requested once the quantity is familiar. */
  quantity: number;
  /** Fruit to pack for a number order. */
  fruit?: FrenchWord;
}

function take<T>(pool: T[], random: () => number) {
  return pool.splice(Math.floor(random() * pool.length), 1)[0];
}

export function orderFor(
  m: Market,
  word: FrenchWord,
  random = Math.random,
): Order {
  const fact = m.facts[word.fr];
  const level = fact?.lvl ?? 0;
  const discover = !fact && !m.pending.includes(word.fr);
  const kind = discover
    ? "discover"
    : level >= 3 && (level === 3 || fact.seen % 2 === 0)
      ? "name"
      : word.group === "numbers"
        ? "count"
        : "find";
  const spoken = word.fr.split(" / ")[0];
  const order: Order = {
    word,
    kind,
    quantity: 1,
    prompt: kind === "name" ? word.de : level === 0 ? spoken : word.phrase,
    choices: [],
  };
  if (kind === "find" && level >= 2) {
    // Combine known words. Only the item being practised earns progress.
    if (
      ["la pomme", "la poire", "la carotte"].includes(word.fr) &&
      m.facts.deux?.right
    ) {
      order.quantity = 2;
      const red = word.fr === "la pomme" && m.facts.rouge?.right;
      order.prompt =
        "Deux " +
        word.fr.slice(3) +
        "s" +
        (red ? " rouges" : "") +
        ", s’il te plaît !";
    }
    if (
      word.fr === "les chaussettes" &&
      m.facts["le pied"]?.right &&
      m.facts["froid / froide"]?.right
    ) {
      order.prompt = "J’ai froid aux pieds !";
      order.choices = FRENCH.filter((w) =>
        ["le bonnet", "l’écharpe"].includes(w.fr),
      );
      order.choices.splice(Math.floor(random() * 3), 0, word);
      return order;
    }
    if (word.fr === "l’école" && m.facts["le sac"]?.right)
      order.prompt = "Apporte le sac à l’école !";
  }
  if (kind === "count") {
    order.quantity = Number(word.pic);
    const fruits = FRENCH.filter(
      (w) =>
        ["la pomme", "la poire", "la carotte"].includes(w.fr) &&
        m.facts[w.fr]?.right,
    );
    const fruit = level && fruits.length ? take(fruits, random) : FRENCH[0];
    order.fruit = fruit;
    order.prompt = word.phrase.replace("pomme", fruit.fr.slice(3));
    return order;
  }
  // Prefer distractors the child has already seen. The first pictures stay
  // together while the order of the crates changes on every visit.
  const group = FRENCH.filter((w) => w.group === word.group);
  const familiar = group.filter(
    (w) => w !== word && (m.facts[w.fr] || m.pending.includes(w.fr)),
  );
  const others = group.filter((w) => w !== word && !familiar.includes(w));
  for (let i = 0; i < 2; i++)
    order.choices.push(
      familiar.length ? take(familiar, random) : others.shift()!,
    );
  order.choices.splice(Math.floor(random() * 3), 0, word);
  return order;
}

// Discoveries are free. Only a completed order counts for the diary, even
// when the customer points to the solution after a mistake or a request.
export function finishOrder(
  garden: Garden,
  play: Play,
  order: Order,
  helped: boolean,
  today: number,
) {
  const m = marketOf(garden);
  const key = order.word.fr;
  if (order.kind === "discover") {
    if (!m.pending.includes(key)) m.pending.push(key);
    return null;
  }
  m.pending = m.pending.filter((k) => k !== key);
  const fact = see(m.facts, play, key);
  if (helped) {
    const result = tipRight(garden, play, fact, key);
    if (!play.round.missed.includes(key)) play.round.missed.push(key);
    return { points: result.points, bloom: false };
  }
  return grow(garden, play, fact, today);
}
