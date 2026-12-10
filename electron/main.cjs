// Electron main process. Renderer KHÔNG được truy cập Node trực tiếp – mọi thứ đi qua preload + IPC.
const path = require('node:path');

// Nạp .env TRƯỚC khi require các module đọc biến môi trường (ANTHROPIC_API_KEY, PAWMATCH_AI_MODEL).
try { require('node:process').loadEnvFile?.(path.join(__dirname, '..', '.env')); } catch { /* .env là tuỳ chọn */ }

const { app, BrowserWindow, ipcMain } = require('electron');
const { handleAsk, appInfo } = require('./assistant.cjs');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    title: 'PawMatch',
    backgroundColor: '#fff8f1',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

// Hợp đồng v1: mọi kênh trả { ok, data | error } (design/api/README.md).
ipcMain.handle('assistant:ask', (_e, input) => handleAsk(input));
ipcMain.handle('app:info', () => appInfo(app.getVersion()));

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
