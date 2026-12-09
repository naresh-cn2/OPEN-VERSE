const { shell } = require('electron');
const https = require('https');

// The release manifest is published next to the installers it points at, so
// the desktop and the website always agree on where a download lives.
// The site mirror stays in the list as a fallback so a later release can
// still be discovered without shipping a new build.
const LATEST_JSON_URLS = [
  'https://github.com/cn2-dev/open-verse-releases/releases/download/v2.0.0/latest.json',
  'https://open-verse.go-live.me/latest.json',
];

function fetchJson(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        // Release assets redirect to the CDN, so the redirect has to be
        // followed before the body is the manifest.
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          if (redirectsLeft <= 0) {
            reject(new Error(`Too many redirects for ${url}`));
            return;
          }
          const next = new URL(res.headers.location, url).toString();
          fetchJson(next, redirectsLeft - 1).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          return;
        }
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve(JSON.parse(data));
          } catch (err) {
            reject(err);
          }
        });
      })
      .on('error', reject);
  });
}

function versionParts(version) {
  return String(version || '')
    .replace(/^v/, '')
    .split('.')
    .map((part) => Number(part) || 0);
}

function isNewer(remote, local) {
  const r = versionParts(remote);
  const l = versionParts(local);
  for (let i = 0; i < Math.max(r.length, l.length); i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

async function fetchLatestJson() {
  const results = await Promise.allSettled(LATEST_JSON_URLS.map((url) => fetchJson(url)));
  const manifests = results
    .filter((result) => result.status === 'fulfilled' && result.value?.version)
    .map((result) => result.value);
  if (!manifests.length) throw new Error('No release manifest could be loaded');
  // Prefer the newest manifest when more than one could be read.
  return manifests.sort((a, b) => (isNewer(b.version, a.version) ? 1 : -1))[0];
}

async function checkForOpenVerseUpdate(mainWindow) {
  try {
    const latest = await fetchLatestJson();
    const currentVersion = require('../package.json').version || '1.0.0';
    const latestVersion = latest.version || '1.0.0';

    const updateAvailable = isNewer(latestVersion, currentVersion);

    if (updateAvailable && mainWindow) {
      const platform = process.platform;
      const platformKey =
        platform === 'win32'
          ? 'windows'
          : platform === 'darwin'
            ? 'macos'
            : platform === 'linux'
              ? 'linux'
              : 'android';
      const assetUrl = latest.platforms?.[platformKey]?.url;

      // The manifest can advertise a version before every platform asset is
      // published. Never prompt for an update we have no download for.
      if (!assetUrl) {
        return { updateAvailable: false, currentVersion, latestVersion };
      }

      mainWindow.webContents.send('update:available', {
        version: latestVersion,
        currentVersion,
        downloadUrl: assetUrl,
        sha256: latest.platforms?.[platformKey]?.sha256 || null,
        releaseNotes: latest.releaseNotes || '',
      });
    }

    return { updateAvailable, currentVersion, latestVersion };
  } catch (err) {
    console.error('[Auto-Updater] Failed to check for updates:', err.message);
    return { updateAvailable: false, error: err.message };
  }
}

module.exports = { checkForOpenVerseUpdate };
