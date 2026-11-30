<script setup lang="ts">
import { computed } from 'vue'
import { useApp } from '../stores/app'
import { STAGES } from '../engine/planner'
import { CATEGORY_LABELS } from '../engine/judge'
import { sceneMap } from '../data'
import PageHeader from '../components/PageHeader.vue'
import Icon from '../components/Icon.vue'
import ExtraRoundCard from '../components/ExtraRoundCard.vue'

const app = useApp()
const s = computed(() => app.session)
const allDone = computed(() => s.value.completedStages.length === 4)
function info(id: string) {
  const p = s.value.plan
  if (id === 'vocab') return `${p.newWordIds.length} 个新词 · ${p.reviewWordIds.length} 个复习`
  if (id === 'verbs') return `${p.verbIds.map((v) => v.toUpperCase()).join(' / ')} · ${p.phraseIds.length + p.reviewPhraseIds.length} 个搭配`
  if (id === 'scene') return `${sceneMap.get(p.sceneId)?.icon} ${sceneMap.get(p.sceneId)?.name}`
  return `${p.exercises.length} 道主动表达练习`
}
function mins(ms: number) {
  return Math.round(ms / 60000)
}
</script>

<template>
  <main class="page stack-lg">
    <PageHeader title="今日学习" back="/" :sub="app.round > 1 ? `${app.today} · 加学第 ${app.round} 轮` : app.today" />
    <div v-if="s.plan.focus.length" class="card tight row" style="gap: 10px; background: var(--warn-soft); border-color: transparent">
      <Icon name="target" :size="18" style="color: var(--warn)" />
      <div class="small">根据你最近的错误，今天加强：<b>{{ s.plan.focus.map((f) => CATEGORY_LABELS[f]).join('、') }}</b></div>
    </div>
    <div class="list">
      <router-link v-for="(st, i) in STAGES" :key="st.id" :to="`/study/${st.id}`" class="list-item stage">
        <div class="num" :class="{ done: s.stages[st.id].done }">
          <Icon v-if="s.stages[st.id].done" name="check" :size="16" />
          <span v-else>{{ i + 1 }}</span>
        </div>
        <div class="grow">
          <div class="row-between"><span class="title">{{ st.name }}</span><span class="tiny faint tabular">{{ mins(s.stages[st.id].elapsedMs) }} / {{ app.data.settings.stageMinutes[st.id] }} 分钟</span></div>
          <div class="sub">{{ info(st.id) }}</div>
          <div class="bar" style="height: 4px; margin-top: 6px" :class="{ good: s.stages[st.id].done }"><i :style="{ width: (s.stages[st.id].done ? 100 : Math.min(100, (s.stages[st.id].elapsedMs / app.stageMs(st.id)) * 100)) + '%' }" /></div>
        </div>
        <span v-if="s.stages[st.id].running" class="chip active">计时中</span>
        <Icon name="right" :size="16" class="faint" />
      </router-link>
    </div>
    <p class="tiny faint" style="text-align: center">每个阶段可以单独进入，计时只作参考：提前完成可直接进入下一阶段，超时也可以继续学习。</p>
    <router-link v-if="allDone" :to="`/report/${app.today}`" class="btn primary lg block"><Icon name="chart" :size="18" /> 查看今日学习报告</router-link>
    <ExtraRoundCard v-if="allDone" />
  </main>
</template>

<style scoped>
.stage { align-items: flex-start; padding: 14px; }
.num { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; background: var(--bg-sunken); font-weight: 650; font-size: 13px; flex-shrink: 0; margin-top: 2px; }
.num.done { background: var(--good-soft); color: var(--good); }
</style>
