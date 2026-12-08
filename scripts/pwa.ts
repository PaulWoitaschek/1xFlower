// Makes the page an app that works without internet: the build writes the
// service worker `sw.js` with the list of all files, and the page registers it.
// The worker itself stands in `src/sw.js`.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { Plugin } from "vite";

/** each file in the folder and below, as a path with `/` */
function files(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) =>
      relative(dir, join(entry.parentPath, entry.name)).split(sep).join("/"),
    )
    .sort();
}

export function pwa(): Plugin {
  let publicDir = "";
  return {
    name: "pwa",
    apply: "build",
    enforce: "post",
    configResolved(config) {
      publicDir = config.publicDir;
    },
    transformIndexHtml() {
      return [
        {
          tag: "script",
          injectTo: "body",
          children:
            'if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))',
        },
      ];
    },
    generateBundle(_, bundle) {
      const hash = createHash("sha256");
      const shell: string[] = [];
      const voice: string[] = [];
      for (const [name, chunk] of Object.entries(bundle)) {
        shell.push(name);
        hash.update(name);
        hash.update(chunk.type === "chunk" ? chunk.code : chunk.source);
      }
      for (const name of files(publicDir)) {
        (name.startsWith("voice/") ? voice : shell).push(name);
        hash.update(name);
        // the recordings change their name with their text
        if (!name.startsWith("voice/")) {
          hash.update(readFileSync(join(publicDir, name)));
        }
      }
      const source = readFileSync(
        new URL("../src/sw.js", import.meta.url),
        "utf8",
      )
        .replace(
          "self.__VERSION__",
          JSON.stringify(hash.digest("hex").slice(0, 12)),
        )
        .replace("self.__SHELL__", JSON.stringify(shell.sort()))
        .replace("self.__VOICE__", JSON.stringify(voice));
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    },
  };
}
