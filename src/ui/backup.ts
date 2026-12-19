import { exportStore, importStore } from "../rules/storage";
import { $ } from "./dom";
import { haptic } from "./haptics";
import { withPin } from "./media";
import { sfx } from "./sound";
import { store } from "./state";

// Loading replaces the garden on this device and requires the parents’ PIN.

function say(text: string, bad = false) {
  const msg = $("backupMsg");
  msg.textContent = text;
  msg.classList.toggle("bad", bad);
}

function exportFile() {
  const blob = new Blob([exportStore(store)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download =
    "einmaleins-garten-" + new Date().toISOString().slice(0, 10) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  say("Der Spielstand ist gesichert.");
}

async function importFile(file: File, loaded: () => void) {
  if (!importStore(store, await file.text())) {
    say("Diese Datei ist kein Spielstand.", true);
    sfx("bad");
    return;
  }
  loaded();
  say("Der Spielstand ist geladen.");
  sfx("bloom");
  haptic("bloom");
}

// `loaded` starts the game with the loaded garden.
export function initBackup(loaded: () => void) {
  $("backupSave").onclick = exportFile;
  const input = $<HTMLInputElement>("backupFile");
  $("backupLoad").onclick = () => withPin(() => input.click());
  input.onchange = () => {
    const file = input.files?.[0];
    input.value = "";
    if (file) void importFile(file, loaded);
  };
}
