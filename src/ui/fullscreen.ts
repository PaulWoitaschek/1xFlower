import { $ } from "./dom";

// Safari on the iPad still names the calls with the webkit prefix
type Doc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type El = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

const doc = document as Doc;

function isFull() {
  return !!(doc.fullscreenElement ?? doc.webkitFullscreenElement);
}

async function toggle() {
  try {
    if (isFull()) {
      await (doc.exitFullscreen ?? doc.webkitExitFullscreen)?.call(doc);
    } else {
      const root = document.documentElement as El;
      await (root.requestFullscreen ?? root.webkitRequestFullscreen)?.call(
        root,
      );
    }
  } catch {}
}

function sync() {
  const btn = $("fullBtn");
  const full = isFull();
  btn.setAttribute("aria-pressed", String(full));
  btn.setAttribute("aria-label", full ? "Vollbild beenden" : "Vollbild");
  btn.title = full ? "Vollbild beenden" : "Vollbild";
}

// Chrome locks the orientation in an installed app; Safari has no lock
type Orientation = ScreenOrientation & {
  lock?: (orientation: "landscape") => Promise<void>;
};

/** the game runs as an installed app, not in a tab of the browser */
function inApp() {
  return matchMedia("(display-mode: fullscreen), (display-mode: standalone)")
    .matches;
}

/** a tablet has at least 600px on its short side, as on Android; a phone less */
function isTablet(width: number, height: number) {
  return Math.min(width, height) >= 600;
}

/** the installed app on a tablet stays in landscape, where the garden fits beside the task */
function lockLandscape() {
  if (!inApp() || !isTablet(screen.width, screen.height)) return;
  (screen.orientation as Orientation | undefined)
    ?.lock?.("landscape")
    .catch(() => {});
}

/** shows the fullscreen button where the browser can go fullscreen (not on the iPhone, and not in the app, which starts in fullscreen) */
export function initFullscreen() {
  lockLandscape();
  const btn = $("fullBtn");
  if (!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled)) return;
  if (matchMedia("(display-mode: fullscreen)").matches) return;
  btn.hidden = false;
  btn.onclick = toggle;
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("webkitfullscreenchange", sync);
  sync();
}
