/**
 * Preload Script for Jubilant Workstation
 * Exposes a sandboxed bridge for supervisor controls.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopAPI', {
  isDesktop: true,
  toggleKiosk: (supervisorPin) => ipcRenderer.invoke('app:toggle-kiosk', supervisorPin),
  getVersion: () => ipcRenderer.invoke('app:get-version'),
  onRequestSupervisorPin: (callback) => ipcRenderer.on('kiosk:request-supervisor-pin', callback)
});
