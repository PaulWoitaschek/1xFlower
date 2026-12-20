import { customerSVG, CUSTOMERS, picture } from "../art/market";
import { dayOf } from "../rules/garden";
import {
  FRENCH,
  frenchPair,
  headword,
  GROUPS,
  type FrenchGroup,
} from "../rules/lists/french";
import {
  finishOrder,
  learned,
  marketOf,
  orderFor,
  pickMarket,
  served,
  stallFor,
  STALLS,
  type Order,
} from "../rules/market";
import { $, mk } from "./dom";
import { haptic } from "./haptics";
import { confetti } from "./particles";
import { sfx } from "./sound";
import { say } from "./speech";
import { garden, save, sess, store } from "./state";

interface Hooks {
  render: () => void;
  noteAnswer: (right: boolean) => void;
  next: (ms: number) => void;
  change: () => void;
}
let hooks: Hooks;
let order: Order;
let helped = false;
let packed = 0;
let lastSpoken = 0;
const market = () => marketOf(garden);
const today = () => dayOf(Date.now());
const guestAt = [0, 2, 5, 8, 12, 17, 25, 40, 65, 100];

export function newMarketTask() {
  const m = market();
  const word = pickMarket(m, sess, today());
  sess.cur = word.fr;
  order = orderFor(m, word);
  packed = 0;
  lastSpoken = 0;
  helped = false;
  const { kind, prompt, choices } = order;
  const stall = stallFor(word);
  $("counter").style.setProperty("--awning", stall.color);
  $("counter").classList.remove("served");
  $("marketTopic").textContent = GROUPS[word.group].name;
  renderLevel();
  const count = served(m);
  const unlocked = guestAt.filter((at) => at <= count).length;
  $("customer").innerHTML = customerSVG(sess.round.n % unlocked);
  $("order").lang = kind === "name" ? "de" : "fr";
  $("order").textContent = prompt;
  $("order").classList.toggle("long", prompt.length > 24);
  $("marketTip").hidden = kind === "discover";
  $("listenFr").hidden = kind === "name";
  $("crates").hidden = kind === "count";
  $("basket").hidden = kind !== "count";
  $("crates").replaceChildren();
  choices.forEach((choice, i) => {
    const button = mk("button", "crate");
    if (kind === "name") {
      button.lang = "fr";
      button.textContent = choice.fr;
    } else {
      const image = mk("span", "goods");
      image.setAttribute("aria-hidden", "true");
      image.innerHTML = picture(choice);
      button.append(image, mk("span", "goods-label", choice.de));
    }
    button.onclick = () => pickCrate(i);
    $("crates").append(button);
  });
  if (kind === "count") renderBasket();
  if (kind === "discover") highlight();
  else
    $("marketMessage").textContent =
      kind === "name"
        ? "Wie sagt man das auf Französisch?"
        : kind === "count"
          ? "Tippe zum Einpacken auf +. Dann auf Fertig."
          : order.quantity > 1
            ? "Tippe für jedes Stück einmal auf die Kiste."
            : "Was passt? Tippe auf eine Kiste.";
  if (store.sound && kind !== "name") speakOrder();
}

function renderLevel() {
  const level = market().facts[order.word.fr]?.lvl ?? 0;
  const meter = $("marketLevel");
  meter.replaceChildren();
  meter.setAttribute("aria-label", "Wortstufe " + level + " von 4");
  for (let i = 0; i < 4; i++) meter.append(mk("i", i < level ? "on" : ""));
}

function speakOrder() {
  lastSpoken = performance.now();
  say([order.prompt], 0.85, "fr");
}

function highlight() {
  const { word, kind, choices } = order;
  if (kind !== "count")
    $("crates").children[choices.indexOf(word)].classList.add("show");
  $("marketMessage").textContent =
    kind === "discover"
      ? "Neu! Tippe auf die leuchtende Kiste."
      : kind === "count"
        ? "Packe " + word.pic + " ein. Im Korb: " + packed + "."
        : frenchPair(word.fr);
}

function tip() {
  if (sess.phase !== "ask") return;
  helped = true;
  highlight();
  haptic("tap");
}

function renderBasket() {
  const fruit = order.fruit!;
  $("pack").replaceChildren(
    mk("span", null, "+ " + fruit.pic),
    mk("b", null, "🧺 " + packed),
  );
  $<HTMLButtonElement>("unpack").disabled = packed === 0;
  $<HTMLButtonElement>("pack").disabled = packed === 10;
  $("pack").setAttribute(
    "aria-label",
    fruit.de + " einpacken, " + packed + " im Korb",
  );
  if (helped) highlight();
  else if (packed) $("marketMessage").textContent = fruit.pic.repeat(packed);
  else $("marketMessage").textContent = "Dein Korb ist leer.";
}

export function pickCrate(i: number) {
  if (store.mode !== "market" || sess.phase !== "ask" || !order.choices[i])
    return;
  if (order.choices[i] !== order.word) return tip();
  packed++;
  if (packed < order.quantity) {
    $("marketMessage").textContent =
      "🧺 " + order.word.pic + " · Noch ein Stück!";
    haptic("tap");
    sfx("tap");
    return;
  }
  $("crates").children[i].classList.add("packed");
  complete();
}

function complete() {
  const before = served(market());
  const result = finishOrder(garden, sess, order, helped, today());
  sess.phase = "ok";
  if (result) {
    hooks.noteAnswer(!helped);
    renderLevel();
  }
  save();
  hooks.render();
  $("counter").classList.add("served");
  $("marketTip").hidden = true;
  $("listenFr").hidden = true;
  $("order").lang = "fr";
  $("order").textContent = result ? "Merci !" : order.word.fr;
  const count = served(market());
  const opened = STALLS.find((s) => s.at > before && s.at <= count);
  const guest = guestAt.findIndex((at) => at > before && at <= count);
  const celebration = opened || guest >= 0 || result?.bloom;
  if (opened) $("order").textContent = opened.name + " offen!";
  else if (guest >= 0)
    $("order").textContent = CUSTOMERS[guest][1] + " Neuer Gast!";
  else if (result?.bloom) $("order").textContent = "⭐ Gelernt!";
  if (celebration) $("order").lang = "de";
  $("marketMessage").textContent =
    frenchPair(order.word.fr) +
    (result ? " · " + (helped ? "Mit Tipp " : "") + "+" + result.points : "");
  if (store.sound && result) say([headword(order.word)], 0.85, "fr");
  sfx(celebration ? "fanfare" : result ? "good" : "tap");
  haptic(celebration ? "bloom" : result ? "good" : "tap");
  if (celebration) confetti();
  // A fast tap on a highlighted crate should still let the word finish.
  const discovery = lastSpoken
    ? Math.max(1100, lastSpoken + 1750 - performance.now())
    : 1100;
  hooks.next(celebration ? 2400 : result ? 1750 : discovery);
}

export function marketSummary() {
  const m = market();
  const tips = sess.round.marks.filter((mark) => mark === "tip").length;
  return (
    (tips ? tips + " mit Tipp geschafft. " : "") +
    served(m) +
    " von " +
    FRENCH.length +
    " Wörtern selbst erkannt, " +
    learned(m) +
    " sicher gelernt."
  );
}

function select(focus?: FrenchGroup) {
  if (sess.phase !== "ask" || store.mode !== "market") return;
  const m = market();
  if (m.focus !== focus) {
    m.focus = focus;
    save();
    hooks.change();
  }
  $("mToPlay").click();
}

export function renderMarket() {
  const m = market();
  const count = served(m);
  const sure = learned(m);
  $("sBloomsLab").textContent = "Gelernt";
  $("sBlooms").textContent = String(sure);
  $("marketCount").textContent =
    count +
    " von " +
    FRENCH.length +
    " selbst erkannt · " +
    sure +
    " sicher gelernt";
  const list = $("marketStalls");
  const tour = mk("button", "chip", "Rundgang · alle offenen Stände");
  tour.setAttribute("aria-pressed", String(!m.focus));
  tour.onclick = () => select();
  list.replaceChildren(tour);
  for (const s of STALLS) {
    const btn = mk("button", "stall");
    btn.disabled = count < s.at;
    btn.setAttribute("aria-pressed", String(s.main === m.focus));
    btn.style.setProperty("--awning", s.color);
    const icon = mk("span", "booth", s.order[0].pic);
    icon.setAttribute("aria-hidden", "true");
    const text = mk("span", "stall-name");
    const known = s.order.filter((w) => m.facts[w.fr]?.right).length;
    const title = mk("strong", null, s.name);
    title.append(
      mk(
        "span",
        null,
        btn.disabled ? "🔒 ab " + s.at : known + " / " + s.order.length,
      ),
    );
    const groups = s.groups.slice(1).map((g) => GROUPS[g].name);
    text.append(title, mk("small", null, groups.join(" · ")));
    if (!btn.disabled) {
      const bar = mk("span", "sbar");
      const fill = mk("i");
      fill.style.width = (known / s.order.length) * 100 + "%";
      bar.append(fill);
      text.append(bar);
    }
    btn.append(icon, text);
    btn.onclick = () => select(s.main);
    list.append(btn);
  }
  const guests = $("marketGuests");
  guests.replaceChildren();
  CUSTOMERS.forEach(([name, pic], i) => {
    const guest = mk("span", count >= guestAt[i] ? "here" : "", pic);
    guest.title = name + " ab " + guestAt[i] + " Wörtern";
    guests.append(guest);
  });
  const upcoming = STALLS.find((s) => s.at > count);
  const next = guestAt.findIndex((at) => at > count);
  $("marketGoal").textContent = upcoming
    ? "Ab " +
      upcoming.at +
      " selbst erkannten Wörtern öffnet der nächste Stand."
    : next >= 0
      ? "Ab " + guestAt[next] + " Wörtern kommt ein neuer Gast."
      : "Alle Gäste sind da!";
}

export function buildMarket(h: Hooks) {
  hooks = h;
  $("marketTip").onclick = tip;
  $("listenFr").onclick = speakOrder;
  $("unpack").onclick = () => {
    if (sess.phase !== "ask" || !packed) return;
    packed--;
    renderBasket();
  };
  $("pack").onclick = () => {
    if (sess.phase !== "ask" || packed >= 10) return;
    packed++;
    haptic("tap");
    sfx("tap");
    renderBasket();
  };
  $("deliver").onclick = () => {
    if (sess.phase !== "ask") return;
    if (packed !== order.quantity) return tip();
    complete();
  };
}
