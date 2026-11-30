<script setup lang="ts">
// 阶段小测验：介绍 → 逐题作答 → 结果（哪些记住了、哪些还没记住），可错题重测
// 题目在开始时生成并保存在当天会话里，刷新页面后进度不丢失
import { computed } from 'vue'
import type { Exercise, QuizStage } from '../types'
import { useApp } from '../stores/app'
import { itemLabel } from '../data'
import { buildPhraseQuiz, buildWordQuiz } from '../engine/quiz'
import { seeded } from '../utils/text'
import ExerciseRunner from './ExerciseRunner.vue'
import Icon from './Icon.vue'

const props = defineProps<{ stage: QuizStage; itemIds: string[] }>()
const emit = defineEmits<{ (e: 'finish'): void; (e: 'relearn'): void }>()
const app = useApp()
const s = computed(() => app.session)
const st = computed(() => s.value.stages[props.stage])
const list = computed<Exercise[]>(() => s.value.quizzes?.[props.stage] || [])
const idx = computed(() => st.value.quizIndex ?? 0)
const current = computed(() => list.value[idx.value])
const started = computed(() => list.value.length > 0)
const noun = props.stage === 'vocab' ? '单词' : '搭配'

function build(ids: string[], round: number): Exercise[] {
  const rand = seeded(`${app.today}-${props.stage}-${round}`)
  const qs = props.stage === 'vocab' ? buildWordQuiz(ids, app.data.records, rand) : buildPhraseQuiz(ids, app.data.records, rand)
  // 重测时题目 id 加轮次，避免与第一轮的结果混淆
  return round ? qs.map((q) => ({ ...q, id: `${q.id}#${round}` })) : qs
}

function start() {
  s.value.quizzes = { ...(s.value.quizzes || {}), [props.stage]: build(props.itemIds, 0) }
  st.value.quizIndex = 0
  st.value.quizDone = false
}

function next() {
  st.value.quizIndex = idx.value + 1
  if (idx.value >= list.value.length) st.value.quizDone = true
}

// ---------- 结果 ----------
const results = computed(() => (s.value.quizResults || []).filter((r) => r.stage === props.stage))
/** 每个条目：第一次作答结果 + 最近一次作答结果 */
const summary = computed(() => {
  const m = new Map<string, { key: string; first: boolean; last: boolean }>()
  for (const r of results.value) {
    const ok = r.verdict !== 'wrong'
    const cur = m.get(r.itemKey)
    if (!cur) m.set(r.itemKey, { key: r.itemKey, first: ok, last: ok })
    else cur.last = ok
  }
  return [...m.values()]
})
const firstRight = computed(() => summary.value.filter((x) => x.first).length)
const stillWrong = computed(() => summary.value.filter((x) => !x.last))
const fixed = computed(() => summary.value.filter((x) => !x.first && x.last))
const verdictTitle = computed(() => {
  const n = summary.value.length
  if (!n) return '测验完成'
  const r = firstRight.value / n
  if (r === 1) return '全部记住了'
  if (r >= 0.7) return '大部分记住了'
  if (r >= 0.4) return '记住了一部分'
  return '还需要多练几遍'
})

function retestWrong() {
  const ids = stillWrong.value.map((x) => x.key.slice(x.key.indexOf(':') + 1))
  const round = (list.value.length && Number(list.value[list.value.length - 1].id.split('#')[1] || 0)) + 1
  const more = build(ids, round)
  s.value.quizzes = { ...(s.value.quizzes || {}), [props.stage]: [...list.value, ...more] }
  st.value.quizDone = false
}
</script>

<template>
  <!-- 开始前 -->
  <div v-if="!started" class="card raised stack intro">
    <div style="font-size: 32px">📝</div>
    <h3>卡片学完了，测一测是否真的记住</h3>
    <p class="small muted">共 {{ Math.min(itemIds.length, stage === 'vocab' ? 15 : 12) }} 题，题型由你刚才的自评决定：</p>
    <ul class="small rules">
      <li><span class="chip warn">不熟 / 忘记</span> 看英文，选中文意思</li>
      <li><span class="chip active">认识</span> 看中文，选出正确的{{ stage === 'vocab' ? '单词' : '动词' }}</li>
      <li><span class="chip good">很熟</span> 看中文，自己写出英文</li>
    </ul>
    <p class="tiny faint">答错的{{ noun }}会在 10 分钟后重新复习；答对才算真正“验证通过”。</p>
    <button class="btn primary lg block" @click="start">开始测验</button>
    <button class="btn ghost sm faint" @click="emit('finish')">跳过测验，完成本阶段</button>
  </div>

  <!-- 作答中 -->
  <div v-else-if="current && !st.quizDone" class="stack">
    <div class="row-between tiny faint tabular">
      <span>测验 {{ idx + 1 }} / {{ list.length }}</span>
      <span>答对 {{ results.filter((r) => r.verdict !== 'wrong').length }} / {{ results.length }}</span>
    </div>
    <div class="bar good"><i :style="{ width: (idx / Math.max(1, list.length)) * 100 + '%' }" /></div>
    <ExerciseRunner :key="current.id" :exercise="current" :quiz="stage" @next="next" />
  </div>

  <!-- 结果 -->
  <div v-else class="stack">
    <div class="card raised stack res-head">
      <div class="res-score tabular">{{ firstRight }}<span>/{{ summary.length }}</span></div>
      <h3>{{ verdictTitle }}</h3>
      <p class="small muted">第一次就答对 {{ firstRight }} 个{{ noun }}<template v-if="fixed.length">，重测后又记住 {{ fixed.length }} 个</template>。</p>
    </div>

    <template v-if="stillWrong.length">
      <h3 class="section-title">还没记住（已安排 10 分钟后复习）</h3>
      <div class="list">
        <router-link v-for="x in stillWrong" :key="x.key" :to="itemLabel(x.key).route" class="list-item">
          <Icon name="x" :size="16" style="color: var(--bad)" />
          <div class="grow"><div class="title en">{{ itemLabel(x.key).title }}</div><div class="sub">{{ itemLabel(x.key).sub }}</div></div>
        </router-link>
      </div>
    </template>

    <h3 v-if="summary.length - stillWrong.length" class="section-title">已验证记住</h3>
    <div class="chips">
      <router-link v-for="x in summary.filter((y) => y.last)" :key="x.key" :to="itemLabel(x.key).route" class="chip good en">
        <Icon name="check" :size="13" /> {{ itemLabel(x.key).title }}
      </router-link>
    </div>

    <button v-if="stillWrong.length" class="btn soft lg block" @click="retestWrong">错题再测一次（{{ stillWrong.length }} 题）</button>
    <button v-if="stillWrong.length" class="btn block" @click="emit('relearn')">回到卡片再看一遍</button>
    <button class="btn primary lg block" @click="emit('finish')">完成本阶段</button>
  </div>
</template>

<style scoped>
.intro { text-align: center; padding: 24px 18px; align-items: center; }
.rules { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; text-align: left; align-self: stretch; }
.rules li { display: flex; align-items: center; gap: 10px; }
.rules .chip { min-width: 92px; justify-content: center; }
.res-head { text-align: center; align-items: center; padding: 22px 18px; }
.res-score { font-size: 44px; font-weight: 700; letter-spacing: -0.03em; line-height: 1; color: var(--accent-text); }
.res-score span { font-size: 22px; color: var(--text-3); }
</style>
