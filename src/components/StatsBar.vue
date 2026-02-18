<script setup lang="ts">
defineProps<{
    stats: {
        viewers: number
        followers: number
        subscribers: number
        uptime: string
    }
}>()

// ── Inline sub-components ────────────────
const StatChip = {
    props: ['icon', 'value', 'label', 'accent'],
    template: `
    <div class="flex items-center gap-1.5 px-2">
      <span class="text-xs leading-none">{{ icon }}</span>
      <span class="text-xs font-bold leading-none tabular-nums" :style="{ color: accent }">
        {{ value.toLocaleString() }}
      </span>
      <span class="text-[10px] text-white/25 leading-none">{{ label }}</span>
    </div>
  `,
}

const Divider = {
    template: `<div class="w-px h-3 bg-white/[0.08] mx-0.5"></div>`,
}
</script>

<template>
    <div class="flex items-center gap-0 px-3 py-2 border-b border-white/[0.05]">

        <StatChip icon="👁️" :value="stats.viewers" label="ผู้ชม" accent="#5865f2" />
        <Divider />
        <StatChip icon="❤️" :value="stats.followers" label="Follow" accent="#eb459e" />
        <Divider />
        <StatChip icon="⭐" :value="stats.subscribers" label="Sub" accent="#f0b232" />

        <!-- Live badge + uptime -->
        <div class="ml-auto flex items-center gap-2">
            <div class="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/25">
                <div class="w-1.5 h-1.5 rounded-full bg-red-500 animate-[pulseDot_2s_infinite]"></div>
                <span class="text-[10px] font-bold text-red-400 uppercase tracking-wide">LIVE</span>
            </div>
            <span class="text-[10px] font-mono text-white/25">{{ stats.uptime }}</span>
        </div>
    </div>
</template>
