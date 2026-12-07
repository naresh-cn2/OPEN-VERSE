const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const { checkForOpenVerseUpdate } = require('./auto-updater');

let mainWindow = null;
let serverProcess = null;
let collectorProcess = null;
let isQuitting = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, '..', 'assets', 'icons', 'windows', 'icon.ico'),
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

  // In production, load the built frontend from app.asar
  // In development, load from the Vite dev server
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    const indexPath = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
    mainWindow.loadFile(indexPath);
  }
}

function startServer() {
  serverProcess = spawn('node', [path.join(__dirname, '..', 'server', 'index.js')], {
    cwd: path.join(__dirname, '..'),
    stdio: 'pipe',
    env: { ...process.env, NODE_ENV: 'production' },
  });

  serverProcess.stdout.on('data', (data) => {
    console.log(`[Server] ${data}`);
  });

  serverProcess.stderr.on('data', (data) => {
    console.error(`[Server] ${data}`);
  });

  serverProcess.on('close', (code) => {
    console.log(`[Server] exited with code ${code}`);
    if (code !== null && code !== 0 && !isQuitting) {
      app.quit();
    }
  });
}

function startCollector() {
  collectorProcess = spawn('node', [path.join(__dirname, '..', 'collector', 'index.js')], {
    cwd: path.join(__dirname, '..'),
    stdio: 'pipe',
    env: { ...process.env, NODE_ENV: 'production' },
  });

  collectorProcess.stdout.on('data', (data) => {
    console.log(`[Collector] ${data}`);
  });

  collectorProcess.stderr.on('data', (data) => {
    console.error(`[Collector] ${data}`);
  });

  collectorProcess.on('close', (code) => {
    console.log(`[Collector] exited with code ${code}`);
  });
}

app.whenReady().then(() => {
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
