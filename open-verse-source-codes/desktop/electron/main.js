const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');
const { checkForOpenVerseUpdate } = require('./auto-updater');

const APP_ROOT = path.join(__dirname, '..');
const SERVER_PORT = process.env.SERVER_PORT || 3001;
const SERVER_URL = `http://localhost:${SERVER_PORT}`;
const USER_DATA_DIR = app.getPath('userData');
const STORAGE_DIR = path.join(USER_DATA_DIR, 'storage');

let mainWindow = null;
let serverProcess = null;
let collectorProcess = null;
let isQuitting = false;

function windowIcon() {
  // assets/icons is shipped next to the app bundle via extraFiles.
  const icons = app.isPackaged
    ? path.join(process.resourcesPath, 'assets', 'icons')
    : path.join(APP_ROOT, 'assets', 'icons');
  if (process.platform === 'win32') return path.join(icons, 'windows', 'icon.ico');
  if (process.platform === 'darwin') return path.join(icons, 'macos', 'icon.icns');
  return path.join(icons, 'linux', '512x512.png');
}

// Electron ships its own Node runtime, so child processes run through it
// (ELECTRON_RUN_AS_NODE) instead of requiring Node to be installed on the machine.
// It also guarantees native modules match the ABI they were built against.
function spawnNode(scriptPath, extraEnv = {}) {
  return spawn(process.execPath, [scriptPath], {
    cwd: USER_DATA_DIR,
    stdio: 'pipe',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      ELECTRON_RUN_AS_NODE: '1',
      SERVER_PORT: String(SERVER_PORT),
      STORAGE_DIR,
      ...extraEnv,
    },
  });
}

function pipeLogs(process, label) {
  process.stdout.on('data', (data) => console.log(`[${label}] ${data}`));
  process.stderr.on('data', (data) => console.error(`[${label}] ${data}`));
}

// Everything writable (database, documents, secrets) lives in the per-user app
// data directory: the install directory is read-only on Windows and macOS.
function ensureEnvironment() {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
  const envPath = path.join(USER_DATA_DIR, '.env');
  if (fs.existsSync(envPath)) return;

  const secret = () => crypto.randomBytes(24).toString('hex');
  const databaseUrl = `file:${path.join(STORAGE_DIR, 'anythingllm.db').replace(/\\/g, '/')}`;
  fs.writeFileSync(
    envPath,
    [
      `SERVER_PORT=${SERVER_PORT}`,
      `STORAGE_DIR="${STORAGE_DIR}"`,
      `DATABASE_URL="${databaseUrl}"`,
      `JWT_SECRET="${secret()}"`,
      `SIG_KEY="${secret()}"`,
      `SIG_SALT="${secret()}"`,
      '',
    ].join('\n')
  );
  console.log('[Bootstrap] wrote', envPath);
}

// Create/upgrade the SQLite schema before the server opens it.
function runMigrations() {
  const prismaCli = path.join(APP_ROOT, 'server', 'node_modules', 'prisma', 'build', 'index.js');
  const schema = path.join(APP_ROOT, 'server', 'prisma', 'schema.prisma');
  if (!fs.existsSync(prismaCli)) {
    console.warn('[Bootstrap] prisma CLI not found, skipping migrations');
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [prismaCli, 'migrate', 'deploy', '--schema', schema],
      {
        cwd: USER_DATA_DIR,
        env: {
          ...process.env,
          ELECTRON_RUN_AS_NODE: '1',
          STORAGE_DIR,
          DATABASE_URL: `file:${path.join(STORAGE_DIR, 'anythingllm.db').replace(/\\/g, '/')}`,
        },
        timeout: 120000,
      },
      (error, stdout, stderr) => {
        if (stdout) console.log(`[Prisma] ${stdout}`);
        if (stderr) console.error(`[Prisma] ${stderr}`);
        if (error) console.error('[Prisma] migration failed:', error.message);
        resolve();
      }
    );
  });
}

// The server serves the built frontend and the API, so the window can only load
// once it is listening. Poll /api/ping until it answers or we give up.
function waitForServer(url, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve) => {
    const attempt = () => {
      const request = http.get(`${url}/api/ping`, (response) => {
        response.resume();
        resolve(true);
      });
      request.setTimeout(2000, () => request.destroy());
      request.on('error', () => {
        if (Date.now() > deadline) return resolve(false);
        setTimeout(attempt, 500);
      });
    };
    attempt();
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: 'OPEN-VERSE',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: windowIcon(),
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // In production the server serves the built frontend at SERVER_URL, so the
  // window talks to the same origin as the API. In development, load the Vite
  // dev server instead.
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    waitForServer(SERVER_URL).then((ready) => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (ready) {
        mainWindow.loadURL(SERVER_URL);
      } else {
        // The frontend is only reachable through the local server, so there is
        // nothing useful to load from disk - show the failure instead of a
        // blank window.
        console.error('[Server] did not become ready within 60s');
        mainWindow.loadURL(
          "data:text/html;charset=utf-8," +
            encodeURIComponent(
              `<!doctype html><html><head><meta charset="utf-8"><title>OPEN-VERSE</title></head>` +
                `<body style="font-family:system-ui;background:#0b1120;color:#e2e8f0;padding:48px">` +
                `<h1>OPEN-VERSE could not start its local server</h1>` +
                `<p>Check the application logs for details, then restart OPEN-VERSE.</p>` +
                `</body></html>`
            )
        );
      }
    });
  }
}

function startServer() {
  serverProcess = spawnNode(path.join(APP_ROOT, 'server', 'index.js'));
  pipeLogs(serverProcess, 'Server');

  serverProcess.on('close', (code) => {
    console.log(`[Server] exited with code ${code}`);
    if (code !== null && code !== 0 && !isQuitting) {
      app.quit();
    }
  });
}

function startCollector() {
  collectorProcess = spawnNode(path.join(APP_ROOT, 'collector', 'index.js'));
  pipeLogs(collectorProcess, 'Collector');

  collectorProcess.on('close', (code) => {
    console.log(`[Collector] exited with code ${code}`);
  });
}

app.whenReady().then(async () => {
  ensureEnvironment();
  await runMigrations();
  startServer();
  startCollector();
  createWindow();

  // Check for updates after a brief delay
  setTimeout(() => {
    checkForOpenVerseUpdate(mainWindow);
  }, 5000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (serverProcess) {
    serverProcess.kill();
  }
  if (collectorProcess) {
    collectorProcess.kill();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  if (serverProcess) {
    serverProcess.kill();
  }
  if (collectorProcess) {
    collectorProcess.kill();
  }
});

ipcMain.handle('app:get-version', () => {
  return app.getVersion();
});

ipcMain.handle('app:check-for-updates', async () => {
  return checkForOpenVerseUpdate(mainWindow);
});
