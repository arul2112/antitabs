const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  minimizeApp: () => ipcRenderer.invoke('app-minimize'),
  maximizeApp: () => ipcRenderer.invoke('app-maximize'),
  closeApp: () => ipcRenderer.invoke('app-close'),
  fullscreenApp: (flag) => ipcRenderer.invoke('app-fullscreen', flag),
  onCanvasZoomWheel: (callback) => {
    ipcRenderer.on('canvas-zoom-wheel', (event, data) => callback(data));
  }
});
