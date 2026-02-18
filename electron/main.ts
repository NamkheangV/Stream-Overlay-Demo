import { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, session } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

process.env.DIST = path.join(__dirname, '../dist')
process.env.VITE_PUBLIC = process.env.VITE_DEV_SERVER_URL
    ? path.join(__dirname, '../public')
    : process.env.DIST

let overlayWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isClickThrough = false

// ═══════════════════════════════════════════════════════════
// FIX: แก้ปัญหา WebSocket ไม่ทำงานในบางกรณี
// ═══════════════════════════════════════════════════════════
function setupNetworkSession() {
    // อนุญาตการเชื่อมต่อ WebSocket ทุกประเภท (รวมถึง wss://)
    session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
        // Don't modify headers - let WebSocket work naturally
        callback({ requestHeaders: details.requestHeaders })
    })

    // ตั้งค่า permissions ให้รองรับ WebSocket และฟีเจอร์ที่จำเป็น
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
        // Allow clipboard, notifications, etc. อนุญาตการใช้งาน clipboard และการแจ้งเตือนที่อาจจำเป็นสำหรับ Twitch
        callback(true)
    })

    console.log('✅ Network session configured for WebSocket support')
}

// ═══════════════════════════════════════════════════════════
// สร้างหน้าต่าง Overlay
// ═══════════════════════════════════════════════════════════
function createOverlayWindow() {
    const { width, height } = screen.getPrimaryDisplay().workAreaSize

    overlayWindow = new BrowserWindow({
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
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,

            // ⭐ CRITICAL FIX: เปิดใช้งานฟีเจอร์ที่จำเป็นสำหรับ WebSocket และ Twitch
            webSecurity: true,  // Keep security on
            allowRunningInsecureContent: false,

            // Enable web APIs
            webgl: true,

            // Sandbox โหมดที่แนะนำสำหรับความปลอดภัย แต่บางฟีเจอร์อาจถูกบล็อก
            // ตั้งเป็น false หากยังมีปัญหาในการเชื่อมต่อ
            sandbox: false,  // 🔧 ลองตั้งค่าเป็น false ก่อนในครั้งแรก
        },
    })

    // ตั้งค่าให้หน้าต่างอยู่ด้านบนสุดของหน้าจอ (รวมถึงโหมด screen-saver)
    overlayWindow.setAlwaysOnTop(true, 'screen-saver')

    // Load content โหลดไฟล์ HTML หรือ URL ขึ้นอยู่กับโหมดการพัฒนา
    if (process.env.VITE_DEV_SERVER_URL) {
        overlayWindow.loadURL(process.env.VITE_DEV_SERVER_URL) // โหลดจาก Vite dev server
        overlayWindow.webContents.openDevTools({ mode: 'detach' }) // เปิด DevTools ในโหมดแยกหน้าต่างสำหรับการดีบัก
    } else {
        overlayWindow.loadFile(path.join(process.env.DIST!, 'index.html'))
    }

    // Log WebSocket attempts for debugging (ช่วยตรวจสอบว่า WebSocket ถูกเรียกใช้งานหรือไม่)
    overlayWindow.webContents.on('console-message', (event, level, message) => {
        if (message.includes('WebSocket') || message.includes('Twitch')) {
            console.log(`[Renderer] ${message}`)
        }
    })

    overlayWindow.on('closed', () => { overlayWindow = null }) // ล้างค่าตัวแปรเมื่อหน้าต่างถูกปิด
}

// ═══════════════════════════════════════════════════════════
// System Tray
// ═══════════════════════════════════════════════════════════
function createTray() {
    const iconPath = path.join(process.env.VITE_PUBLIC!, 'tray-icon.png')
    const icon = nativeImage.createFromPath(iconPath)

    tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon)

    const contextMenu = Menu.buildFromTemplate([
        { label: 'แสดง Overlay', click: () => overlayWindow?.show() },
        { label: 'ซ่อน Overlay', click: () => overlayWindow?.hide() },
        { type: 'separator' },
        {
            label: 'Click-Through Mode',
            type: 'checkbox',
            checked: isClickThrough,
            click: (item) => {
                isClickThrough = item.checked
                overlayWindow?.setIgnoreMouseEvents(isClickThrough, { forward: true })
                overlayWindow?.webContents.send('click-through-changed', isClickThrough)
            },
        },
        { type: 'separator' },
        { label: 'รีโหลด', click: () => overlayWindow?.webContents.reload() },
        { label: 'DevTools', click: () => overlayWindow?.webContents.openDevTools() },
        { type: 'separator' },
        { label: 'ออกจากโปรแกรม', click: () => app.quit() },
    ])

    tray.setToolTip('Stream Overlay')
    tray.setContextMenu(contextMenu)
    tray.on('click', () => {
        overlayWindow?.isVisible() ? overlayWindow.hide() : overlayWindow?.show()
    })
}

// ═══════════════════════════════════════════════════════════
// IPC Handlers
// ═══════════════════════════════════════════════════════════
ipcMain.on('window-move', (_, { x, y }: { x: number; y: number }) => {
    overlayWindow?.setPosition(x, y)
})

ipcMain.on('window-resize', (_, { width, height }: { width: number; height: number }) => {
    overlayWindow?.setSize(width, height)
})

ipcMain.on('window-toggle', () => {
    overlayWindow?.isVisible() ? overlayWindow.hide() : overlayWindow?.show()
})

ipcMain.on('set-click-through', (_, enabled: boolean) => {
    isClickThrough = enabled
    overlayWindow?.setIgnoreMouseEvents(enabled, { forward: true })
})

ipcMain.handle('get-window-position', () => {
    const pos = overlayWindow?.getPosition()
    const size = overlayWindow?.getSize()
    return { x: pos?.[0], y: pos?.[1], width: size?.[0], height: size?.[1] }
})

// ═══════════════════════════════════════════════════════════
// App lifecycle
// ═══════════════════════════════════════════════════════════
app.whenReady().then(() => {
    // 🔧 CRITICAL: Setup network session BEFORE creating window
    setupNetworkSession()

    createOverlayWindow()
    createTray()

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createOverlayWindow()
    })
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
})

// ═══════════════════════════════════════════════════════════
// Handle certificate errors (for development only)
// ═══════════════════════════════════════════════════════════
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
    if (url.includes('twitch.tv') || url.includes('irc-ws.chat.twitch.tv')) {
        // Allow Twitch certificates
        event.preventDefault()
        callback(true)
    } else {
        callback(false)
    }
})

// ═══════════════════════════════════════════════════════════
// Debugging: Log network errors
// ═══════════════════════════════════════════════════════════
app.on('ready', () => {
    session.defaultSession.webRequest.onErrorOccurred((details) => {
        if (details.url.includes('twitch')) {
            console.error('❌ Network error for Twitch:', details)
        }
    })
})