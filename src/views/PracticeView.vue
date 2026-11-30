<script setup lang="ts">
// 专项练习：薄弱点 / 某个动词 / 某个场景 / 某类错误（介词、拼写、词序…）
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import type { ErrorCategory, Exercise } from '../types'
import { useApp } from '../stores/app'
import { phraseMap, sceneMap, sentenceMap, sentences, verbMap } from '../data'
import { CATEGORY_LABELS } from '../engine/judge'
import { weakRecords } from '../engine/weakness'
import { isWeak, recordKey } from '../engine/srs'
import {
  completeExercise, dictationExercise, fillPrepExercise, fillVerbExercise, orderExercise, phraseTranslateExercise, recallPhraseExercise, recallWordExercise, translateExercise,
} from '../engine/exercises'
import { seeded, shuffle } from '../utils/text'
import PageHeader from '../components/PageHeader.vue'
import ExerciseRunner from '../components/ExerciseRunner.vue'

const route = useRoute()
const app = useApp()
const rand = seeded(String(Date.now()))
const verbId = route.query.verb as string | undefined
const sceneId = route.query.scene as string | undefined
const focus = (route.query.focus as string) || ''

const title = computed(() => {
  if (verbId) return `${verbId.toUpperCase()} 搭配练习`
  if (sceneId) return `${sceneMap.get(sceneId)?.name} 场景练习`
  if (focus === 'weak') return '薄弱点练习'
  if (focus === 'listening') return '听写练习'
  if (focus in CATEGORY_LABELS) return `${CATEGORY_LABELS[focus as ErrorCategory]}专项`
  return '自由练习'
})

function build(): Exercise[] {
  const out: Exercise[] = []
  const add = (e: Exercise | null) => e && !out.some((x) => x.id === e.id) && out.push(e)
  if (verbId && verbMap.has(verbId)) {
    const ps = shuffle(verbMap.get(verbId)!.phraseIds.map((id) => phraseMap.get(id)!), rand)
    ps.slice(0, 4).forEach((p) => add(fillVerbExercise(p.examples[0], p, rand, { type: 'phrase', id: p.id })))
    ps.slice(0, 4).forEach((p) => add(recallPhraseExercise(p)))
    ps.slice(4, 7).forEach((p) => add(phraseTranslateExercise(p)))
    shuffle(sentences.filter((s) => s.phraseIds.some((pid) => phraseMap.get(pid)?.verbId === verbId)), rand).slice(0, 3).forEach((s) => add(translateExercise(s)))
  } else if (sceneId && sceneMap.has(sceneId)) {
    const ss = shuffle(sceneMap.get(sceneId)!.sentenceIds.map((id) => sentenceMap.get(id)!), rand)
    ss.slice(0, 4).forEach((s) => add(translateExercise(s)))
    ss.slice(4, 6).forEach((s) => add(orderExercise(s, rand)))
    ss.slice(6, 9).forEach((s) => add(completeExercise(s, rand)))
    ss.slice(9, 11).forEach((s) => add(dictationExercise({ en: s.english, zh: s.chinese }, { type: 'sentence', id: s.id })))
  } else if (focus === 'listening') {
    // 听写：优先已学过的场景句和搭配例句，不够再用其他场景句
    const learnedS = Object.values(app.data.records).filter((r) => r.itemType === 'sentence').map((r) => sentenceMap.get(r.itemId)!).filter(Boolean)
    const learnedP = Object.values(app.data.records).filter((r) => r.itemType === 'phrase').map((r) => phraseMap.get(r.itemId)!).filter((p) => p?.examples[0])
    shuffle(learnedS, rand).slice(0, 5).forEach((s) => add(dictationExercise({ en: s.english, zh: s.chinese }, { type: 'sentence', id: s.id })))
    shuffle(learnedP, rand).slice(0, 3).forEach((p) => add(dictationExercise(p.examples[0], { type: 'phrase', id: p.id })))
    for (const s of shuffle(sentences.filter((x) => x.difficulty <= 2), rand)) {
      if (out.length >= 8) break
      add(dictationExercise({ en: s.english, zh: s.chinese }, { type: 'sentence', id: s.id }))
    }
    return out.slice(0, 10)
  } else if (focus === 'preposition') {
    for (const s of shuffle(sentences.filter((x) => /\b(in|on|at|to|for|with|by)\b/i.test(x.english)), rand)) {
      if (out.length >= 10) break
      add(fillPrepExercise({ en: s.english, zh: s.chinese }, rand, { type: 'sentence', id: s.id }))
    }
  } else if (focus === 'order') {
    shuffle(sentences, rand).slice(0, 8).forEach((s) => add(orderExercise(s, rand)))
  } else if (focus === 'spelling' || focus === 'noun') {
    const weak = weakRecords(app.data, 'word', 10).map((r) => r.itemId)
    const learned = Object.values(app.data.records).filter((r) => r.itemType === 'word').map((r) => r.itemId)
    shuffle([...new Set([...weak, ...shuffle(learned, rand)])], rand).slice(0, 10).forEach((id) => add(recallWordExercise(id)))
  } else if (focus === 'collocation' || focus === 'verb') {
    const weak = weakRecords(app.data, 'phrase', 10).map((r) => phraseMap.get(r.itemId)!).filter(Boolean)
    const pool = weak.length >= 4 ? weak : shuffle([...weak, ...Object.values(app.data.records).filter((r) => r.itemType === 'phrase').map((r) => phraseMap.get(r.itemId)!)], rand)
    pool.slice(0, 5).forEach((p) => add(fillVerbExercise(p.examples[0], p, rand, { type: 'phrase', id: p.id })))
    pool.slice(0, 5).forEach((p) => add(recallPhraseExercise(p)))
  } else {
    // 薄弱点综合：答错过的句子、搭配、单词。
    // 每个薄弱点出两种题型（先一轮、后一轮），连续答对 2 次即可在本组内改正
    const first: (Exercise | null)[] = []
    const second: (Exercise | null)[] = []
    weakRecords(app.data, 'sentence', 3).forEach((r) => {
      const s = sentenceMap.get(r.itemId)
      if (s) {
        first.push(translateExercise(s))
        second.push(orderExercise(s, rand))
      }
    })
    weakRecords(app.data, 'phrase', 4).forEach((r) => {
      const p = phraseMap.get(r.itemId)
      if (p) {
        first.push(recallPhraseExercise(p))
        second.push(fillVerbExercise(p.examples[0], p, rand, { type: 'phrase', id: p.id }))
      }
    })
    weakRecords(app.data, 'word', 3).forEach((r) => {
      const e = recallWordExercise(r.itemId)
      first.push(e)
      second.push(e && { ...e, id: e.id + ':2' })
    })
    if (first.length) {
      ;[...shuffle(first, rand), ...shuffle(second, rand)].forEach(add)
      return out.slice(0, 20)
    }
  }
  // 没有足够数据时，用已学内容或场景句补足
  if (out.length < 5) {
    const learnedPhrases = Object.values(app.data.records).filter((r) => r.itemType === 'phrase').map((r) => phraseMap.get(r.itemId)!).filter(Boolean)
    shuffle(learnedPhrases, rand).slice(0, 3).forEach((p) => add(recallPhraseExercise(p)))
    shuffle(sentences, rand).slice(0, 6 - Math.min(out.length, 5)).forEach((s) => add(translateExercise(s)))
  }
  return shuffle(out, rand).slice(0, 12)
}

const list = ref(build())
/** 本组开始时仍是薄弱点的条目，练完后统计改正了几个 */
const weakAtStart = ref<string[]>([])
function snapshotWeak() {
  weakAtStart.value = [...new Set(list.value.map((e) => recordKey(e.itemType, e.itemId)))].filter((k) => {
    const r = app.data.records[k]
    return r && isWeak(r)
  })
}
snapshotWeak()
const fixedNow = computed(() => weakAtStart.value.filter((k) => !isWeak(app.data.records[k])).length)
const idx = ref(0)
const correct = ref(0)
const current = computed(() => list.value[idx.value])
function next(v: string) {
  if (v !== 'wrong') correct.value++
  idx.value++
}
function again() {
  list.value = build()
  snapshotWeak()
  idx.value = 0
  correct.value = 0
}
</script>

<template>
  <main class="page no-nav stack">
    <PageHeader :title="title" :sub="`${Math.min(idx + 1, list.length)} / ${list.length}`" />
    <div class="bar"><i :style="{ width: (idx / Math.max(1, list.length)) * 100 + '%' }" /></div>
    <ExerciseRunner v-if="current" :key="current.id + idx" :exercise="current" practice @next="next" />
    <div v-else class="card raised stack" style="text-align: center; padding: 30px 18px">
      <div style="font-size: 34px">💪</div>
      <h3>练习完成</h3>
      <p class="small muted">答对 {{ correct }} / {{ list.length }}。答题结果已计入记忆曲线和薄弱点分析。</p>
      <p v-if="weakAtStart.length" class="small">
        本组 {{ weakAtStart.length }} 个薄弱点，<b style="color: var(--good)">已改正 {{ fixedNow }} 个</b><template v-if="weakAtStart.length - fixedNow">，还剩 {{ weakAtStart.length - fixedNow }} 个</template>
      </p>
      <p class="tiny faint">一个薄弱点连续答对 2 次就算改正；再答错会重新加入。</p>
      <button class="btn primary lg block" @click="again">再来一组</button>
      <router-link to="/me" class="btn ghost">返回</router-link>
    </div>
  </main>
</template>
