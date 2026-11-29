/**
 * Jubilant Ingrevia Smart Gate & Safety Workstation
 * Electron Main Process - Windows 11 Kiosk Shell
 * Gate #01, Bhartiagram, Gajraula Plant
 */
const { app, BrowserWindow, globalShortcut, ipcMain } = require('electron');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');

let mainWindow = null;
let serverProcess = null;
const SERVER_PORT = process.env.PORT || 3000;
const SERVER_URL = `http://127.0.0.1:${SERVER_PORT}`;

/**
 * Check if local server is already running
 */
function isServerRunning() {
  return new Promise((resolve) => {
    const req = http.get(`${SERVER_URL}/api/system/health`, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

/**
 * Start background Node.js server if not already running
 */
async function ensureServerRunning() {
  const running = await isServerRunning();
  if (running) {
    console.log(`[Desktop] Smart Gate Server already running on ${SERVER_URL}`);
    return;
  }

  console.log('[Desktop] Launching background Smart Gate Server process...');
  const serverPath = path.join(__dirname, '..', 'server', 'app.js');
  serverProcess = spawn(process.execPath, [serverPath], {
    stdio: 'ignore',
    windowsHide: true,
    env: { ...process.env, PORT: SERVER_PORT }
  });

  // Wait up to 5 seconds for server to start
  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 200));
    if (await isServerRunning()) {
      console.log(`[Desktop] Server online at ${SERVER_URL}`);
      return;
    }
  }
}

/**
 * Create Workstation Window in Kiosk Mode
 */
async function createWindow() {
  await ensureServerRunning();

  const isKioskMode = !process.argv.includes('--windowed');

  mainWindow = new BrowserWindow({
    width: 1920,
    height: 1080,
    kiosk: isKioskMode,
    fullscreen: isKioskMode,
    autoHideMenuBar: true,
    title: 'Jubilant Ingrevia - Gate #01 Safety Inspection Workstation',
    icon: path.join(__dirname, '..', 'public', 'favicon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // Load the Gate Workstation UI
  mainWindow.loadURL(SERVER_URL);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Register Supervisor Emergency Shortcuts (Ctrl + Shift + Q)
  // Protected with Supervisor PIN authentication to prevent unauthorized guard exit
  globalShortcut.register('CommandOrControl+Shift+Q', () => {
    if (!mainWindow) return;
    mainWindow.webContents.send('kiosk:request-supervisor-pin');
  });

  // F11 Fullscreen toggle
  globalShortcut.register('F11', () => {
    if (!mainWindow) return;
    mainWindow.webContents.send('kiosk:request-supervisor-pin');
  });
}

// App Lifecycle
app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (serverProcess) {
    try {
      serverProcess.kill();
    } catch (e) {}
  }
});

// IPC Communication from Workstation UI
ipcMain.handle('app:toggle-kiosk', (event, supervisorPin) => {
  if (mainWindow) {
    const SUPERVISOR_PIN = process.env.SUPERVISOR_PIN || (process.env.NODE_ENV === 'production' ? null : '9999');
    if (SUPERVISOR_PIN && supervisorPin === SUPERVISOR_PIN) {
      const isKiosk = mainWindow.isKiosk();
      mainWindow.setKiosk(!isKiosk);
      mainWindow.setFullScreen(!isKiosk);
      return { success: true, isKiosk: !isKiosk };
    }
    return { success: false, error: 'Access Denied: Invalid Supervisor PIN' };
  }
  return { success: false, error: 'Window not initialized' };
});

ipcMain.handle('app:get-version', () => {
  return {
    version: '1.0.0',
    plant: 'Jubilant Ingrevia Ltd, Bhartiagram, Gajraula',
    gateId: 'GATE-01'
  };
});
