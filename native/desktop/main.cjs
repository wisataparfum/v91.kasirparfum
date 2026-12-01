'use strict';

const { app, BrowserWindow, shell } = require('electron');
const target = new URL(require('./config.json').url);
let window;

function sameOrigin(url) {
  try { return new URL(url).origin === target.origin; } catch { return false; }
}

function openExternal(url) {
  try {
    const link = new URL(url);
    if (link.protocol === 'https:' && ['wa.me', 'web.whatsapp.com'].includes(link.hostname)) {
      void shell.openExternal(link.href);
    }
  } catch {}
}

app.whenReady().then(() => {
  window = new BrowserWindow({
    width: 1360,
    height: 870,
    icon: require('node:path').join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true
    }
  });
  window.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  window.webContents.session.setPermissionCheckHandler(() => false);
  for (const eventName of ['will-navigate', 'will-redirect']) {
    window.webContents.on(eventName, (event, url) => {
      if (!sameOrigin(url)) {
        event.preventDefault();
        openExternal(url);
      }
    });
  }
  window.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
  return window.loadURL(target.href);
}).catch(error => {
  require('electron').dialog.showErrorBox('Wisata Parfum POS', 'Gagal membuka server kasir. ' + error.message);
  app.quit();
});

app.on('window-all-closed', () => app.quit());
