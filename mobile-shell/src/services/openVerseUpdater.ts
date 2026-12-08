import { Alert, Linking, Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';

const LATEST_JSON_URL = 'https://open-verse.go-live.me/latest.json';

interface LatestManifest {
  version: string;
  platforms?: {
    android?: { url: string; sha256?: string };
    ios?: { url: string; sha256?: string };
  };
}

function isNewerVersion(remote: string, local: string): boolean {
  const r = String(remote || '').replace(/^v/, '').split('.').map(Number);
  const l = String(local || '').replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < Math.max(r.length, l.length); i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

async function installAndroidApkInPlace(apkUrl: string): Promise<void> {
  try {
    // Use react-native-blob-util if bundled to download to cache and trigger Intent.ACTION_VIEW
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const ReactNativeBlobUtil = require('react-native-blob-util').default;
    const dest = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/open-verse-update.apk`;
    const res = await ReactNativeBlobUtil.config({ path: dest, fileCache: true }).fetch('GET', apkUrl);
    await ReactNativeBlobUtil.android.actionViewIntent(
      res.path(),
      'application/vnd.android.package-archive'
    );
  } catch {
    await Linking.openURL(apkUrl);
  }
}

export async function checkForOpenVerseUpdate(): Promise<void> {
  try {
    const res = await fetch(LATEST_JSON_URL, { cache: 'no-store' });
    if (!res.ok) return;
    const manifest: LatestManifest = await res.json();
    if (
      !manifest.version ||
      !isNewerVersion(manifest.version, DeviceInfo.getVersion())
    ) {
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
        {
          text: 'Update',
          onPress: () => {
            if (Platform.OS === 'android') {
              void installAndroidApkInPlace(targetUrl);
            } else {
              void Linking.openURL(targetUrl);
            }
          },
        },
      ]
    );
  } catch {
    // Fail silently on offline startup
  }
}
