import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

test("the game starts and reads a word without internet", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);

  await context.setOffline(true);
  await page.goto("/?reihen");
  await expect(page.locator("h1")).toHaveText("Einmaleins-Garten");
  await expect(page.locator("#qa")).not.toBeEmpty();

  // the recordings lie on the device
  const status = await page.evaluate(async () => {
    const clips = await (await caches.open("voice")).keys();
    if (clips.length < 1000) return clips.length;
    return (await fetch(clips[0].url)).status;
  });
  expect(status).toBe(200);
});

test("the page names its manifest and icons", async ({ page }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await page.evaluate(
    (path) => fetch(path!).then((r) => r.json()),
    href,
  );
  expect(manifest.display).toBe("standalone");
  for (const icon of manifest.icons) {
    const status = await page.evaluate(
      (path) => fetch(path).then((r) => r.status),
      icon.src,
    );
    expect(status, icon.src).toBe(200);
  }
});
