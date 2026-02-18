import { contextBridge, ipcRenderer } from 'electron'

// Bridge: expose safe API จาก Electron ให้ Vue ใช้ได้
contextBridge.exposeInMainWorld('electronAPI', {
    moveWindow: (x: number, y: number) => ipcRenderer.send('window-move', { x, y }),
    resizeWindow: (width: number, height: number) => ipcRenderer.send('window-resize', { width, height }),
    toggleWindow: () => ipcRenderer.send('window-toggle'),
    setClickThrough: (enabled: boolean) => ipcRenderer.send('set-click-through', enabled),
    getWindowPosition: () => ipcRenderer.invoke('get-window-position'),
    onClickThroughChanged: (cb: (v: boolean) => void) =>
        ipcRenderer.on('click-through-changed', (_, value) => cb(value)),
})
