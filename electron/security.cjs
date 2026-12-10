// Luật an toàn cho cửa sổ Electron (CLAUDE.md, luật 1): trang chỉ được ở trong app, không mở cửa sổ mới.
const path = require('node:path');
const { fileURLToPath } = require('node:url');

/**
 * `url` có phải trang của app không.
 * - Dev: cùng origin với `devServerUrl` (Vite, kể cả khi HMR tải lại trang).
 * - Bản build: đúng file `indexHtml` (bỏ qua query / hash).
 */
function isAppUrl(url, { devServerUrl, indexHtml }) {
  try {
    const u = new URL(url);
    if (devServerUrl) return u.origin === new URL(devServerUrl).origin;
    return u.protocol === 'file:' && path.resolve(fileURLToPath(u)) === path.resolve(indexHtml);
  } catch {
    return false;
  }
}

/** Chặn điều hướng ra ngoài app và mọi cửa sổ mới (window.open, target=_blank). */
function hardenWindow(win, opts) {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url, opts)) event.preventDefault();
  });
}

module.exports = { isAppUrl, hardenWindow };
