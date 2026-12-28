import { expect, test, type Page } from "@playwright/test";

const WORDS: Record<string, string> = {
  "Der ___ bellt laut.": "Hund",
  "Die Katze jagt ___.": "Mäuse",
};

/** a Monday morning */
const MONDAY = new Date(2026, 11, 7, 9);

// A pond that asks only Hund and Mäuse, with the media time. The clock of the
// page starts on a Monday morning and runs only when the test lets it run.
async function pondWith(page: Page, pin?: string, media?: object) {
  await page.clock.install({ time: MONDAY.getTime() - 1000 });
  await page.clock.pauseAt(MONDAY);
  const store = {
    v: 2,
    mode: "pond",
    sound: false,
    music: false,
    haptic: false,
    active: "a",
    profiles: [{ id: "a", name: "", flower: 1 }],
    pin,
    data: {
      a: {
        facts: {},
        points: 0,
        best: 0,
        rows: [7],
        deco: [],
        critters: [],
        pond: {
          facts: {},
          levels: [1],
          strategies: ["schwingen", "verlaengern", "ableiten", "merken"],
          own: ["Hund", "Mäuse"],
          onlyOwn: true,
        },
        media: media || {
          daily: 15,
          days: {},
          earned: 0,
          used: 0,
          spent: [],
          latest: 0,
        },
      },
    },
  };
  await page.addInitScript((saved) => {
    if (!localStorage.getItem("einmaleins-garten-v2"))
      localStorage.setItem("einmaleins-garten-v2", saved);
  }, JSON.stringify(store));
  await page.goto("/");
  await expect(page.locator("#keys")).toBeVisible();
}

async function type(page: Page, text: string) {
  for (const ch of text) {
    if (ch !== ch.toLowerCase())
      await page.locator('#keys button[data-k="shift"]').click();
    await page.locator(`#keys button[data-k="${ch.toLowerCase()}"]`).click();
  }
  await page.locator('#keys button[data-k="ok"]').click();
}

// Writes the asked word right and waits for the next one.
async function writeAsked(page: Page, n: number) {
  await expect(page.locator("#roundText")).toHaveText(`Wort ${n} von 10`);
  const word = WORDS[(await page.locator("#cueText").textContent())!];
  expect(word).toBeTruthy();
  await type(page, word);
  await expect(page.locator("#fb")).toHaveClass(/good/);
}

async function enterPin(page: Page, pin: string) {
  await expect(page.locator("#pin")).toBeVisible();
  await page.locator("#pinInput").fill(pin);
  await page.locator("#pinInput").press("Enter");
}

test("weekly views use saved days and ignore the old balance", async ({
  page,
}) => {
  const day = Date.UTC(2026, 11, 7) / 86_400_000;
  await pondWith(page, "1234", {
    daily: 20,
    days: {
      [day - 7]: { ms: 1200000, min: 9 },
      [day - 1]: { ms: 600000, min: 4 },
      [day]: { ms: 300000, min: 2 },
    },
    latest: day,
    earned: 120,
    used: 10,
    spent: [{ day, min: 10 }],
  });
  await expect(page.locator("#mstrip")).toContainText("Woche: 2 von 45 Min.");
  await page.locator("#starBtn").click();
  await page.getByText("Für Eltern").click();
  for (const section of [page.locator(".smedia"), page.locator(".spinner")]) {
    const prev = section.getByRole("button", { name: "Vorherige Woche" });
    const next = section.getByRole("button", { name: "Nächste Woche" });
    await expect(next).toBeDisabled();
    await prev.click();
    await expect(section.locator(".smnav b")).toHaveText("30.11. – 6.12.2026");
    await expect(section.locator(".smbig b")).toHaveText("13");
    await expect(section.locator(".smday").last()).toContainText("+4");
    await expect(section.locator(".smday.now")).toHaveCount(0);
    await expect(prev).toBeDisabled();
    await next.click();
    await expect(section.locator(".smbig b")).toHaveText("2");
    await expect(next).toBeDisabled();
  }
  await expect(page.locator("#starBody")).not.toContainText(
    /Guthaben|Buchungen|Einbuchen|Ausbuchen/,
  );
  await expect(page.locator("#pin")).toBeHidden();
});

test("pond time earns weekly minutes and the daily goal requires a PIN", async ({
  page,
}) => {
  await pondWith(page, "1234");
  const strip = page.locator("#mstrip");
  await expect(strip).toContainText("Woche: 0 von 45 Min.");
  await expect(strip).toContainText("Heute: 0 von 9 Min. · noch 15 Min. üben");

  // the child chooses the words of the pond without the PIN
  await expect(page.locator("#pondSettings")).not.toHaveAttribute("inert");
  const merken = page.locator("#pstrategymerken");
  await merken.click();
  await expect(merken).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#pin")).toBeHidden();
  await merken.click();
  await expect(merken).toHaveAttribute("aria-pressed", "true");

  // 15 minutes bring 9, so 100 seconds of practice bring the first minute
  await writeAsked(page, 1);
  await page.clock.runFor(10_000);
  await writeAsked(page, 2);
  for (let i = 0; i < 5; i++) {
    await page.clock.runFor(18_000);
    await strip.click();
  }
  await page.clock.runFor(6_000);
  await expect(strip.locator(".mweek b")).toHaveText("1");
  await expect(strip).toContainText("Woche: 1 von 45 Min.");
  await expect(strip.locator(".mdays i.on")).toHaveText("Mo");
  await expect(strip.locator(".mdays i.full")).toHaveCount(0);
  await expect(strip).toContainText("Heute: 1 von 9 Min. · noch 14 Min. üben");

  // without a tap the clock stops: a long pause brings nothing
  await page.clock.runFor(10 * 60_000);
  await expect(strip.locator(".mweek b")).toHaveText("1");

  // the stars cover the pond: the clock stands
  await page.locator("#starBtn").click();
  await expect(page.locator(".smedia .smbig b")).toHaveText("1");
  await expect(page.locator(".smedia .mdays i.on")).toHaveText("Mo");

  await page.getByText("Für Eltern").click();
  await expect(page.locator(".spinner .smday.now")).toContainText("Mo");
  await page.getByRole("button", { name: "Mehr Übungszeit" }).click();
  await enterPin(page, "9999");
  await expect(page.locator("#pinErr")).toHaveText("Diese PIN stimmt nicht.");
  await enterPin(page, "1234");
  await expect(page.locator("#pin")).toBeHidden();
  await expect(page.locator(".smgoal")).toHaveText("20 Min.");
  await page.getByRole("button", { name: "Weniger Übungszeit" }).click();
  await page.getByRole("button", { name: "Mehr Übungszeit" }).click();
  await expect(page.locator("#pin")).toBeHidden();
  await expect(page.locator(".smgoal")).toHaveText("20 Min.");

  await page.reload();
  await expect(strip.locator(".mweek b")).toHaveText("1");
  await page.locator("#starBtn").click();
  await page.getByText("Für Eltern").click();
  await expect(page.locator(".smgoal")).toHaveText("20 Min.");
});

test("minutes of a day of the reckoning before stay, and the day is full", async ({
  page,
}) => {
  // the week brought 10 minutes with the goal in words before
  const day = Date.UTC(2026, 11, 7) / 86_400_000;
  await pondWith(page, "1234", {
    goal: 6,
    days: { [day]: { words: ["Hund"], done: true, min: 10 } },
    earned: 10,
    used: 0,
    spent: [],
    latest: day,
  });
  const strip = page.locator("#mstrip");
  await expect(strip).toContainText("Woche: 10 von 45 Min.");
  await expect(strip.locator(".mdays i.full")).toHaveText("Mo");
  await expect(strip).toContainText(
    "Dein Tag ist voll! Morgen gibt es wieder bis zu 9 Min.",
  );
  await writeAsked(page, 1);
  await page.clock.runFor(10_000);
  await expect(strip.locator(".mweek b")).toHaveText("10");
  await page.locator("#starBtn").click();
  await page.getByText("Für Eltern").click();
  await expect(page.locator(".smgoal")).toHaveText("20 Min.");
});

test("the media time is on from the start, with the PIN 0000", async ({
  page,
}) => {
  await pondWith(page);
  await expect(page.locator("#mstrip")).toBeVisible();
  await page.locator("#modeGarden").click();
  await expect(page.locator("#mstrip")).toBeHidden();

  await page.locator("#starBtn").click();
  await expect(page.locator(".smedia")).toContainText("Heute im Teich");
  await page.getByText("Für Eltern").click();
  await expect(page.locator(".spinner")).toContainText("Die PIN ist noch 0000");
  await page.getByRole("button", { name: "PIN ändern" }).click();
  await enterPin(page, "0000");
  await expect(page.locator("#pinTitle")).toHaveText("Neue PIN");
  await enterPin(page, "12");
  await expect(page.locator("#pinErr")).toHaveText("Die PIN hat vier Ziffern.");
  await enterPin(page, "4711");
  await expect(page.locator("#pinText")).toHaveText(
    "Gib die PIN noch einmal ein.",
  );
  await enterPin(page, "4712");
  await expect(page.locator("#pinErr")).toContainText("nicht gleich");
  await enterPin(page, "4711");
  await enterPin(page, "4711");
  await expect(page.locator("#pin")).toBeHidden();
  await expect(page.locator(".spinner")).not.toContainText(
    "Die PIN ist noch 0000",
  );
});

test("loading a backup needs the PIN", async ({ page }) => {
  await pondWith(page, "1234");
  await page.locator("#modeGarden").click();
  await page.getByRole("button", { name: "Spielstand laden" }).click();
  await expect(page.locator("#pin")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#pin")).toBeHidden();
});

test("parents split the daily goal between the garden and French with their PIN", async ({
  page,
}) => {
  await pondWith(page, "1234", { daily: 20, days: {}, latest: 0 });
  await page.locator("#starBtn").click();
  await page.getByText("Für Eltern").click();
  const choices = page.getByRole("group", { name: "Übungszeit aufteilen" });
  const garden = choices.getByRole("button", {
    name: /Garten/,
    pressed: false,
  });
  const pond = choices.getByRole("button", { name: /Teich/ });
  const french = choices.getByRole("button", { name: /Wochenmarkt/ });
  await expect(pond).toBeDisabled();
  await garden.click();
  await enterPin(page, "9999");
  await page.locator("#pinCancel").click();
  await expect(garden).toBeVisible();
  await garden.click();
  await enterPin(page, "1234");
  await pond.click();
  await french.click();
  const amounts = choices.locator(".smminutes");
  await expect(amounts).toHaveText(["10 Min.", "10 Min."]);
  const more = choices.getByRole("button", {
    name: /Eine Minute mehr für 1×1/,
  });
  await more.click();
  await expect(more).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(amounts).toHaveText(["12 Min.", "8 Min."]);
  await expect(page.locator(".smgoal")).toHaveText("20 Min.");
  await expect(page.locator(".smedia .smeter b")).toHaveText([
    "0 von 12 Min.",
    "0 von 8 Min.",
  ]);
  await page.locator("#starClose").click();
  await expect(page.locator("#mstrip")).toBeHidden();
  await page.reload();
  await expect(page.locator("#mstrip")).toBeHidden();
  await page.locator("#modeGarden").click();
  await expect(page.locator("#mstrip")).toContainText("hier noch 12 Min.");
  await page.locator("#modeMarket").click();
  await expect(page.locator("#mstrip")).toContainText("hier noch 8 Min.");
  await page.locator("#starBtn").click();
  await page.getByText("Für Eltern").click();
  await expect(amounts).toHaveText(["12 Min.", "8 Min."]);
  await expect(french).toHaveAttribute("aria-pressed", "true");
});

function savedPractice(page: Page) {
  return page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("einmaleins-garten-v2")!);
    const media = saved.data.a.media;
    return media.days[media.latest].byMode;
  });
}

test("only each game's share counts, including across switches, sheets and reloads", async ({
  page,
}) => {
  await pondWith(page, "1234", {
    daily: 5,
    goals: { garden: 1, market: 4 },
    days: {},
    latest: 0,
  });
  const strip = page.locator("#mstrip");
  await page.clock.runFor(20_000);
  await page.locator("#modeGarden").click();
  await page.clock.runFor(12_000);
  await page.locator("#starBtn").click();
  await page.clock.runFor(30_000);
  expect(await savedPractice(page)).toEqual({ garden: 12_000 });
  await page.locator("#starClose").click();
  await page.clock.runFor(8_000);
  await page.locator("#modeMarket").click();
  await page.clock.runFor(20_000);
  await page.locator("#modeGarden").click();
  await expect(strip).toContainText("Heute: 1 von 9 Min.");
  for (let i = 0; i < 4; i++) {
    await page.clock.runFor(20_000);
    await strip.click();
  }
  await expect(strip).toContainText(
    "Heute: 2 von 9 Min. · Weiter mit Französisch",
  );
  expect(await savedPractice(page)).toEqual({
    garden: 100_000,
    market: 20_000,
  });
  await page.reload();
  await expect(strip).toContainText("Weiter mit Französisch");
  await page.locator("#modeMarket").click();
  for (let i = 0; i < 2; i++) {
    await page.clock.runFor(20_000);
    await strip.click();
  }
  await expect(strip).toContainText("Heute: 3 von 9 Min. · hier noch 3 Min.");
  await page.locator("#starBtn").click();
  await expect(page.locator(".smedia .smeter b")).toHaveText([
    "1 von 1 Min. ✓",
    "1 von 4 Min.",
  ]);
});

test("the strip fits above the tasks in every selected game on a small tablet", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await page.route("https://fonts.googleapis.com/**", (route) => route.abort());
  await pondWith(page, "1234", {
    daily: 20,
    goals: { garden: 4, farm: 4, pond: 4, orchard: 4, market: 4 },
    days: { [Date.UTC(2026, 11, 7) / 86_400_000]: { min: 10 } },
    latest: 0,
  });
  for (const mode of ["Garden", "Farm", "Pond", "Orchard", "Market"]) {
    await page.locator("#mode" + mode).click();
    await expect(page.locator("#mstrip")).toBeVisible();
    const overflow = await page
      .locator(".play")
      .evaluate((el) => el.scrollHeight - el.clientHeight);
    expect(overflow, mode).toBe(0);
  }
});
