const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  carpetaInicial: () => ipcRenderer.invoke('carpeta-inicial'),
  elegirCarpeta: (actual) => ipcRenderer.invoke('elegir-carpeta', actual),
  abrirCarpeta: (carpeta) => ipcRenderer.invoke('abrir-carpeta', carpeta),
  descargar: (datos) => ipcRenderer.invoke('descargar', datos),
  cancelar: () => ipcRenderer.invoke('cancelar'),
  actualizar: () => ipcRenderer.invoke('actualizar'),
  alLog: (fn) => ipcRenderer.on('log', (_e, l) => fn(l)),
  alEstado: (fn) => ipcRenderer.on('estado', (_e, t) => fn(t)),
});
