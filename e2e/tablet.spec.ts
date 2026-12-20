import { expect, test, type Page } from "@playwright/test";

// The installed app shows itself in the display mode fullscreen.
// The test browser is a tab, so the page sees the app mode from this stub, and the stub records the locks of the orientation.
async function asApp(page: Page) {
  await page.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (query: string) =>
      query.includes("display-mode")
        ? ({
            matches: true,
            media: query,
            addEventListener() {},
            removeEventListener() {},
          } as unknown as MediaQueryList)
        : real(query);
    const locks: string[] = [];
    (window as unknown as { locks: string[] }).locks = locks;
    Object.defineProperty(screen.orientation, "lock", {
      value: (orientation: string) => {
        locks.push(orientation);
        return Promise.resolve();
      },
    });
  });
}

const locks = (page: Page) =>
  page.evaluate(() => (window as unknown as { locks: string[] }).locks);

test.describe("on a tablet", () => {
  test.use({
    viewport: { width: 1280, height: 800 },
    screen: { width: 1280, height: 800 },
  });

  test("the app stays in landscape and needs no fullscreen button", async ({
    page,
  }) => {
    await asApp(page);
    await page.goto("/");
    await expect(page.locator("#qa")).not.toBeEmpty();
    expect(await locks(page)).toEqual(["landscape"]);
    await expect(page.locator("#fullBtn")).toBeHidden();
  });
});

test("the app on a phone turns with the phone", async ({ page }) => {
  await asApp(page);
  await page.goto("/");
  await expect(page.locator("#qa")).not.toBeEmpty();
  expect(await locks(page)).toEqual([]);
});

// Common landscape tablets: a small Android tablet in fullscreen, an iPad, a large Android tablet and an iPad Pro
for (const [width, height] of [
  [1000, 600],
  [1024, 768],
  [1280, 800],
  [1366, 1024],
]) {
  test.describe(`on a landscape tablet of ${width}×${height}`, () => {
    test.use({ viewport: { width, height } });

    for (const mode of ["Garden", "Farm", "Pond", "Orchard", "Market"]) {
      test(`the play card of the ${mode.toLowerCase()} fits without scrolling`, async ({
        page,
      }) => {
        await page.goto("/");
        await page.locator(`#mode${mode}`).click();
        const fit = await page.evaluate(() => {
          const play = document.querySelector(".play")!;
          const keys = [
            ...document.querySelectorAll(
              ".pad button, .keys button, .opt, .crate",
            ),
          ].filter((key) => key.getBoundingClientRect().height > 0);
          return {
            play: play.scrollHeight - play.clientHeight,
            page: document.documentElement.scrollHeight - innerHeight,
            keys: keys.length,
            below: keys.filter(
              (key) =>
                key.getBoundingClientRect().bottom >
                play.getBoundingClientRect().bottom,
            ).length,
          };
        });
        expect(fit).toEqual({ play: 0, page: 0, keys: fit.keys, below: 0 });
        expect(fit.keys).toBeGreaterThan(0);
      });
    }
  });
}
