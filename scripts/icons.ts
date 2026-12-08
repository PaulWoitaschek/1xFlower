// Draws the icons of the app as PNG from `public/icon.svg`. Run it after a
// change to the icon:
//
//   node scripts/icons.ts
//
// It needs the Chromium of Playwright: `npx playwright install chromium`.

import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const dir = new URL("../public/", import.meta.url);
const svg = readFileSync(new URL("icon.svg", dir), "utf8");
const src = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");

/** the file and its size in pixels */
const SIZES: [string, number][] = [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon.png", 180],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of SIZES) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>*{margin:0}img{display:block}</style><img src="${src}" width="${size}" height="${size}">`,
  );
  await page.locator("img").screenshot({ path: new URL(name, dir).pathname });
  console.log(name);
}
await browser.close();
