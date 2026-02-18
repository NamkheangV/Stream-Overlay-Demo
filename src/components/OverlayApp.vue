<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import ChatBox from './ChatBox.vue'
import AlertPopup from './AlertPopup.vue'
import StatsBar from './StatsBar.vue'
import { useTwitchWebSocket } from '@/composables/useTwitchWebSocket'  // ← uncomment เมื่อใช้จริง

// ── Types ────────────────────────────────
export interface ChatMessage {
    id: string
    username: string
    message: string
    color: string
    timestamp: Date
}
export interface StreamAlert {
    id: string
    type: 'follower' | 'subscriber' | 'donation' | 'raid' | 'host'
    username: string
    message?: string
    amount?: number
}
export interface StreamStats {
    viewers: number
    followers: number
    subscribers: number
    uptime: string
}

// ── State ────────────────────────────────
const showChat = ref(true)
const isClickThrough = ref(false)
const currentAlert = ref<StreamAlert | null>(null)
const alertQueue = ref<StreamAlert[]>([])
const chatMessages = ref<ChatMessage[]>([])
const streamStats = ref<StreamStats>({
    viewers: 0, followers: 1247, subscribers: 89, uptime: '00:00:00',
})

// Twitch connection
const useTwitchMode = ref(false)
const showTwitchPanel = ref(false)
const twitchChannel = ref('')
const twitchConnected = ref(false)
const twitchError = ref<string | null>(null)
let twitchConnection: any = null

// ── Twitch Connection ─────────────────────
function toggleTwitchMode() {
    useTwitchMode.value = !useTwitchMode.value
    showTwitchPanel.value = useTwitchMode.value

    if (!useTwitchMode.value) {
        // ปิด Twitch mode → กลับไป Demo
        twitchConnected.value = false
        twitchConnection = null
        clearMessages()
        startDemoMode()
    } else {
        // เปิด Twitch mode → หยุด Demo
        stopDemoMode()
    }
}

function connectTwitch() {
    if (!twitchChannel.value.trim()) {
        twitchError.value = 'omi_vt'
        return
    }

    try {
        //  ← Uncomment เมื่อใช้จริง
        const { messages, alerts, isConnected, error } = useTwitchWebSocket(twitchChannel.value.trim())
        
        twitchConnection = { messages, alerts, isConnected, error }
        
        // Watch connection status
        watch(isConnected, (connected) => {
          twitchConnected.value = connected
          if (connected) {
            showTwitchPanel.value = false
            twitchError.value = null
          }
        })
        
        // Watch messages
        watch(messages, (newMessages) => {
          chatMessages.value = newMessages
        }, { deep: true })
        
        // Watch alerts
        watch(alerts, (newAlerts) => {
          if (newAlerts.length > 0) {
            const alert = newAlerts[newAlerts.length - 1]
            triggerAlert(alert)
          }
        }, { deep: true })
        
        // Watch errors
        watch(error, (err) => {
          if (err) twitchError.value = err
        })

        // Demo simulation (ลบเมื่อใช้จริง)
        // setTimeout(() => {
        //     twitchConnected.value = true
        //     showTwitchPanel.value = false
        //     addMessage({ username: 'System', message: `✅ เชื่อมต่อกับ #${twitchChannel.value} สำเร็จ!`, color: '#23a55a' })
        //     // เริ่ม demo เฉพาะ Twitch messages
        //     startTwitchDemoMessages()
        // }, 1000)

    } catch (err) {
        twitchError.value = String(err)
    }
}

// ── Window Controls ───────────────────────
let dragOffset = { x: 0, y: 0 }
async function startDrag(e: MouseEvent) {
    if (!window.electronAPI) return
    const pos = await window.electronAPI.getWindowPosition()
    dragOffset = { x: e.screenX - (pos.x ?? 0), y: e.screenY - (pos.y ?? 0) }
    document.addEventListener('mousemove', onDrag)
    document.addEventListener('mouseup', stopDrag, { once: true })
}
function onDrag(e: MouseEvent) {
    window.electronAPI?.moveWindow(e.screenX - dragOffset.x, e.screenY - dragOffset.y)
}
function stopDrag() {
    document.removeEventListener('mousemove', onDrag)
}
function toggleClickThrough() {
    isClickThrough.value = !isClickThrough.value
    window.electronAPI?.setClickThrough(isClickThrough.value)
}
function hideWindow() {
    window.electronAPI?.toggleWindow()
}

// ── Chat ──────────────────────────────────
function addMessage(msg: Omit<ChatMessage, 'id' | 'timestamp'>) {
    chatMessages.value.push({ ...msg, id: crypto.randomUUID(), timestamp: new Date() })
    if (chatMessages.value.length > 100) chatMessages.value.shift()
}
function clearMessages() {
    chatMessages.value = []
}

// ── Alerts ────────────────────────────────
function triggerAlert(alert: Omit<StreamAlert, 'id'>) {
    const a = { ...alert, id: crypto.randomUUID() }
    currentAlert.value ? alertQueue.value.push(a) : displayAlert(a)
}
function displayAlert(alert: StreamAlert) {
    currentAlert.value = alert
    setTimeout(() => {
        currentAlert.value = null
        setTimeout(() => {
            if (alertQueue.value.length) displayAlert(alertQueue.value.shift()!)
        }, 400)
    }, 5000)
}

// ── Uptime ────────────────────────────────
let uptimeSec = 0
setInterval(() => {
    uptimeSec++
    const h = Math.floor(uptimeSec / 3600)
    const m = Math.floor((uptimeSec % 3600) / 60)
    const s = uptimeSec % 60
    streamStats.value.uptime = [h, m, s].map(n => String(n).padStart(2, '0')).join(':')
}, 1000)

// ── DEMO MODE ─────────────────────────────
let demoIntervals: ReturnType<typeof setInterval>[] = []

function startDemoMode() {
    const names = ['StreamerTH', 'GamerPro', 'ViewerX', 'NinjaFan', 'CoolPlayer']
    const msgs = ['สวัสดีครับ 👋', 'GG!', '555', 'สู้ๆ! 💪', 'เทพมาก', 'POG', 'LUL']
    const colors = ['#5865f2', '#23a55a', '#f0b232', '#ed4245', '#eb459e', '#3ba55c']

    demoIntervals.push(
        setInterval(() => {
            if (Math.random() > 0.3) {
                addMessage({
                    username: names[Math.floor(Math.random() * names.length)],
                    message: msgs[Math.floor(Math.random() * msgs.length)],
                    color: colors[Math.floor(Math.random() * colors.length)],
                })
            }
        }, 2800)
    )

    demoIntervals.push(
        setInterval(() => {
            const types: StreamAlert['type'][] = ['follower', 'subscriber', 'donation', 'raid']
            const type = types[Math.floor(Math.random() * types.length)]
            triggerAlert({
                type,
                username: names[Math.floor(Math.random() * names.length)],
                amount: type === 'donation' ? Math.floor(Math.random() * 500) + 50 : undefined,
                message: type === 'raid' ? `${Math.floor(Math.random() * 50) + 5} คน` : undefined,
            })
        }, 18000)
    )

    demoIntervals.push(
        setInterval(() => {
            streamStats.value.viewers = Math.floor(Math.random() * 60) + 5
        }, 8000)
    )
}

function startTwitchDemoMessages() {
    // จำลองข้อความจาก Twitch
    const realNames = ['xQc', 'Shroud', 'Pokimane', 'Summit1g', 'DrDisrespect']
    const realMsgs = ['Nice play!', 'That was insane', 'LUL', 'PogChamp', 'Kappa', 'EZ Clap']
    const colors = ['#FF0000', '#0000FF', '#1E90FF', '#FF69B4', '#8A2BE2']

    demoIntervals.push(
        setInterval(() => {
            addMessage({
                username: realNames[Math.floor(Math.random() * realNames.length)],
                message: realMsgs[Math.floor(Math.random() * realMsgs.length)],
                color: colors[Math.floor(Math.random() * colors.length)],
            })
        }, 3000)
    )
}

function stopDemoMode() {
    demoIntervals.forEach(clearInterval)
    demoIntervals = []
}

// ── Mount ─────────────────────────────────
onMounted(() => {
    window.electronAPI?.onClickThroughChanged(v => { isClickThrough.value = v })
    addMessage({ username: 'System', message: '🎮 Stream Overlay เริ่มทำงาน!', color: '#23a55a' })
    addMessage({ username: 'System', message: '📌 กด "▶️ Connect" เพื่อเชื่อมต่อ Twitch', color: '#5865f2' })
    startDemoMode()
})
</script>

<template>
    <div class="flex flex-col h-screen w-full select-none">

        <!-- ══════════════════════════════════════
         Title Bar
        ══════════════════════════════════════ -->
        <div class="drag-region flex items-center justify-between px-3 py-2
             bg-[#1e1f22] border-b border-white/[0.06] rounded-t-2xl" @mousedown="startDrag">
            <!-- Brand + Twitch status -->
            <div class="no-drag flex items-center gap-2">
                <!-- Status dot -->
                <div :class="[
                    'w-2.5 h-2.5 rounded-full transition-all',
                    twitchConnected ? 'bg-[#23a55a] shadow-[0_0_8px_#23a55a] animate-[pulseDot_2s_infinite]'
                        : 'bg-red-500 opacity-50'
                ]"></div>
                <span class="text-[11px] font-bold tracking-[0.12em] text-white/60 uppercase">
                    {{ twitchConnected ? 'Connected' : 'Demo Mode' }}
                </span>
            </div>

            <!-- Controls -->
            <div class="no-drag flex items-center gap-1">
                <!-- Twitch toggle -->
                <button @click="toggleTwitchMode" :title="useTwitchMode ? 'ปิดการเชื่อมต่อ Twitch' : 'เชื่อมต่อ Twitch'"
                    :class="[
                        'px-2 py-1 rounded-md text-[10px] font-semibold transition-all duration-200 border',
                        useTwitchMode
                            ? 'bg-purple-500/20 text-purple-400 border-purple-500/40'
                            : 'bg-white/[0.04] text-white/40 border-transparent hover:bg-white/[0.08]',
                    ]">
                    {{ useTwitchMode ? '🟣 Twitch' : '▶️ Connect' }}
                </button>

                <!-- Click-through toggle -->
                <button @click="toggleClickThrough" :class="[
                    'px-2 py-1 rounded-md text-[10px] font-semibold transition-all duration-200 border',
                    isClickThrough
                        ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                        : 'bg-white/[0.04] text-white/40 border-transparent hover:bg-white/[0.08]',
                ]">
                    {{ isClickThrough ? '🔓' : '🔒' }}
                </button>

                <!-- Chat toggle -->
                <button @click="showChat = !showChat" :class="[
                    'p-1.5 rounded-md text-sm transition-all duration-150',
                    showChat ? 'text-[#5865f2] bg-[#5865f2]/15' : 'text-white/30 hover:text-white/60',
                ]">💬</button>

                <!-- Hide -->
                <button @click="hideWindow"
                    class="p-1.5 rounded-md text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all text-sm">✕</button>
            </div>
        </div>

        <!-- ══════════════════════════════════════
         Body
    ══════════════════════════════════════ -->
        <div class="flex flex-col flex-1 bg-[#2b2d31]/92 backdrop-blur-xl overflow-hidden rounded-b-2xl">

            <!-- Twitch connection panel (แสดงเมื่อกด Connect) -->
            <Transition name="panel-slide">
                <div v-if="showTwitchPanel" class="mx-2 mt-2 p-3 bg-[#5865f2]/10 border border-[#5865f2]/30 rounded-xl">
                    <div class="flex items-center gap-2 mb-2">
                        <span class="text-xs font-semibold text-[#5865f2]">🟣 เชื่อมต่อ Twitch</span>
                    </div>
                    <div class="flex gap-2">
                        <input v-model="twitchChannel" @keyup.enter="connectTwitch" placeholder="ชื่อช่อง (เช่น shroud)"
                            class="flex-1 px-2 py-1.5 text-xs bg-[#1e1f22] border border-white/10 rounded-lg
                     text-white placeholder-white/30 focus:outline-none focus:border-[#5865f2]/50" />
                        <button @click="connectTwitch" :disabled="!twitchChannel || twitchConnected" class="px-3 py-1.5 text-xs font-semibold bg-[#5865f2] text-white rounded-lg
                     hover:bg-[#4752c4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                            {{ twitchConnected ? '✓ เชื่อมต่อแล้ว' : 'เชื่อมต่อ' }}
                        </button>
                    </div>
                    <p v-if="twitchError" class="text-[10px] text-red-400 mt-1">{{ twitchError }}</p>
                </div>
            </Transition>

            <!-- Stats -->
            <StatsBar :stats="streamStats" />

            <!-- Alert -->
            <Transition name="alert-pop">
                <AlertPopup v-if="currentAlert" :alert="currentAlert" @dismissed="currentAlert = null" />
            </Transition>

            <!-- Chat -->
            <Transition name="panel-slide">
                <ChatBox v-if="showChat" :messages="chatMessages" @clear="clearMessages" />
            </Transition>

            <!-- Empty state -->
            <div v-if="!showChat" class="flex-1 flex items-center justify-center">
                <p class="text-xs text-white/20">กด 💬 เพื่อดูแชท</p>
            </div>
        </div>
    </div>
</template>

<style scoped>
.alert-pop-enter-active {
    transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.alert-pop-leave-active {
    transition: all 0.25s ease-in;
}

.alert-pop-enter-from,
.alert-pop-leave-to {
    opacity: 0;
    transform: scale(0.85) translateY(-8px);
}

.panel-slide-enter-active {
    transition: all 0.25s ease-out;
}

.panel-slide-leave-active {
    transition: all 0.2s ease-in;
}

.panel-slide-enter-from,
.panel-slide-leave-to {
    opacity: 0;
    transform: translateY(-8px);
    max-height: 0;
}
</style>