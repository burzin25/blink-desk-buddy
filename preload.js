const { contextBridge, ipcRenderer } = require('electron');

// Minimal, validated bridge: three fixed channels, no arbitrary IPC exposure,
// no ipcRenderer/require leakage into the page.
const VALID_MODES = new Set(['mini', 'full']);

contextBridge.exposeInMainWorld('blinkAPI', Object.freeze({
  resize: (mode) => {
    if (VALID_MODES.has(mode)) ipcRenderer.send('widget:resize', mode);
  },
  hide: () => ipcRenderer.send('widget:hide'),
  quit: () => ipcRenderer.send('widget:quit'),
}));
