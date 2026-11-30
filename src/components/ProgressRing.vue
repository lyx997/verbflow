<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ value: number; size?: number; stroke?: number }>()
const s = computed(() => props.size || 120)
const w = computed(() => props.stroke || 10)
const r = computed(() => (s.value - w.value) / 2)
const c = computed(() => 2 * Math.PI * r.value)
</script>

<template>
  <div class="ring" :style="{ width: s + 'px', height: s + 'px' }">
    <svg :width="s" :height="s" :viewBox="`0 0 ${s} ${s}`">
      <circle :cx="s / 2" :cy="s / 2" :r="r" fill="none" stroke="var(--bg-sunken)" :stroke-width="w" />
      <circle :cx="s / 2" :cy="s / 2" :r="r" fill="none" stroke="var(--accent)" :stroke-width="w" stroke-linecap="round"
        :stroke-dasharray="c" :stroke-dashoffset="c * (1 - Math.max(0, Math.min(1, value)))" :transform="`rotate(-90 ${s / 2} ${s / 2})`" style="transition: stroke-dashoffset .6s ease" />
    </svg>
    <div class="ring-inner"><slot /></div>
  </div>
</template>

<style scoped>
.ring { position: relative; flex-shrink: 0; }
.ring-inner { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
</style>
