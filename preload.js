const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  togglePanel: () => ipcRenderer.send('toggle-panel'),
  hidePanel: () => ipcRenderer.send('hide-panel'),
  quit: () => ipcRenderer.send('quit'),
  dragStart: (p) => ipcRenderer.send('drag-start', p),
  dragMove: (p) => ipcRenderer.send('drag-move', p),
  count: (text) => ipcRenderer.invoke('count', text),
  readClipboard: () => ipcRenderer.invoke('read-clipboard'),
  onPanelOpen: (cb) => ipcRenderer.on('panel-open', (_e, text) => cb(text))
});
