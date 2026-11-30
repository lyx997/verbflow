<script setup lang="ts">
// 情景对话：逐句朗读、整段播放、隐藏英文自测
import { ref } from 'vue'
import type { DialogueLine } from '../types'
import { useApp } from '../stores/app'
import { tts } from '../engine/tts'
import SpeakButton from './SpeakButton.vue'
import Icon from './Icon.vue'

const props = defineProps<{ lines: DialogueLine[] }>()
const app = useApp()
const playingIdx = ref(-1)
const hideEn = ref(false)
let stopFlag = false

async function playAll() {
  if (playingIdx.value >= 0) {
    stopFlag = true
    tts.stop()
    playingIdx.value = -1
    return
  }
  stopFlag = false
  for (let i = 0; i < props.lines.length; i++) {
    if (stopFlag) break
    playingIdx.value = i
    await app.speak(props.lines[i].en)
    await new Promise((r) => setTimeout(r, 350))
  }
  playingIdx.value = -1
}
</script>

<template>
  <div class="stack">
    <div class="row-between">
      <button class="btn soft sm" @click="playAll"><Icon :name="playingIdx >= 0 ? 'pause' : 'play'" :size="15" /> {{ playingIdx >= 0 ? '停止' : '播放整段对话' }}</button>
      <button class="btn ghost sm" @click="hideEn = !hideEn">{{ hideEn ? '显示英文' : '隐藏英文自测' }}</button>
    </div>
    <div v-for="(l, i) in lines" :key="i" class="bubble-row" :class="l.speaker">
      <div class="bubble" :class="{ playing: playingIdx === i }">
        <div class="tiny faint">{{ l.role }}</div>
        <div class="row" style="gap: 2px; align-items: flex-start">
          <div class="grow">
            <div class="en b-en" :class="{ blur: hideEn }">{{ l.en }}</div>
            <div class="small muted">{{ l.zh }}</div>
          </div>
          <SpeakButton :text="l.en" :size="17" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bubble-row { display: flex; }
.bubble-row.B { justify-content: flex-end; }
.bubble { max-width: 88%; padding: 10px 12px; border-radius: 14px; background: var(--bg-elev); border: 1px solid var(--border); transition: border-color 0.2s; }
.bubble-row.B .bubble { background: var(--accent-soft); border-color: transparent; }
.bubble.playing { border-color: var(--accent); }
.b-en { font-size: 15.5px; font-weight: 520; }
.blur { filter: blur(5px); user-select: none; }
</style>
