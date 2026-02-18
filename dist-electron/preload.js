"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("electronAPI", {
  moveWindow: (x, y) => electron.ipcRenderer.send("window-move", { x, y }),
  resizeWindow: (width, height) => electron.ipcRenderer.send("window-resize", { width, height }),
  toggleWindow: () => electron.ipcRenderer.send("window-toggle"),
  setClickThrough: (enabled) => electron.ipcRenderer.send("set-click-through", enabled),
  getWindowPosition: () => electron.ipcRenderer.invoke("get-window-position"),
  onClickThroughChanged: (cb) => electron.ipcRenderer.on("click-through-changed", (_, value) => cb(value))
});
//# sourceMappingURL=preload.js.map
