/**
 * useTwitchWebSocket.ts
 * ───────────────────────────────────────────────────────────────
 * เชื่อมต่อ Twitch IRC ผ่าน WebSocket โดยตรง (ไม่ต้องใช้ tmi.js)
 * ใช้งานได้ใน Electron โดยไม่ต้อง config network
 * ───────────────────────────────────────────────────────────────
 */

import { ref, onUnmounted } from 'vue'

interface ChatMessage {
    id: string
    username: string
    message: string
    color: string
    timestamp: Date
    badges?: string[]
}

interface StreamAlert {
    id: string
    type: 'follower' | 'subscriber' | 'donation' | 'raid' | 'host'
    username: string
    amount?: number
    message?: string
}

export function useTwitchWebSocket(channelName: string) {
    const messages = ref<ChatMessage[]>([])
    const alerts = ref<StreamAlert[]>([])
    const isConnected = ref(false)
    const error = ref<string | null>(null)

    let ws: WebSocket | null = null
    let pingInterval: ReturnType<typeof setInterval> | null = null

    // ─────────────────────────────────────────────────────
    // เชื่อมต่อ Twitch IRC WebSocket
    // ─────────────────────────────────────────────────────
    function connect() {
        try {
            // Twitch IRC WebSocket endpoint
            ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443')

            ws.onopen = () => {
                console.log('✅ Connected to Twitch IRC')

                // ส่งคำสั่งเชื่อมต่อแบบ anonymous (ไม่ต้อง OAuth)
                ws!.send('CAP REQ :twitch.tv/tags twitch.tv/commands')
                ws!.send('PASS oauth:anonymous')  // anonymous login
                ws!.send('NICK justinfan12345')   // anonymous username (justinfan + random number)
                ws!.send(`JOIN #${channelName.toLowerCase()}`)

                isConnected.value = true
                error.value = null

                // Ping server ทุก 30 วินาทีเพื่อไม่ให้ disconnect
                pingInterval = setInterval(() => {
                    if (ws?.readyState === WebSocket.OPEN) {
                        ws.send('PING :tmi.twitch.tv')
                    }
                }, 30000)
            }

            ws.onmessage = (event) => {
                const lines = event.data.split('\r\n')

                for (const line of lines) {
                    if (!line) continue

                    // ตอบ PING
                    if (line.startsWith('PING')) {
                        ws!.send('PONG :tmi.twitch.tv')
                        continue
                    }

                    // Parse ข้อความ
                    if (line.includes('PRIVMSG')) {
                        parseMessage(line)
                    }

                    // Parse subscriptions
                    if (line.includes('USERNOTICE')) {
                        parseUserNotice(line)
                    }
                }
            }

            ws.onerror = (err) => {
                console.error('❌ Twitch WebSocket error:', err)
                error.value = 'Connection error'
                isConnected.value = false
            }

            ws.onclose = () => {
                console.log('🔌 Disconnected from Twitch')
                isConnected.value = false
                if (pingInterval) {
                    clearInterval(pingInterval)
                    pingInterval = null
                }
            }

        } catch (err) {
            console.error('Failed to connect:', err)
            error.value = String(err)
        }
    }

    // ─────────────────────────────────────────────────────
    // Parse ข้อความแชท
    // ─────────────────────────────────────────────────────
    function parseMessage(line: string) {
        try {
            const tags = parseTags(line)
            const username = tags['display-name'] || extractUsername(line)
            const color = tags.color || generateColor(username)
            const messageText = extractMessage(line)

            if (!username || !messageText) return

            messages.value.push({
                id: tags.id || crypto.randomUUID(),
                username,
                message: messageText,
                color,
                timestamp: new Date(),
                badges: tags.badges?.split(',') || [],
            })

            // เก็บแค่ 150 ข้อความล่าสุด
            if (messages.value.length > 150) {
                messages.value.shift()
            }

        } catch (err) {
            console.error('Parse message error:', err)
        }
    }

    // ─────────────────────────────────────────────────────
    // Parse USERNOTICE (sub, resub, raid, etc.)
    // ─────────────────────────────────────────────────────
    function parseUserNotice(line: string) {
        try {
            const tags = parseTags(line)
            const msgId = tags['msg-id']
            const username = tags['display-name'] || tags.login || 'Anonymous'

            if (msgId === 'sub' || msgId === 'resub') {
                alerts.value.push({
                    id: crypto.randomUUID(),
                    type: 'subscriber',
                    username,
                    message: tags['msg-param-cumulative-months']
                        ? `${tags['msg-param-cumulative-months']} เดือน`
                        : undefined,
                })
            }

            if (msgId === 'raid') {
                const viewers = tags['msg-param-viewerCount'] || '0'
                alerts.value.push({
                    id: crypto.randomUUID(),
                    type: 'raid',
                    username,
                    message: `${viewers} คน`,
                })
            }

        } catch (err) {
            console.error('Parse usernotice error:', err)
        }
    }

    // ─────────────────────────────────────────────────────
    // Helper functions
    // ─────────────────────────────────────────────────────

    // Parse IRC tags (key=value;key=value;...)
    function parseTags(line: string): Record<string, string> {
        const tagsMatch = line.match(/^@([^ ]+)/)
        if (!tagsMatch) return {}

        const tags: Record<string, string> = {}
        const tagPairs = tagsMatch[1].split(';')

        for (const pair of tagPairs) {
            const [key, value] = pair.split('=')
            if (key && value !== undefined) {
                tags[key] = value.replace(/\\s/g, ' ')
            }
        }

        return tags
    }

    // ดึง username จาก IRC line
    function extractUsername(line: string): string {
        const match = line.match(/:([^!]+)!/)
        return match ? match[1] : ''
    }

    // ดึงข้อความจาก PRIVMSG
    function extractMessage(line: string): string {
        const match = line.match(/PRIVMSG #[^ ]+ :(.+)$/)
        return match ? match[1] : ''
    }

    // สร้างสีจากชื่อ (ถ้าไม่มี color tag)
    function generateColor(username: string): string {
        const colors = [
            '#FF0000', '#0000FF', '#008000', '#B22222', '#FF7F50',
            '#9ACD32', '#FF4500', '#2E8B57', '#DAA520', '#D2691E',
            '#5F9EA0', '#1E90FF', '#FF69B4', '#8A2BE2', '#00FF7F'
        ]
        let hash = 0
        for (let i = 0; i < username.length; i++) {
            hash = username.charCodeAt(i) + ((hash << 5) - hash)
        }
        return colors[Math.abs(hash) % colors.length]
    }

    // ─────────────────────────────────────────────────────
    // เริ่มเชื่อมต่อทันที
    // ─────────────────────────────────────────────────────
    connect()

    // Cleanup เมื่อ component ถูก unmount
    onUnmounted(() => {
        if (ws) {
            ws.close()
            ws = null
        }
        if (pingInterval) {
            clearInterval(pingInterval)
        }
    })

    return {
        messages,
        alerts,
        isConnected,
        error,
        reconnect: connect,
    }
}