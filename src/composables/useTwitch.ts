/**
 * useTwitch.ts
 * ───────────────────────────────────────────────────────────────
 * Composable สำหรับเชื่อมต่อกับ Twitch IRC ผ่าน tmi.js
 *
 * ติดตั้งก่อน:
 *   npm install tmi.js
 *   npm install --save-dev @types/tmi.js
 *
 * การใช้งานใน OverlayApp.vue:
 *   const { messages, alerts, isConnected } = useTwitch('your_channel')
 * ───────────────────────────────────────────────────────────────
 */

import { ref, onUnmounted } from 'vue'
import * as tmi from 'tmi.js'   // ← uncomment เมื่อ install แล้ว

interface ChatMessage {
  id:        string
  username:  string
  message:   string
  color:     string
  timestamp: Date
}

interface StreamAlert {
  id:       string
  type:     'follower' | 'subscriber' | 'donation' | 'raid'
  username: string
  amount?:  number
  message?: string
}

export function useTwitch(channelName: string) {
  const messages    = ref<ChatMessage[]>([])
  const alerts      = ref<StreamAlert[]>([])
  const isConnected = ref(false)
  const error       = ref<string | null>(null)

  // ── จริงๆ ต้อง uncomment โค้ดข้างล่าง ──────────────
  const client = new tmi.Client({
    options:  { debug: false },
    channels: [channelName],
  })

  client.connect()
    .then(()  => { isConnected.value = true })
    .catch(e  => { error.value = String(e)  })

  // ── แชทปกติ ──
  client.on('message', (_ch, tags, text, self) => {
    if (self) return
    messages.value.push({
      id:        tags.id ?? crypto.randomUUID(),
      username:  tags['display-name'] ?? tags.username ?? 'Anonymous',
      message:   text,
      color:     tags.color ?? '#5865f2',
      timestamp: new Date(),
    })
    if (messages.value.length > 100) messages.value.shift()
  })

  // ── Subscription ──
  client.on('subscription', (_ch, username) => {
    alerts.value.push({
      id: crypto.randomUUID(), type: 'subscriber', username,
    })
  })

  // ── Resub ──
  client.on('resub', (_ch, username, months) => {
    alerts.value.push({
      id: crypto.randomUUID(), type: 'subscriber', username,
      message: `resub ${months} เดือน`,
    })
  })

  // ── Raid ──
  client.on('raided', (_ch, username, viewers) => {
    alerts.value.push({
      id: crypto.randomUUID(), type: 'raid', username,
      message: `${viewers} คน`,
    })
  })

  onUnmounted(() => client.disconnect())
  // ──────────────────────────────────────────────────

  return { messages, alerts, isConnected, error }
}
