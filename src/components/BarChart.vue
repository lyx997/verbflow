<script setup lang="ts">
// 轻量柱状图 + 折线（SVG），用于学习时长与正确率趋势
import { computed, ref } from 'vue'
const props = defineProps<{ labels: string[]; values: number[]; line?: (number | null)[]; unit?: string; lineUnit?: string; goal?: number }>()
const W = 600
const H = 180
const PAD = { l: 8, r: 8, t: 16, b: 22 }
const max = computed(() => Math.max(props.goal || 0, ...props.values, 1) * 1.1)
const bw = computed(() => (W - PAD.l - PAD.r) / Math.max(1, props.values.length))
const y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / max.value)
const ly = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v)
const hover = ref<number | null>(null)
const linePath = computed(() => {
  if (!props.line) return ''
  let d = ''
  props.line.forEach((v, i) => {
    if (v == null) return
    const x = PAD.l + bw.value * (i + 0.5)
    d += (d ? ' L' : 'M') + x.toFixed(1) + ' ' + ly(v).toFixed(1)
  })
  return d
})
const labelEvery = computed(() => Math.ceil(props.labels.length / 8))
</script>

<template>
  <div class="chart">
    <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" @mouseleave="hover = null">
      <line v-if="goal" :x1="PAD.l" :x2="W - PAD.r" :y1="y(goal)" :y2="y(goal)" stroke="var(--border-strong)" stroke-dasharray="4 4" />
      <g v-for="(v, i) in values" :key="i" @mouseenter="hover = i" @click="hover = i">
        <rect :x="PAD.l + bw * i" :y="PAD.t" :width="bw" :height="H - PAD.t - PAD.b" fill="transparent" />
        <rect :x="PAD.l + bw * i + bw * 0.18" :y="y(v)" :width="bw * 0.64" :height="Math.max(0, H - PAD.b - y(v))" rx="3"
          :fill="hover === i ? 'var(--accent)' : 'color-mix(in srgb, var(--accent) 55%, transparent)'" />
        <text v-if="i % labelEvery === 0 || i === values.length - 1" :x="PAD.l + bw * (i + 0.5)" :y="H - 6" text-anchor="middle" font-size="11" fill="var(--text-3)">{{ labels[i] }}</text>
      </g>
      <path v-if="linePath" :d="linePath" fill="none" stroke="var(--good)" stroke-width="2" vector-effect="non-scaling-stroke" />
      <template v-for="(v, i) in line || []" :key="'p' + i">
        <ellipse v-if="v != null" :cx="PAD.l + bw * (i + 0.5)" :cy="ly(v)" rx="4" ry="3.2" fill="var(--good)" />
      </template>
    </svg>
    <div class="legend tiny faint row" style="gap: 14px">
      <span class="row" style="gap: 4px"><i class="sw" style="background: var(--accent)" /> 学习时长（{{ unit || '分钟' }}）</span>
      <span v-if="line" class="row" style="gap: 4px"><i class="sw" style="background: var(--good); height: 2px" /> 正确率</span>
      <span v-if="hover !== null" class="grow" style="text-align: right; color: var(--text)">
        {{ labels[hover] }} · {{ values[hover] }} {{ unit || '分钟' }}<template v-if="line && line[hover] != null"> · {{ Math.round((line[hover] as number) * 100) }}%</template>
      </span>
    </div>
  </div>
</template>

<style scoped>
.chart svg { width: 100%; height: 170px; display: block; }
.sw { display: inline-block; width: 10px; height: 10px; border-radius: 3px; }
</style>
