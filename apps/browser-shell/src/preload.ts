import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('mimo', {
  navigate: (url: string) => ipcRenderer.invoke('shell:navigate', url),
  executeAction: (action: any) => ipcRenderer.invoke('shell:execute-action', action),
  snapshot: () => ipcRenderer.invoke('shell:snapshot'),
  screenshot: () => ipcRenderer.invoke('shell:screenshot'),
  getPageInfo: () => ipcRenderer.invoke('shell:get-page-info'),
  setHumanMode: (enabled: boolean) => ipcRenderer.invoke('shell:set-human-mode', enabled),
});
