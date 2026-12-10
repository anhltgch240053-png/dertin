const { contextBridge, ipcRenderer } = require('electron');

// API duy nhất renderer nhìn thấy: window.pawmatch (kiểu ở src/lib/api.ts). Hợp đồng v1: design/api/README.md
contextBridge.exposeInMainWorld('pawmatch', {
  askAssistant: (input) => ipcRenderer.invoke('assistant:ask', input),
  getAppInfo: () => ipcRenderer.invoke('app:info'),
});
