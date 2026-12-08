import { defineConfig } from "vitest/config";
import { pwa } from "./scripts/pwa";

export default defineConfig({
  // Relative paths, so that the page works under each address.
  base: "./",
  build: {
    // The style minifier removes `translate` when `transform` follows in the same rule.
    cssMinify: false,
  },
  plugins: [pwa()],
  test: { include: ["src/**/*.test.ts"] },
});
