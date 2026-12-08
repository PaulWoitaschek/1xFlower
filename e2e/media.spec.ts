import { expect, test, type Page } from "@playwright/test";

const WORDS: Record<string, string> = {
  "Der ___ bellt laut.": "Hund",
  "Die Katze jagt ___.": "Mäuse",
};

// A pond that asks only Hund and Mäuse, with the media time and a goal of two words.
async function pondWith(page: Page, pin?: string) {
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
        media: {
          goal: 2,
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

test("the words of the pond earn media time, and the parents redeem it", async ({
  page,
}) => {
  await pondWith(page, "1234");

  // the settings of the pond need the PIN
  await expect(page.locator("#pondSettings")).toHaveAttribute("inert", "");
  await expect(page.locator("#pondLock")).toBeVisible();

  await writeAsked(page, 1);
  await expect(page.locator("#fb")).toContainText(
    "🎬 1 von 2 Wörtern für heute",
  );
  let n = 2;
  while (!(await page.locator("#fb").textContent())?.includes("Tagesziel")) {
    expect(n).toBeLessThan(8);
    await writeAsked(page, n++);
  }
  await expect(page.locator("#fb")).toContainText(
    "🎬 Tagesziel geschafft: +10 Minuten Medienzeit!",
  );

  await page.locator("#starBtn").click();
  await expect(page.locator(".smedia .smbig b")).toHaveText("10");
  await expect(page.locator(".smedia")).toContainText("geschafft: +10 Min.");
  await expect(page.locator(".smedia")).toContainText("10 von 45 Min.");

  await page.getByText("Für Eltern").click();
  await page.getByRole("button", { name: "10 Min." }).click();
  await enterPin(page, "9999");
  await expect(page.locator("#pinErr")).toHaveText("Diese PIN stimmt nicht.");
  await enterPin(page, "1234");
  await expect(page.locator("#pin")).toBeHidden();
  await expect(page.locator(".smedia .smbig b")).toHaveText("0");
  await expect(page.locator(".spinner")).toContainText("Eingelöst: Heute 10");

  // after the PIN the parents change more without asking again
  await page.getByRole("button", { name: "Mehr Wörter" }).click();
  await expect(page.locator("#pin")).toBeHidden();
  await expect(page.locator(".smgoal")).toHaveText("3 Wörter");
  await page.locator("#starClose").click();
  await expect(page.locator("#pondSettings")).not.toHaveAttribute("inert");

  await page.reload();
  await expect(page.locator("#pondSettings")).toHaveAttribute("inert", "");
  await page.locator("#starBtn").click();
  await expect(page.locator(".smedia .smbig b")).toHaveText("0");
  await expect(page.locator(".smedia")).toContainText("3 Wörter an einem Tag");
});

test("the media time is on from the start, with the PIN 0000", async ({
  page,
}) => {
  await pondWith(page);
  await expect(page.locator("#pondLock")).toBeVisible();
  await writeAsked(page, 1);
  await expect(page.locator("#fb")).toContainText("🎬 1 von 2 Wörtern");

  await page.locator("#starBtn").click();
  await expect(page.locator(".smedia")).toContainText("1 von 2 Wörtern");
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
