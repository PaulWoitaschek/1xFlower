import { expect, test, type Page } from "@playwright/test";
import { clipPath } from "../src/rules/clips";
import { FRENCH } from "../src/rules/lists/french";

async function open(page: Page) {
  await page.clock.install();
  await page.goto("/");
  await page.locator("#modeMarket").click();
  await expect(page.locator("#market")).toBeVisible();
  await expect(page.locator("#pad")).toBeHidden();
  await expect(page.locator("#keys")).toBeHidden();
}

async function discover(page: Page) {
  await expect(page.locator("#crates .show")).toHaveCount(1);
  await page.locator("#crates .show").click();
  await page.clock.fastForward(2000);
}

test("the market introduces words, helps after a miss and saves only completed orders", async ({
  page,
}) => {
  await open(page);
  await expect(page.locator("#order")).toHaveText("la pomme");
  for (let i = 0; i < 3; i++) await discover(page);
  await expect(page.locator("#sPoints")).toHaveText("0");
  await expect(page.locator("#roundText")).toHaveText("Auftrag 1 von 10");
  await expect(page.locator(".crate.show")).toHaveCount(0);
  await page.locator(".crate", { hasText: "Birne" }).click();
  await expect(page.locator(".crate.show")).toHaveText("der Apfel");
  await expect(page.locator("#marketMessage")).toContainText(
    "la pomme = der Apfel",
  );
  await page.locator(".crate.show").click();
  await expect(page.locator("#progress .tip")).toHaveCount(1);
  await expect(page.locator("#sPoints")).toHaveText("5");
  await page.reload();
  await expect(page.locator("#modeMarket")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("#order")).toHaveText("la poire");
  await page.locator("#starBtn").click();
  await page.getByText("Für Eltern").click();
  await expect(page.locator(".stricky .c-market")).toContainText(
    "la pomme = der Apfel",
  );
  await expect(page.locator(".sread").first()).toContainText("Wochenmarkt 1");
});

test("a round includes real packing, opens the café, and earns one star", async ({
  page,
}) => {
  await open(page);
  const cafe = page.locator(".stall", { hasText: "Café" });
  await expect(cafe).toBeDisabled();
  let answers = 0,
    discoveries = 0,
    baskets = 0;
  while (answers < 10) {
    if (await page.locator(".crate.show").count()) {
      expect(++discoveries).toBeLessThanOrEqual(5);
      await discover(page);
      continue;
    }
    const prompt = await page.locator("#order").innerText();
    if (await page.locator("#basket").isVisible()) {
      expect(prompt).toMatch(/^Deux /);
      await page.locator("#pack").click();
      await page.locator("#unpack").click();
      await page.locator("#pack").click();
      await page.locator("#pack").click();
      await page.locator("#deliver").click();
      baskets++;
    } else {
      const word = FRENCH.find(
        (w) =>
          w.fr === prompt ||
          w.phrase === prompt ||
          prompt.startsWith("Deux " + w.fr.slice(3) + "s"),
      );
      expect(word, prompt).toBeTruthy();
      const choice = page.locator(".crate", { hasText: word!.de });
      await choice.click();
      if (prompt.startsWith("Deux ")) await choice.click();
    }
    await expect(page.locator("#counter")).toHaveClass(/served/);
    await page.clock.fastForward(2800);
    answers++;
  }
  expect(discoveries).toBe(5);
  expect(baskets).toBeGreaterThan(0);
  await expect(page.locator("#summary")).toBeVisible();
  await expect(page.locator("#sumScore")).toHaveText("10 / 10");
  await expect(page.locator("#sStars")).toHaveText("1");
  await page.locator("#again").click();
  await expect(cafe).toBeEnabled();
  await cafe.click();
  await expect(page.locator("#marketTopic")).toHaveText("Bäckerei und Café");
  await page.reload();
  await expect(cafe).toHaveAttribute("aria-pressed", "true");
});

test("the market plays and replays the French recording without a device voice", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { value: null });
    // Count decoded recordings only. The music also starts noise buffers.
    const decoded = new WeakSet<AudioBuffer>();
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = async function (...args) {
      const buffer = await decode.apply(this, args);
      decoded.add(buffer);
      return buffer;
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      if (this.buffer && decoded.has(this.buffer))
        document.body.dataset.plays = String(
          Number(document.body.dataset.plays || 0) + 1,
        );
    };
  });
  const requests: string[] = [];
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.pathname.startsWith("/voice/fr/")) requests.push(url.pathname);
  });
  await open(page);
  await expect(page.locator("body")).toHaveAttribute("data-plays", "1");
  await page.locator("#listenFr").click();
  await expect(page.locator("body")).toHaveAttribute("data-plays", "2");
  expect(requests).toEqual(["/" + clipPath("fr", "la pomme")]);
});

test("a missing recording falls back to the French device voice, a mode change cancels pending feedback", async ({
  page,
}) => {
  await page.route("**/voice/fr/*.mp3", (route) => route.abort());
  await page.addInitScript(() => {
    // Chromium only accepts native SpeechSynthesisVoice instances on a
    // native utterance, so provide both halves of the device voice stub.
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        text: string;
        constructor(text: string) {
          this.text = text;
        }
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [
          { lang: "fr-FR", name: "Thomas", localService: true },
        ],
        cancel() {},
        speak(u: SpeechSynthesisUtterance) {
          document.body.dataset.spoken = u.lang + " " + u.text;
        },
      },
    });
  });
  await open(page);
  await expect(page.locator("body")).toHaveAttribute(
    "data-spoken",
    "fr-FR la pomme",
  );
  await page.locator("#crates .show").click();
  await page.locator("#modeGarden").click();
  const task = await page.locator(".eq").innerText();
  await page.clock.fastForward(3000);
  await expect(page.locator(".eq")).toHaveText(task);
});
