// Type declarations สำหรับ window.electronAPI
interface ElectronAPI {
  moveWindow:            (x: number, y: number)          => void
  resizeWindow:          (width: number, height: number) => void
  toggleWindow:          ()                              => void
  setClickThrough:       (enabled: boolean)              => void
  getWindowPosition:     ()                              => Promise<{ x: number; y: number; width: number; height: number }>
  onClickThroughChanged: (callback: (enabled: boolean) => void) => void
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
  }
}

export {}
