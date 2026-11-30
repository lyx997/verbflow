<script setup lang="ts">
// 阶段倒计时：基于时间戳累计，切换页面/刷新不丢失；超时不强制结束
import { computed } from 'vue'
import type { StageId } from '../types'
import { useApp } from '../stores/app'
import Icon from './Icon.vue'

const props = defineProps<{ stage: StageId }>()
const app = useApp()
const st = computed(() => app.session.stages[props.stage])
const remaining = computed(() => app.stageRemaining(props.stage))
const total = computed(() => app.stageMs(props.stage))
const over = computed(() => remaining.value < 0)
function fmt(ms: number) {
  const s = Math.floor(Math.abs(ms) / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
const pct = computed(() => Math.min(1, st.value.elapsedMs / total.value))
function toggle() {
  if (st.value.running) app.pauseStage(props.stage)
  else app.startStage(props.stage)
}
</script>

<template>
  <div class="timer" :class="{ over, paused: !st.running }">
    <button class="icon-btn" :aria-label="st.running ? '暂停计时' : '继续计时'" @click="toggle">
      <Icon :name="st.running ? 'pause' : 'play'" :size="17" />
    </button>
    <div class="t-main">
      <div class="t-time tabular">{{ over ? '+' : '' }}{{ fmt(remaining) }}</div>
      <div class="bar" style="height: 3px"><i :style="{ width: pct * 100 + '%' }" /></div>
    </div>
  </div>
</template>

<style scoped>
.timer { display: flex; align-items: center; gap: 2px; padding: 2px 10px 2px 2px; border-radius: 12px; background: var(--bg-elev); border: 1px solid var(--border); }
.t-main { display: flex; flex-direction: column; gap: 3px; min-width: 52px; }
.t-time { font-size: 15px; font-weight: 650; line-height: 1; }
.timer.paused .t-time { color: var(--text-3); }
.timer.over .t-time { color: var(--warn); }
</style>
