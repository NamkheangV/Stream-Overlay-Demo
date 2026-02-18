"use strict";
const electron = require("electron");
const path = require("path");
const url = require("url");
var _documentCurrentScript = typeof document !== "undefined" ? document.currentScript : null;
const __dirname$1 = path.dirname(url.fileURLToPath(typeof document === "undefined" ? require("url").pathToFileURL(__filename).href : _documentCurrentScript && _documentCurrentScript.tagName.toUpperCase() === "SCRIPT" && _documentCurrentScript.src || new URL("main.js", document.baseURI).href));
process.env.DIST = path.join(__dirname$1, "../dist");
process.env.VITE_PUBLIC = process.env.VITE_DEV_SERVER_URL ? path.join(__dirname$1, "../public") : process.env.DIST;
let overlayWindow = null;
let tray = null;
let isClickThrough = false;
function setupNetworkSession() {
  electron.session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
    callback({ requestHeaders: details.requestHeaders });
  });
  electron.session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(true);
  });
  console.log("✅ Network session configured for WebSocket support");
}
function createOverlayWindow() {
  const { width, height } = electron.screen.getPrimaryDisplay().workAreaSize;
  overlayWindow = new electron.BrowserWindow({
    width: 380,
    height: 650,
    x: width - 400,
    y: height - 670,
    // Overlay properties
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    focusable: true,
    resizable: true,
    minWidth: 280,
    minHeight: 400,
    webPreferences: {
      preload: path.join(__dirname$1, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      // ⭐ CRITICAL FIX: เปิดใช้งานฟีเจอร์ที่จำเป็นสำหรับ WebSocket และ Twitch
      webSecurity: true,
      // Keep security on
      allowRunningInsecureContent: false,
      // Enable web APIs
      webgl: true,
      // Sandbox โหมดที่แนะนำสำหรับความปลอดภัย แต่บางฟีเจอร์อาจถูกบล็อก
      // ตั้งเป็น false หากยังมีปัญหาในการเชื่อมต่อ
      sandbox: false
      // 🔧 ลองตั้งค่าเป็น false ก่อนในครั้งแรก
    }
  });
  overlayWindow.setAlwaysOnTop(true, "screen-saver");
  if (process.env.VITE_DEV_SERVER_URL) {
    overlayWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    overlayWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    overlayWindow.loadFile(path.join(process.env.DIST, "index.html"));
  }
  overlayWindow.webContents.on("console-message", (event, level, message) => {
    if (message.includes("WebSocket") || message.includes("Twitch")) {
      console.log(`[Renderer] ${message}`);
    }
  });
  overlayWindow.on("closed", () => {
    overlayWindow = null;
  });
}
function createTray() {
  const iconPath = path.join(process.env.VITE_PUBLIC, "tray-icon.png");
  const icon = electron.nativeImage.createFromPath(iconPath);
  tray = new electron.Tray(icon.isEmpty() ? electron.nativeImage.createEmpty() : icon);
  const contextMenu = electron.Menu.buildFromTemplate([
    { label: "แสดง Overlay", click: () => overlayWindow == null ? void 0 : overlayWindow.show() },
    { label: "ซ่อน Overlay", click: () => overlayWindow == null ? void 0 : overlayWindow.hide() },
    { type: "separator" },
    {
      label: "Click-Through Mode",
      type: "checkbox",
      checked: isClickThrough,
      click: (item) => {
        isClickThrough = item.checked;
        overlayWindow == null ? void 0 : overlayWindow.setIgnoreMouseEvents(isClickThrough, { forward: true });
        overlayWindow == null ? void 0 : overlayWindow.webContents.send("click-through-changed", isClickThrough);
      }
    },
    { type: "separator" },
    { label: "รีโหลด", click: () => overlayWindow == null ? void 0 : overlayWindow.webContents.reload() },
    { label: "DevTools", click: () => overlayWindow == null ? void 0 : overlayWindow.webContents.openDevTools() },
    { type: "separator" },
    { label: "ออกจากโปรแกรม", click: () => electron.app.quit() }
  ]);
  tray.setToolTip("Stream Overlay");
  tray.setContextMenu(contextMenu);
  tray.on("click", () => {
    (overlayWindow == null ? void 0 : overlayWindow.isVisible()) ? overlayWindow.hide() : overlayWindow == null ? void 0 : overlayWindow.show();
  });
}
electron.ipcMain.on("window-move", (_, { x, y }) => {
  overlayWindow == null ? void 0 : overlayWindow.setPosition(x, y);
});
electron.ipcMain.on("window-resize", (_, { width, height }) => {
  overlayWindow == null ? void 0 : overlayWindow.setSize(width, height);
});
electron.ipcMain.on("window-toggle", () => {
  (overlayWindow == null ? void 0 : overlayWindow.isVisible()) ? overlayWindow.hide() : overlayWindow == null ? void 0 : overlayWindow.show();
});
electron.ipcMain.on("set-click-through", (_, enabled) => {
  isClickThrough = enabled;
  overlayWindow == null ? void 0 : overlayWindow.setIgnoreMouseEvents(enabled, { forward: true });
});
electron.ipcMain.handle("get-window-position", () => {
  const pos = overlayWindow == null ? void 0 : overlayWindow.getPosition();
  const size = overlayWindow == null ? void 0 : overlayWindow.getSize();
  return { x: pos == null ? void 0 : pos[0], y: pos == null ? void 0 : pos[1], width: size == null ? void 0 : size[0], height: size == null ? void 0 : size[1] };
});
electron.app.whenReady().then(() => {
  setupNetworkSession();
  createOverlayWindow();
  createTray();
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) createOverlayWindow();
  });
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") electron.app.quit();
});
electron.app.on("certificate-error", (event, webContents, url2, error, certificate, callback) => {
  if (url2.includes("twitch.tv") || url2.includes("irc-ws.chat.twitch.tv")) {
    event.preventDefault();
    callback(true);
  } else {
    callback(false);
  }
});
electron.app.on("ready", () => {
  electron.session.defaultSession.webRequest.onErrorOccurred((details) => {
    if (details.url.includes("twitch")) {
      console.error("❌ Network error for Twitch:", details);
    }
  });
});
//# sourceMappingURL=main.js.map
