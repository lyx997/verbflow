<script setup lang="ts">
import { computed, ref } from 'vue'
import { useApp } from '../stores/app'
import { history } from '../engine/report'
import { activeUseSummary, categoryCounts, openErrors, recentErrors } from '../engine/weakness'
import PageHeader from '../components/PageHeader.vue'
import BarChart from '../components/BarChart.vue'

const app = useApp()
const range = ref<7 | 30 | 'all'>(7)
const days = computed(() => history(app.data, range.value, app.now))
const labels = computed(() => days.value.map((d) => d.date.slice(5).replace('-', '/')))
const sum = computed(() => {
  const d = days.value
  const withAcc = d.filter((x) => x.accuracy != null)
  return {
    minutes: d.reduce((a, x) => a + x.minutes, 0),
    studyDays: d.filter((x) => x.minutes > 0 || x.completed).length,
    completed: d.filter((x) => x.completed).length,
    words: d.reduce((a, x) => a + x.newWords, 0),
    phrases: d.reduce((a, x) => a + x.newPhrases, 0),
    exercises: d.reduce((a, x) => a + x.exercises, 0),
    accuracy: withAcc.length ? withAcc.reduce((a, x) => a + (x.accuracy as number), 0) / withAcc.length : null,
  }
})
const errorDays = computed(() => (range.value === 'all' ? 3650 : range.value))
const openList = computed(() => openErrors(app.data, app.now, errorDays.value))
const cats = computed(() => categoryCounts(openList.value))
const fixedCount = computed(() => recentErrors(app.data.errors, app.now, errorDays.value).length - openList.value.length)
const maxCat = computed(() => Math.max(1, ...cats.value.map((c) => c.count)))
const active = computed(() => activeUseSummary(app.data))
const goal = computed(() => Math.round(app.totalPlannedMs / 60000))
</script>

<template>
  <main class="page stack-lg">
    <PageHeader title="学习统计" back="/me" />
    <div class="seg">
      <button :class="{ on: range === 7 }" @click="range = 7">最近 7 天</button>
      <button :class="{ on: range === 30 }" @click="range = 30">最近 30 天</button>
      <button :class="{ on: range === 'all' }" @click="range = 'all'">累计</button>
    </div>

    <section class="card">
      <div class="row-between" style="margin-bottom: 8px">
        <div><div class="big-num">{{ sum.minutes }}</div><div class="tiny faint">分钟 · {{ sum.studyDays }} 个学习日 · 完成 {{ sum.completed }} 天</div></div>
        <div style="text-align: right"><div class="big-num">{{ sum.accuracy == null ? '—' : Math.round(sum.accuracy * 100) + '%' }}</div><div class="tiny faint">平均正确率</div></div>
      </div>
      <BarChart v-if="days.length" :labels="labels" :values="days.map((d) => d.minutes)" :line="days.map((d) => d.accuracy)" :goal="goal" />
      <div v-else class="empty">还没有数据</div>
    </section>

    <section class="grid-3">
      <div class="card tight"><div class="tiny faint">新学单词</div><div class="big-num">{{ sum.words }}</div></div>
      <div class="card tight"><div class="tiny faint">新学搭配</div><div class="big-num">{{ sum.phrases }}</div></div>
      <div class="card tight"><div class="tiny faint">练习题</div><div class="big-num">{{ sum.exercises }}</div></div>
    </section>

    <section class="card stack">
      <div class="row-between">
        <h3 style="font-size: 15px">认得 vs 会用</h3>
        <span class="tiny faint">主动输出正确才算“会用”</span>
      </div>
      <div class="bar good" style="height: 10px"><i :style="{ width: active.ratio * 100 + '%' }" /></div>
      <div class="row-between tiny muted">
        <span>会主动使用 {{ active.active }}</span>
        <span>只认得 {{ active.recognizedOnly }}</span>
        <span>已学 {{ active.learned }}</span>
      </div>
    </section>

    <section class="card stack">
      <h3 style="font-size: 15px">错误类型分布 <span class="tiny faint" style="font-weight: 400">· 待改正</span></h3>
      <div v-if="cats.length" class="stack" style="gap: 8px">
        <router-link v-for="c in cats" :key="c.category" :to="`/practice?focus=${c.category}`" class="cat-row">
          <span class="small" style="width: 74px">{{ c.label }}</span>
          <div class="bar grow" style="height: 8px"><i :style="{ width: (c.count / maxCat) * 100 + '%', background: 'var(--bad)' }" /></div>
          <span class="tiny faint tabular" style="width: 36px; text-align: right">{{ c.count }}</span>
        </router-link>
        <div class="tiny faint">点击某一类即可进入专项练习<template v-if="fixedCount"> · 已改正 {{ fixedCount }} 处，不再计入</template></div>
      </div>
      <div v-else class="empty">{{ fixedCount ? `错误都已改正（共 ${fixedCount} 处）` : '暂无错误记录' }}</div>
    </section>

    <section class="grid-2">
      <div class="card tight"><div class="tiny faint">累计已学单词</div><div class="big-num">{{ app.totals.wordsLearned }}</div><div class="tiny faint">掌握 {{ app.totals.wordsMastered }}</div></div>
      <div class="card tight"><div class="tiny faint">累计已学搭配</div><div class="big-num">{{ app.totals.phrasesLearned }}</div><div class="tiny faint">掌握 {{ app.totals.phrasesMastered }}</div></div>
    </section>

    <section v-if="range === 'all' && days.length" class="list">
      <router-link v-for="d in days.slice().reverse()" :key="d.date" :to="`/report/${d.date}`" class="list-item">
        <div class="grow"><div class="title tabular">{{ d.date }}</div><div class="sub">{{ d.minutes }} 分钟 · 新词 {{ d.newWords }} · 搭配 {{ d.newPhrases }}</div></div>
        <span v-if="d.completed" class="chip good">完成</span>
      </router-link>
    </section>
  </main>
</template>

<style scoped>
.seg { display: grid; grid-template-columns: repeat(3, 1fr); background: var(--bg-sunken); border-radius: 11px; padding: 3px; gap: 3px; }
.seg button { border: none; background: transparent; height: 34px; border-radius: 8px; font-size: 13px; font-weight: 550; color: var(--text-2); }
.seg button.on { background: var(--bg-elev); color: var(--text); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
.cat-row { display: flex; align-items: center; gap: 10px; }
</style>
