<script setup lang="ts">
// 到期复习：单词、搭配用卡片；场景句和曾经答错的表达用主动翻译
import { computed, ref } from 'vue'
import type { Exercise } from '../types'
import { useApp } from '../stores/app'
import { sentenceMap } from '../data'
import { translateExercise } from '../engine/exercises'
import PageHeader from '../components/PageHeader.vue'
import FlashCard from '../components/FlashCard.vue'
import ExerciseRunner from '../components/ExerciseRunner.vue'

const app = useApp()
// 进入页面时固定队列，避免复习过程中队列跳动
const queue = ref(
  app.dueRecords
    .slice()
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt)
    .slice(0, 60)
    .map((r) => ({ type: r.itemType, id: r.itemId })),
)
const idx = ref(0)
const done = ref(0)
const current = computed(() => queue.value[idx.value])
const exercise = computed<Exercise | null>(() => {
  const c = current.value
  if (!c || c.type !== 'sentence') return null
  const s = sentenceMap.get(c.id)
  return s ? translateExercise(s) : null
})
function next() {
  idx.value++
  done.value++
}
</script>

<template>
  <main class="page no-nav stack">
    <PageHeader title="复习" back="/" :sub="`今日到期 ${queue.length} 项 · 已完成 ${done}`" />
    <div class="bar good"><i :style="{ width: (idx / Math.max(1, queue.length)) * 100 + '%' }" /></div>
    <template v-if="current">
      <ExerciseRunner v-if="current.type === 'sentence' && exercise" :key="'s' + idx" :exercise="exercise" practice @next="next" />
      <FlashCard v-else-if="current.type !== 'sentence'" :key="current.id + idx" :type="current.type" :id="current.id" badge="复习" @rated="next" />
      <button v-else class="btn" @click="next">跳过</button>
    </template>
    <div v-else class="card raised stack" style="text-align: center; padding: 30px 18px">
      <div style="font-size: 34px">✅</div>
      <h3>{{ queue.length ? '复习完成' : '现在没有需要复习的内容' }}</h3>
      <p class="small muted">记忆曲线会在合适的时间把内容再次带回来。</p>
      <router-link to="/" class="btn primary lg block">返回首页</router-link>
      <router-link to="/practice?focus=weak" class="btn ghost">练习薄弱点</router-link>
    </div>
  </main>
</template>
