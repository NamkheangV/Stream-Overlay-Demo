<script setup lang="ts">
import { computed } from 'vue'

interface StreamAlert {
    id: string
    type: 'follower' | 'subscriber' | 'donation' | 'raid' | 'host'
    username: string
    message?: string
    amount?: number
}

const props = defineProps<{ alert: StreamAlert }>()
defineEmits(['dismissed'])

const THEMES = {
    follower: { icon: '❤️', label: 'New Follower!', accent: '#eb459e', bg: 'rgba(235,69,158,0.10)', iconBg: 'rgba(235,69,158,0.15)', border: 'rgba(235,69,158,0.30)', glow: 'rgba(235,69,158,0.25)' },
    subscriber: { icon: '⭐', label: 'New Subscriber!', accent: '#f0b232', bg: 'rgba(240,178,50,0.10)', iconBg: 'rgba(240,178,50,0.15)', border: 'rgba(240,178,50,0.30)', glow: 'rgba(240,178,50,0.25)' },
    donation: { icon: '💰', label: 'Donation!', accent: '#23a55a', bg: 'rgba(35,165,90,0.10)', iconBg: 'rgba(35,165,90,0.15)', border: 'rgba(35,165,90,0.30)', glow: 'rgba(35,165,90,0.25)' },
    raid: { icon: '🎉', label: 'Raid!', accent: '#a855f7', bg: 'rgba(168,85,247,0.10)', iconBg: 'rgba(168,85,247,0.15)', border: 'rgba(168,85,247,0.30)', glow: 'rgba(168,85,247,0.25)' },
    host: { icon: '📡', label: 'Host!', accent: '#3ba7f5', bg: 'rgba(59,167,245,0.10)', iconBg: 'rgba(59,167,245,0.15)', border: 'rgba(59,167,245,0.30)', glow: 'rgba(59,167,245,0.25)' },
} as const

const theme = computed(() => THEMES[props.alert.type])
</script>

<template>
    <div class="mx-2.5 my-2">
        <div class="relative overflow-hidden rounded-xl border" :style="{
            background: theme.bg,
            borderColor: theme.border,
            boxShadow: `0 4px 24px ${theme.glow}`,
        }">
            <!-- Glow sweep -->
            <div class="absolute inset-0 opacity-10 pointer-events-none"
                :style="{ background: `linear-gradient(120deg, ${theme.accent} 0%, transparent 60%)` }"></div>

            <div class="relative flex items-center gap-3 p-3">
                <!-- Icon badge -->
                <div class="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-2xl
                 border animate-bounce-in" :style="{ background: theme.iconBg, borderColor: theme.border }">{{
                    theme.icon }}</div>

                <!-- Text -->
                <div class="flex-1 min-w-0">
                    <p class="text-[10px] font-bold uppercase tracking-widest mb-0.5" :style="{ color: theme.accent }">
                        {{ theme.label }}
                    </p>
                    <p class="text-[13px] font-bold text-white leading-tight truncate">
                        {{ alert.username }}
                    </p>
                    <p v-if="alert.amount" class="text-[11px] text-white/50 mt-0.5">💰 {{ alert.amount }} บาท</p>
                    <p v-if="alert.message" class="text-[11px] text-white/50 mt-0.5">{{ alert.message }}</p>
                </div>

                <!-- Dismiss -->
                <button @click="$emit('dismissed')"
                    class="flex-shrink-0 text-white/25 hover:text-white/60 transition-colors p-1 rounded">✕</button>
            </div>

            <!-- Countdown bar -->
            <div class="h-0.5" :style="{ background: theme.border }">
                <div class="h-full rounded-full animate-[shrink_5s_linear_forwards]"
                    :style="{ background: theme.accent }"></div>
            </div>
        </div>
    </div>
</template>
