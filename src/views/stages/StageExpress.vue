<script setup lang="ts">
// 第四阶段：主动表达。中译英、排序、填空、场景补全、中文回忆
import { computed, ref } from 'vue'
import { useApp } from '../../stores/app'
import { CATEGORY_LABELS } from '../../engine/judge'
import ExerciseRunner from '../../components/ExerciseRunner.vue'

const emit = defineEmits<{ (e: 'finish'): void }>()
const app = useApp()
const st = computed(() => app.session.stages.express)
const list = computed(() => app.session.plan.exercises)
const retry = ref<number[]>([])
const queue = computed(() => [...list.value.map((_, i) => i), ...retry.value])
const current = computed(() => list.value[queue.value[st.value.index]])
const results = computed(() => app.session.exerciseResults)
const correct = computed(() => results.value.filter((r) => r.verdict !== 'wrong').length)

function next(verdict: string) {
  const idx = queue.value[st.value.index]
  // 答错的题在本轮末尾再练一次（仅一次）
  if (verdict === 'wrong' && st.value.index < list.value.length && !retry.value.includes(idx)) retry.value.push(idx)
  st.value.index++
}
function again() {
  st.value.index = 0
  retry.value = []
}
</script>

<template>
  <div class="stack">
    <div class="row-between tiny faint tabular">
      <span>{{ Math.min(st.index + 1, queue.length) }} / {{ queue.length }}<template v-if="st.index >= list.length && current"> · 错题重练</template></span>
      <span>正确 {{ correct }} / {{ results.length }}</span>
    </div>
    <div class="bar"><i :style="{ width: (Math.min(st.index, queue.length) / Math.max(1, queue.length)) * 100 + '%' }" /></div>
    <div v-if="app.session.plan.focus.length && st.index === 0" class="tiny muted">今日专项：{{ app.session.plan.focus.map((f) => CATEGORY_LABELS[f]).join('、') }}</div>

    <ExerciseRunner v-if="current" :key="current.id + st.index" :exercise="current" @next="next" />

    <div v-else class="card raised stack" style="text-align: center; padding: 28px 18px">
      <div style="font-size: 34px">💬</div>
      <h3>主动表达完成</h3>
      <p class="muted small">完成 {{ results.length }} 道练习，正确率 {{ results.length ? Math.round((correct / results.length) * 100) : 0 }}%。</p>
      <button class="btn primary lg block" @click="emit('finish')">完成本阶段</button>
      <button class="btn ghost sm" @click="again">再练一遍</button>
    </div>
    <button v-if="current" class="btn ghost sm faint" style="align-self: center" @click="emit('finish')">提前完成本阶段</button>
  </div>
</template>
