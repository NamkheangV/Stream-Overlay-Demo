# 🎮 Stream Desktop Overlay
### Discord-style overlay ด้วย Electron + Vue 3 + TypeScript + Tailwind CSS

---

## ✨ ฟีเจอร์
- หน้าต่างโปร่งใสลอยอยู่บนเกม (Always-on-top + Transparent)
- **Click-through mode** — กดเปิดแล้วเมาส์จะทะลุผ่าน overlay ไปถึงเกมได้เลย
- แชทสดพร้อม auto-scroll และ avatar สีตามชื่อ
- การแจ้งเตือน Follower / Subscriber / Donation / Raid พร้อม progress bar
- Stats bar แสดง Viewer / Follower / Sub + นาฬิกา Uptime
- ลากย้ายหน้าต่างได้ (Drag title bar)
- System Tray icon

---

## 🚀 ขั้นตอนเริ่มต้น

### 1. ต้องมีก่อน
| เครื่องมือ | ลิงก์ดาวน์โหลด |
|---|---|
| Node.js (LTS ≥ 18) | https://nodejs.org |
| Git | https://git-scm.com |
| VS Code (แนะนำ) | https://code.visualstudio.com |

ตรวจสอบ:
```bash
node --version   # v18.x.x ขึ้นไป
npm --version    # v9.x.x ขึ้นไป
```

### 2. ติดตั้ง dependencies
```bash
npm install
```

### 3. รัน Development Mode
```bash
npm run dev:all
```
Electron จะเปิดขึ้นมาพร้อมหน้าต่าง overlay อัตโนมัติ

### 4. Build เป็น .exe / .dmg
```bash
npm run dist
```
ไฟล์จะอยู่ที่ `release/`

---

## 📂 โครงสร้างไฟล์
```
stream-overlay/
├── electron/
│   ├── main.ts        ← Electron: สร้างหน้าต่าง, Tray, IPC handlers
│   └── preload.ts     ← Bridge API ระหว่าง Electron ↔ Vue
├── src/
│   ├── components/
│   │   ├── OverlayApp.vue    ← หน้าหลัก + drag logic + demo mode
│   │   ├── ChatBox.vue       ← แสดงข้อความแชท
│   │   ├── AlertPopup.vue    ← popup แจ้งเตือน
│   │   └── StatsBar.vue      ← แถบสถิติด้านบน
│   ├── composables/
│   │   └── useTwitch.ts      ← เชื่อมต่อ Twitch IRC (ต้องติดตั้ง tmi.js)
│   ├── electron.d.ts         ← Type สำหรับ window.electronAPI
│   ├── style.css
│   ├── main.ts
│   └── App.vue
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 🔌 เชื่อมต่อ Twitch จริง

```bash
# ติดตั้ง library
npm install tmi.js
npm install --save-dev @types/tmi.js
```

เปิดไฟล์ `src/composables/useTwitch.ts` แล้ว uncomment โค้ดทั้งหมดในบล็อก `/* ... */`

จากนั้นใน `OverlayApp.vue` แทนที่ Demo mode block ด้วย:
```typescript
import { useTwitch } from '@/composables/useTwitch'
const { messages: chatMessages } = useTwitch('YOUR_TWITCH_CHANNEL')
```

---

## ⌨️ VS Code Extensions ที่แนะนำ
- **Vue - Official** (Volar)
- **Tailwind CSS IntelliSense**
- **TypeScript Vue Plugin**
- **ESLint**

---

## 📝 License
MIT — ใช้งานได้เสรี
