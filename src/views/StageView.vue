<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import type { StageId } from '../types'
import { useApp } from '../stores/app'
import { STAGES } from '../engine/planner'
import PageHeader from '../components/PageHeader.vue'
import StageTimer from '../components/StageTimer.vue'
import StageVocab from './stages/StageVocab.vue'
import StageVerbs from './stages/StageVerbs.vue'
import StageScene from './stages/StageScene.vue'
import StageExpress from './stages/StageExpress.vue'
import Icon from '../components/Icon.vue'

const route = useRoute()
const router = useRouter()
const app = useApp()
const stageId = computed(() => route.params.stage as StageId)
const meta = computed(() => STAGES.find((s) => s.id === stageId.value))
const idx = computed(() => STAGES.findIndex((s) => s.id === stageId.value))
const comp = { vocab: StageVocab, verbs: StageVerbs, scene: StageScene, express: StageExpress }
const st = computed(() => app.session.stages[stageId.value])

onMounted(() => {
  if (!meta.value) return router.replace('/study')
  if (!st.value.done) app.startStage(stageId.value)
})

// 去往详情页（单词/搭配/场景/网络）视为学习中，继续计时；返回首页等则暂停
onBeforeRouteLeave((to) => {
  if (!meta.value) return
  const studying = /^\/(study|word|phrase|verb|scene|network)/.test(to.path)
  if (!studying || to.path === '/study') app.pauseStage(stageId.value)
})

function finish() {
  app.completeStage(stageId.value)
  const next = STAGES.slice(idx.value + 1).find((s) => !app.session.stages[s.id].done) || STAGES.find((s) => !app.session.stages[s.id].done)
  if (next) router.replace(`/study/${next.id}`)
  else router.replace(`/report/${app.today}`)
}
</script>

<template>
  <main v-if="meta" class="page no-nav stack">
    <PageHeader :title="meta.name" back="/study" :sub="`第 ${idx + 1} / 4 阶段 · ${meta.desc}`">
      <StageTimer v-if="!st.done" :stage="stageId" />
      <span v-else class="chip good"><Icon name="check" :size="14" /> 已完成</span>
    </PageHeader>
    <div v-if="app.autoPausedStage === stageId && !st.running && !st.done" class="card tight row-between" style="background: var(--accent-soft); border-color: transparent">
      <span class="small">你离开了一段时间，计时已自动暂停。</span>
      <button class="btn sm primary" @click="app.startStage(stageId)">继续计时</button>
    </div>
    <component :is="comp[stageId]" @finish="finish" />
  </main>
</template>
