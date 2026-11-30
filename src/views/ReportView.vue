<script setup lang="ts">
// 每日学习报告：四个阶段完成后自动生成；未完成时显示当前进度
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useApp } from '../stores/app'
import { buildReport, mergedSession } from '../engine/report'
import { STAGES } from '../engine/planner'
import { itemLabel, wordMap } from '../data'
import PageHeader from '../components/PageHeader.vue'
import ProgressRing from '../components/ProgressRing.vue'
import Icon from '../components/Icon.vue'
import ExtraRoundCard from '../components/ExtraRoundCard.vue'

const route = useRoute()
const app = useApp()
const date = computed(() => (route.params.date as string) || app.today)
const session = computed(() => app.data.sessions[date.value])
const complete = computed(() => session.value?.completedStages.length === 4)
/** 当天学了几轮（含"再学一天"） */
const roundsDone = computed(() => (session.value?.rounds?.length ?? 0) + (complete.value ? 1 : 0))
const statusText = computed(() => {
  const s = session.value!
  const extra = s.rounds?.length ?? 0
  if (!extra) return complete.value ? '四个阶段全部完成' : `已完成 ${s.completedStages.length} / 4 阶段`
  return complete.value ? `今天学完了 ${roundsDone.value} 天的内容` : `已学完 ${extra} 轮 · 加学进行中 ${s.completedStages.length} / 4`
})
const report = computed(() => {
  const s = session.value
  if (!s) return null
  return s.report && complete.value ? s.report : buildReport(s, app.data, Date.now())
})
const isToday = computed(() => date.value === app.today)
/** 阶段小测验：按条目统计第一次是否答对、最终是否记住 */
const quiz = computed(() => {
  const out = { vocab: { total: 0, first: 0 }, verbs: { total: 0, first: 0 }, still: [] as string[] }
  const m = new Map<string, { stage: 'vocab' | 'verbs'; first: boolean; last: boolean }>()
  for (const r of (session.value ? mergedSession(session.value).quizResults : []) || []) {
    const ok = r.verdict !== 'wrong'
    const cur = m.get(r.itemKey)
    if (!cur) m.set(r.itemKey, { stage: r.stage!, first: ok, last: ok })
    else cur.last = ok
  }
  for (const [k, v] of m) {
    if (!v.stage) continue
    out[v.stage].total++
    if (v.first) out[v.stage].first++
    if (!v.last) out.still.push(k)
  }
  return out
})
</script>

<template>
  <main class="page stack-lg">
    <PageHeader :title="isToday ? '今日学习报告' : '学习报告'" :sub="date" back="/me">
      <router-link to="/stats" class="btn sm ghost"><Icon name="chart" :size="15" /> 统计</router-link>
    </PageHeader>

    <template v-if="session && report">
      <section class="card raised hero">
        <ProgressRing :value="report.accuracy" :size="104" :stroke="8">
          <div class="big-num">{{ Math.round(report.accuracy * 100) }}<span style="font-size: 13px">%</span></div>
          <div class="tiny faint">正确率</div>
        </ProgressRing>
        <div class="grow stack" style="gap: 4px">
          <div class="chip" :class="complete || session.rounds?.length ? 'good' : 'warn'" style="align-self: flex-start">{{ statusText }}</div>
          <div class="big-num">{{ Math.round(report.durationMs / 60000) }} <span style="font-size: 14px" class="muted">分钟</span></div>
          <div class="tiny faint">学习时长</div>
        </div>
      </section>

      <section class="grid-3">
        <div class="card tight"><div class="tiny faint">新学单词</div><div class="big-num">{{ report.newWords }}</div></div>
        <div class="card tight"><div class="tiny faint">新学搭配</div><div class="big-num">{{ report.newPhrases }}</div></div>
        <div class="card tight"><div class="tiny faint">完成句子</div><div class="big-num">{{ report.sentencesDone }}</div></div>
      </section>

      <section class="stack">
        <h3 class="section-title">学完测验 · 是否真的记住</h3>
        <div v-if="quiz.vocab.total || quiz.verbs.total" class="grid-2">
          <div class="card tight">
            <div class="tiny faint">单词测验</div>
            <div class="big-num">{{ quiz.vocab.first }}<span class="faint" style="font-size: 15px"> / {{ quiz.vocab.total }}</span></div>
            <div class="tiny faint">第一次就答对</div>
          </div>
          <div class="card tight">
            <div class="tiny faint">搭配测验</div>
            <div class="big-num">{{ quiz.verbs.first }}<span class="faint" style="font-size: 15px"> / {{ quiz.verbs.total }}</span></div>
            <div class="tiny faint">第一次就答对</div>
          </div>
        </div>
        <div v-else class="card empty">今天还没有做单词或搭配测验</div>
        <div v-if="quiz.still.length" class="stack" style="gap: 6px">
          <div class="tiny muted">测验后仍没记住（会优先安排复习）：</div>
          <div class="chips">
            <router-link v-for="k in quiz.still" :key="k" :to="itemLabel(k).route" class="chip bad en">{{ itemLabel(k).title }}</router-link>
          </div>
        </div>
      </section>

      <section class="stack">
        <h3 class="section-title">四个阶段<span v-if="session.rounds?.length" class="tiny faint" style="font-weight: 400"> · 第 {{ session.round ?? session.rounds.length + 1 }} 轮</span></h3>
        <div class="list">
          <div v-for="st in STAGES" :key="st.id" class="list-item">
            <Icon :name="session.stages[st.id].done ? 'check' : 'clock'" :size="18" :style="{ color: session.stages[st.id].done ? 'var(--good)' : 'var(--text-3)' }" />
            <span class="grow">{{ st.name }}</span>
            <span class="tiny faint tabular">{{ Math.round(session.stages[st.id].elapsedMs / 60000) }} 分钟</span>
            <router-link v-if="isToday && !session.stages[st.id].done" :to="`/study/${st.id}`" class="btn sm soft">去完成</router-link>
          </div>
        </div>
      </section>

      <section class="stack">
        <h3 class="section-title">今日掌握的新词</h3>
        <div v-if="report.masteredWordIds.length" class="chips">
          <router-link v-for="id in report.masteredWordIds" :key="id" :to="`/word/${id}`" class="chip good en">{{ wordMap.get(id)?.word }} <span style="font-weight: 400">{{ wordMap.get(id)?.meanings[0] }}</span></router-link>
        </div>
        <div v-else class="card empty">今天还没有标记为“认识”的新词</div>
      </section>

      <section class="stack">
        <h3 class="section-title">需要加强的知识点</h3>
        <div v-if="report.weakPoints.length" class="list">
          <div v-for="w in report.weakPoints" :key="w.label" class="list-item">
            <span class="grow">{{ w.label }}</span><span class="chip bad">{{ w.count }} 次</span>
          </div>
        </div>
        <div v-else class="card empty">今天没有明显的薄弱点，表现很稳。</div>
        <router-link v-if="report.weakPoints.length" to="/practice?focus=weak" class="btn soft block">针对薄弱点再练一组</router-link>
      </section>

      <section class="card row-between">
        <div>
          <div class="tiny faint">明日复习安排</div>
          <div style="font-weight: 650; font-size: 17px">{{ report.tomorrowReview }} 项内容到期</div>
          <div class="tiny faint">系统会按记忆曲线把它们安排到明天的学习中</div>
        </div>
        <Icon name="refresh" :size="26" class="faint" />
      </section>

      <ExtraRoundCard v-if="isToday && complete" />
    </template>
    <div v-else class="card empty">这一天没有学习记录。</div>
  </main>
</template>

<style scoped>
.hero { display: flex; align-items: center; gap: 18px; }
</style>
