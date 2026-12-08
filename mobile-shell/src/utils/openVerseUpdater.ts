import { Alert, Linking, Platform } from 'react-native';

const LATEST_JSON_URL = 'https://open-verse.go-live.me/latest.json';
const CURRENT_VERSION = '3.0.0';

export interface LatestManifest {
  version: string;
  platforms?: {
    android?: { url: string; sha256?: string };
    ios?: { url: string; sha256?: string };
  };
}

function isNewerVersion(remote: string, local: string): boolean {
  const r = remote.replace(/^v/, '').split('.').map(Number);
  const l = local.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < Math.max(r.length, l.length); i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

export async function checkOpenVerseUpdate(): Promise<void> {
  try {
    const res = await fetch(LATEST_JSON_URL, { cache: 'no-store' });
    if (!res.ok) return;
    const manifest: LatestManifest = await res.json();
    if (!manifest.version || !isNewerVersion(manifest.version, CURRENT_VERSION)) {
      return;
    }

    const platformKey = Platform.OS === 'ios' ? 'ios' : 'android';
    const targetUrl = manifest.platforms?.[platformKey]?.url;
    if (!targetUrl) return;

    Alert.alert(
      'OPEN-VERSE Update Available',
      `Version ${manifest.version} is available. Install now to upgrade in-place without losing your local data.`,
      [
        { text: 'Later', style: 'cancel' },
        { text: 'Update', onPress: () => Linking.openURL(targetUrl) },
      ]
    );
  } catch {
    // Fail silently on offline startup
  }
}
