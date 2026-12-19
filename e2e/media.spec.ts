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
