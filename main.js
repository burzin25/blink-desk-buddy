const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, session } = require('electron');
const path = require('path');

let win = null;
let tray = null;
let quitting = false;

const FULL = { width: 420, height: 780 };
const MINI = { width: 280, height: 360 };

// Only one Blink allowed — clicking the app again focuses the existing widget
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { win.show(); win.focus(); }
  });
}

function createWindow() {
  const { width: sw } = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    width: FULL.width,
    height: FULL.height,
    x: sw - FULL.width - 24,
    y: 40,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      // --- security hardening ---
      contextIsolation: true,      // renderer runs in an isolated world
      nodeIntegration: false,      // no Node.js in the renderer
      sandbox: true,               // Chromium OS-level sandbox for the renderer
      webSecurity: true,           // explicit (default true)
      webviewTag: false,           // no <webview> embedding
      allowRunningInsecureContent: false,
    },
  });

  win.loadFile('index.html');

  // Closing the window hides it to the tray instead of quitting
  win.on('close', (e) => {
    if (!quitting) {
      e.preventDefault();
      win.hide();
    }
  });
}

// ---- security guards for ALL web contents ----
app.on('web-contents-created', (_e, contents) => {
  // The app is fully local: block every navigation away from our own file
  contents.on('will-navigate', (event) => event.preventDefault());
  // Never open new windows (window.open, target=_blank, etc.)
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  // Never allow <webview> attachment
  contents.on('will-attach-webview', (event) => event.preventDefault());
});

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'tray.png'));
  tray = new Tray(icon);
  tray.setToolTip('Blink — your desk buddy 👀');
  const menu = Menu.buildFromTemplate([
    { label: 'Show / Hide Blink', click: toggleWindow },
    { label: 'Always on top', type: 'checkbox', checked: true,
      click: (item) => win && win.setAlwaysOnTop(item.checked) },
    { type: 'separator' },
    { label: 'Quit Blink', click: () => { quitting = true; app.quit(); } },
  ]);
  tray.setContextMenu(menu);
  tray.on('click', toggleWindow);
}

function toggleWindow() {
  if (!win) return;
  win.isVisible() ? win.hide() : (win.show(), win.focus());
}

// ---- IPC: validate the sender and the payload on every privileged channel ----
function fromOurWindow(event) {
  return win && !win.isDestroyed() && event.sender === win.webContents;
}

ipcMain.on('widget:resize', (event, mode) => {
  if (!fromOurWindow(event)) return;                    // reject foreign senders
  if (mode !== 'mini' && mode !== 'full') return;       // strict allowlist
  const size = mode === 'mini' ? MINI : FULL;
  const [x, y] = win.getPosition();
  win.setBounds({ x, y, width: size.width, height: size.height });
});
ipcMain.on('widget:hide', (event) => { if (fromOurWindow(event)) win.hide(); });
ipcMain.on('widget:quit', (event) => {
  if (!fromOurWindow(event)) return;
  quitting = true;
  app.quit();
});

app.whenReady().then(() => {
  // Deny all permission requests except notifications (used for timer/reminder alerts)
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(permission === 'notifications');
  });

  createWindow();
  createTray();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else if (win) win.show();
  });
});

app.on('window-all-closed', (e) => {
  if (process.platform !== 'darwin' && quitting) app.quit();
});
