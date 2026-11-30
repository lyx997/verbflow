<script setup lang="ts">
// 阶段内步骤指示：学习卡片 → 小测验 → 结果
defineProps<{ step: 1 | 2 | 3 }>()
const steps = ['学习卡片', '小测验', '看结果']
</script>

<template>
  <div class="steps" role="list" aria-label="本阶段步骤">
    <template v-for="(name, i) in steps" :key="name">
      <div class="st" role="listitem" :class="{ on: step === i + 1, done: step > i + 1 }" :aria-current="step === i + 1 ? 'step' : undefined">
        <span class="n">{{ step > i + 1 ? '✓' : i + 1 }}</span>{{ name }}
      </div>
      <span v-if="i < steps.length - 1" class="line" :class="{ done: step > i + 1 }" />
    </template>
  </div>
</template>

<style scoped>
.steps { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-3); }
.st { display: flex; align-items: center; gap: 5px; white-space: nowrap; }
.n { width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 650; background: var(--bg-sunken); }
.st.on { color: var(--text); font-weight: 600; }
.st.on .n { background: var(--accent); color: #fff; }
.st.done { color: var(--text-2); }
.st.done .n { background: var(--good-soft); color: var(--good); }
.line { flex: 1; height: 1.5px; background: var(--border); min-width: 8px; }
.line.done { background: var(--good); }
</style>
