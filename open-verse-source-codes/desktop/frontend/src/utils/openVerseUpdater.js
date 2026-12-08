import { toast } from "react-toastify";

const LATEST_JSON_URL = "https://open-verse.go-live.me/latest.json";
const CURRENT_VERSION = "1.0.0";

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

export async function checkForOpenVerseUpdate() {
  try {
    const res = await fetch(LATEST_JSON_URL, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (data?.version && isNewerVersion(data.version, CURRENT_VERSION)) {
      toast.info(
        `OPEN-VERSE v${data.version} is available! Visit open-verse.go-live.me/download.html to update.`,
        { autoClose: 8000 }
      );
    }
  } catch {
    // Silent fail when offline
  }
}
