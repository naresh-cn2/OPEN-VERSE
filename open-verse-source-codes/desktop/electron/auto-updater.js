const { shell } = require('electron');
const https = require('https');

const LATEST_JSON_URL = 'https://open-verse.go-live.me/latest.json';

function fetchLatestJson() {
  return new Promise((resolve, reject) => {
    https.get(LATEST_JSON_URL, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

async function checkForOpenVerseUpdate(mainWindow) {
  try {
    const latest = await fetchLatestJson();
    const currentVersion = require('../package.json').version || '1.0.0';
    const latestVersion = latest.version || '1.0.0';

    const currentParts = currentVersion.split('.').map(Number);
    const latestParts = latestVersion.split('.').map(Number);

    let updateAvailable = false;
    for (let i = 0; i < 3; i++) {
      if (latestParts[i] > currentParts[i]) {
        updateAvailable = true;
        break;
      } else if (latestParts[i] < currentParts[i]) {
        break;
      }
    }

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
