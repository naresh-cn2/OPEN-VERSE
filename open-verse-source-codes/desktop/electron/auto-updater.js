const { app, dialog, shell } = require('electron');
const fetch = require('node-fetch');

const LATEST_JSON_URL = 'https://openvers.vercel.app/latest.json';
const RELEASE_BASE = 'https://github.com/naresh-cn2/open-verse-releases/releases/download/v1.0.1';

const CURRENT_VERSION = app.getVersion();

function isNewerVersion(remote, local) {
  const r = String(remote || '').replace(/^v/, '').split('.').map(Number);
  const l = String(local || '').split('.').map(Number);
  for (let i = 0; i < Math.max(r.length, l.length); i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

async function checkForOpenVerseUpdate(mainWindow) {
  try {
    const res = await fetch(LATEST_JSON_URL, { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (!data?.version || !isNewerVersion(data.version, CURRENT_VERSION)) {
      return;
    }

    const platform = process.platform;
    let assetFile;
    if (platform === 'win32') assetFile = 'OPEN-VERSE-1.0.1-x64-setup.exe';
    else if (platform === 'darwin') assetFile = 'OPEN-VERSE-1.0.1-arm64.dmg';
    else if (platform === 'linux') assetFile = 'OPEN-VERSE-1.0.1-x86_64.AppImage';
    else return;

    const downloadUrl = `${RELEASE_BASE}/${assetFile}`;

    const choice = await dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'OPEN-VERSE Update Available',
      message: `Version ${data.version} is available`,
      detail: `Current version: ${CURRENT_VERSION}. Download and install the update now?`,
      buttons: ['Download & Update', 'Later'],
      defaultId: 0,
      cancelId: 1,
    });

    if (choice.response === 0) {
      await shell.openExternal(downloadUrl);
    }
  } catch {
    // Fail silently
  }
}

module.exports = { checkForOpenVerseUpdate };
