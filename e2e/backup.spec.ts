import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("a backup carries the garden to another device", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  const a = Number(await page.locator("#qa").textContent());
  const b = Number(await page.locator("#qb").textContent());
  for (const digit of String(a * b))
    await page.locator(`#pad button[data-k="${digit}"]`).click();
  await page.locator("#pad button[data-k='ok']").click();
  await expect(page.locator("#sPoints")).not.toHaveText("0");
  const points = await page.locator("#sPoints").textContent();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Spielstand sichern" }).click();
  const file = await (await download).path();
  expect(JSON.parse(await readFile(file, "utf8")).profiles).toHaveLength(1);
  await expect(page.locator("#backupMsg")).toHaveText(
    "Der Spielstand ist gesichert.",
  );

  const other = await browser.newPage();
  await other.goto("/");
  await expect(other.locator("#profiles")).toHaveCount(0);
  await other.locator("#backupFile").setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{broken"),
  });
  await expect(other.locator("#backupMsg")).toHaveText(
    "Diese Datei ist kein Spielstand.",
  );
  await other.locator("#backupFile").setInputFiles(file);
  await expect(other.locator("#backupMsg")).toHaveText(
    "Der Spielstand ist geladen.",
  );
  await expect(other.locator("#sPoints")).toHaveText(points!);
  await other.close();
});

test("an older device keeps only the profile with the most points", async ({
  page,
}) => {
  const garden = (points: number) => ({
    facts: {},
    points,
    best: 0,
    rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    deco: [],
    critters: [],
  });
  const store = {
    v: 2,
    sound: false,
    music: false,
    haptic: false,
    active: "a",
    profiles: [
      { id: "a", name: "Lena", flower: 3 },
      { id: "b", name: "Tom", flower: 4 },
    ],
    data: { a: garden(120), b: garden(870) },
  };
  await page.addInitScript((saved) => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("einmaleins-garten-v2", saved);
      sessionStorage.setItem("seeded", "1");
    }
  }, JSON.stringify(store));
  await page.goto("/");
  await expect(page.locator("#sPoints")).toHaveText("870");
  await page.locator("#pad button[data-k='1']").click();
  await page.locator("#pad button[data-k='ok']").click();
  await page.reload();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("einmaleins-garten-v2")!),
  );
  expect(saved.profiles).toEqual([{ id: "b", name: "Tom", flower: 4 }]);
  expect(Object.keys(saved.data)).toEqual(["b"]);
});
