<template>
  <div class="flex flex-col flex-1 overflow-hidden min-h-0">

    <!-- Header -->
    <div class="flex items-center justify-between px-3 py-2 border-b border-white/[0.05]">
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-[#23a55a] animate-[pulseDot_2s_infinite]"></div>
        <span class="text-[11px] font-semibold text-white/55"># live-chat</span>
        <span class="text-[10px] text-white/20 tabular-nums">({{ messages.length }})</span>
      </div>
      <button
        @click="$emit('clear')"
        class="text-[10px] text-white/25 hover:text-white/55 transition-colors
               px-2 py-0.5 rounded hover:bg-white/[0.05]"
      >ล้าง</button>
    </div>

    <!-- Messages list -->
    <div
      ref="listEl"
      class="flex-1 overflow-y-auto overflow-x-hidden px-2 py-2 space-y-0.5 scrollbar-thin min-h-0"
    >
      <TransitionGroup name="msg">
        <div
          v-for="msg in messages"
          :key="msg.id"
          class="group flex items-start gap-2 px-2 py-1.5 rounded-lg
                 hover:bg-white/[0.04] transition-colors duration-100"
        >
          <!-- Avatar -->
          <div
            class="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center
                   text-xs font-bold mt-0.5 border"
            :style="{
              backgroundColor: msg.color + '22',
              borderColor:     msg.color + '44',
              color:           msg.color,
            }"
          >{{ msg.username[0].toUpperCase() }}</div>

          <!-- Content -->
          <div class="flex-1 min-w-0">
            <div class="flex items-baseline gap-2">
              <span class="text-[12px] font-semibold leading-tight truncate"
                    :style="{ color: msg.color }">
                {{ msg.username }}
              </span>
              <span class="text-[10px] text-white/20 flex-shrink-0
                           opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                {{ fmt(msg.timestamp) }}
              </span>
            </div>
            <p class="text-[12px] text-white/75 leading-snug break-words">
              {{ msg.message }}
            </p>
          </div>
        </div>
      </TransitionGroup>

      <!-- Empty state -->
      <div v-if="messages.length === 0"
           class="flex flex-col items-center justify-center gap-2 py-10">
        <span class="text-2xl opacity-30">💬</span>
        <p class="text-xs text-white/20">รอข้อความจากแชท…</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'

interface ChatMessage {
  id:        string
  username:  string
  message:   string
  color:     string
  timestamp: Date
}

const props = defineProps<{ messages: ChatMessage[] }>()
defineEmits(['clear'])

const listEl = ref<HTMLElement>()

// Auto-scroll on new message
watch(
  () => props.messages.length,
  async () => {
    await nextTick()
    if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight
  }
)

function fmt(d: Date) {
  return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
}
</script>

<style scoped>
.msg-enter-active  { transition: all 0.18s ease-out; }
.msg-enter-from    { transform: translateX(12px); opacity: 0; }
.msg-leave-active  { transition: all 0.1s ease-in; position: absolute; width: 100%; }
.msg-leave-to      { opacity: 0; }
</style>
