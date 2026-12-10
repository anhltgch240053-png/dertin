const { contextBridge, ipcRenderer } = require('electron');

// API duy nhất renderer nhìn thấy: window.pawmatch (kiểu ở src/lib/api.ts)
contextBridge.exposeInMainWorld('pawmatch', {
  askAssistant: (messages) => ipcRenderer.invoke('assistant:ask', messages),
  getAppInfo: () => ipcRenderer.invoke('app:info'),
});
