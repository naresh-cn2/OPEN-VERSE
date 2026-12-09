import { toast } from "react-toastify";

// The release manifest is published next to the installers it points at.
// GitHub release assets do not send Access-Control-Allow-Origin, so the
// renderer cannot fetch them directly - it asks the main process over the
// preload bridge instead. The site mirror is only used as a fallback for a
// browser-only session without that bridge.
const RELEASE_MANIFEST_URL =
  "https://github.com/cn2-dev/open-verse-releases/releases/download/v2.0.0/latest.json";
const FALLBACK_MANIFEST_URL = "https://open-verse.go-live.me/latest.json";
const CURRENT_VERSION = "2.0.0";

function isNewerVersion(remote, local) {
  const r = String(remote || "").split(".").map(Number);
  const l = String(local || "").split(".").map(Number);
  for (let i = 0; i < Math.max(r.length, l.length); i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

function electronBridge() {
  if (typeof window === "undefined") return null;
  return window.electronAPI || null;
}

export async function fetchLatestManifest() {
  // Electron exposes the main process updater through the preload bridge.
  const bridge = electronBridge();
  if (bridge?.checkForUpdates) {
    try {
      const result = await bridge.checkForUpdates();
      if (result?.latestVersion) {
        return { version: result.latestVersion, source: "release" };
      }
    } catch {
      // Fall through to the direct fetch below.
    }
  }

  for (const url of [RELEASE_MANIFEST_URL, FALLBACK_MANIFEST_URL]) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) continue;
      const data = await res.json();
      if (data?.version) return data;
    } catch {
      // Try the next manifest.
    }
  }
  return null;
}

export async function checkForOpenVerseUpdate() {
  try {
    const manifest = await fetchLatestManifest();
    if (manifest && isNewerVersion(manifest.version, CURRENT_VERSION)) {
      toast.info(
        `OPEN-VERSE v${manifest.version} is available! Visit open-verse.go-live.me/download.html to update.`,
        { autoClose: 8000 }
      );
    }
  } catch {
    // Silent fail when offline
  }
}
