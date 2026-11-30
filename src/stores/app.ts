import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { DailySession, ErrorLog, Exercise, ExerciseResult, Grade, ItemType, LearningRecord, QuizStage, Settings, StageId, UserData } from '../types'
import { emptyUserData, exportBackup, loadUserData, migrate, parseBackup, saveUserData } from '../engine/storage'
import { isMastered, isWeak, newRecord, pushResult, recordKey, review, weakness } from '../engine/srs'
import { newSession, STAGES, todayStr } from '../engine/planner'
import { judge, judgeChoice, judgeDictation, type JudgeResult } from '../engine/judge'
import { buildReport, streak as calcStreak, totals as calcTotals } from '../engine/report'
import { getAIProvider, httpAIProvider, setAIProvider } from '../engine/ai'
import { tts } from '../engine/tts'
import { phraseMap, sentenceMap, verbMap } from '../data'

/** 超过该时长没有心跳（页面后台/关闭/休眠），视为离开，不计入学习时长 */
const AWAY_MS = 90_000
const MAX_ERRORS = 3000

export const useApp = defineStore('app', () => {
  const data = ref<UserData>(emptyUserData())
  const ready = ref(false)
  const now = ref(Date.now())
  const today = ref(todayStr())
  const autoPausedStage = ref<StageId | null>(null)
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  let tickTimer: ReturnType<typeof setInterval> | undefined

  // ---------- 初始化与持久化 ----------
  async function init() {
    data.value = await loadUserData()
    applyTheme()
    configureAI()
    ensureSession()
    restoreTimers()
    ready.value = true
    watch(data, scheduleSave, { deep: true })
    tickTimer = setInterval(tick, 1000)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush()
      else tick()
    })
    window.addEventListener('pagehide', flush)
    window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme)
  }

  function scheduleSave() {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => saveUserData(data.value), 400)
  }
  function flush() {
    clearTimeout(saveTimer)
    saveUserData(data.value)
  }

  // ---------- 今日会话 ----------
  const session = computed<DailySession>(() => data.value.sessions[today.value])

  function ensureSession() {
    const d = todayStr()
    if (d !== today.value) today.value = d
    if (!data.value.sessions[d]) {
      data.value.sessions[d] = newSession(data.value, d, Date.now())
    }
  }

  /** 当天第几轮 */
  const round = computed(() => session.value.round ?? 1)

  /**
   * 再学一天：今天四个阶段都完成后，提前学习下一天的内容。
   * 当前这一轮归档到 rounds，生成新的计划（新词、新动词、新场景），统计和报告按天合并。
   */
  function startExtraRound() {
    const s = session.value
    if (s.completedStages.length < 4) return false
    for (const id of Object.keys(s.stages) as StageId[]) pauseStage(id)
    const { date: _d, startedAt, rounds = [], ...current } = JSON.parse(JSON.stringify(s)) as DailySession
    void _d
    const archived = [...rounds, current]
    const next = newSession(data.value, today.value, Date.now(), {
      round: archived.length + 1,
      avoidScenes: archived.map((r) => r.plan.sceneId),
    })
    data.value.sessions[today.value] = { ...next, startedAt, round: archived.length + 1, rounds: archived }
    autoPausedStage.value = null
    flush()
    return true
  }

  /** 重新生成今日计划（仅在尚未开始时使用，例如修改了每日新词数量） */
  function regeneratePlan() {
    const s = session.value
    const fresh = newSession(data.value, today.value, Date.now(), { round: s.round ?? 1, avoidScenes: (s.rounds || []).map((r) => r.plan.sceneId) })
    s.plan = fresh.plan
    for (const st of Object.values(s.stages)) st.index = 0
  }

  // ---------- 计时器 ----------
  function restoreTimers() {
    const s = session.value
    const t = Date.now()
    for (const id of Object.keys(s.stages) as StageId[]) {
      const st = s.stages[id]
      if (st.running && t - st.lastTick > AWAY_MS) {
        st.running = false
        autoPausedStage.value = id
      } else if (st.running) {
        st.elapsedMs += Math.max(0, t - st.lastTick)
        st.lastTick = t
      }
    }
  }

  function tick() {
    const t = Date.now()
    now.value = t
    if (todayStr(t) !== today.value) {
      // 跨过零点：停止昨天的计时并创建新的一天
      const old = session.value
      for (const st of Object.values(old.stages)) st.running = false
      ensureSession()
      return
    }
    const s = session.value
    for (const id of Object.keys(s.stages) as StageId[]) {
      const st = s.stages[id]
      if (!st.running) continue
      const delta = t - st.lastTick
      if (delta > AWAY_MS) {
        st.running = false
        autoPausedStage.value = id
      } else {
        st.elapsedMs += delta
      }
      st.lastTick = t
    }
  }

  function startStage(id: StageId) {
    const s = session.value
    const t = Date.now()
    for (const k of Object.keys(s.stages) as StageId[]) {
      const st = s.stages[k]
      if (k !== id && st.running) {
        st.elapsedMs += t - st.lastTick
        st.running = false
      }
    }
    const st = s.stages[id]
    if (!st.running) {
      st.running = true
      st.lastTick = t
    }
    if (autoPausedStage.value === id) autoPausedStage.value = null
  }

  function pauseStage(id: StageId) {
    const st = session.value.stages[id]
    if (!st.running) return
    st.elapsedMs += Date.now() - st.lastTick
    st.running = false
  }

  function stageMs(id: StageId) {
    return data.value.settings.stageMinutes[id] * 60_000
  }
  function stageRemaining(id: StageId) {
    void now.value
    const st = session.value.stages[id]
    return stageMs(id) - st.elapsedMs
  }

  const totalPlannedMs = computed(() => STAGES.reduce((a, s) => a + stageMs(s.id), 0))
  const totalElapsedMs = computed(() => {
    void now.value
    return STAGES.reduce((a, s) => a + Math.min(session.value.stages[s.id].elapsedMs, stageMs(s.id) * 3), 0)
  })
  /** 首页进度：已完成阶段计满，未完成阶段按时间比例 */
  const dayProgress = computed(() => {
    void now.value
    let done = 0
    for (const s of STAGES) {
      const st = session.value.stages[s.id]
      done += st.done ? stageMs(s.id) : Math.min(st.elapsedMs, stageMs(s.id) * 0.95)
    }
    return Math.min(1, done / totalPlannedMs.value)
  })
  const remainingMs = computed(() => {
    void now.value
    return STAGES.reduce((a, s) => {
      const st = session.value.stages[s.id]
      return a + (st.done ? 0 : Math.max(0, stageMs(s.id) - st.elapsedMs))
    }, 0)
  })

  function completeStage(id: StageId) {
    const s = session.value
    pauseStage(id)
    s.stages[id].done = true
    if (!s.completedStages.includes(id)) s.completedStages.push(id)
    if (s.completedStages.length === 4) {
      s.report = buildReport(s, data.value, Date.now())
    }
  }

  function refreshReport() {
    const s = session.value
    if (s.completedStages.length === 4) s.report = buildReport(s, data.value, Date.now())
  }

  // ---------- 学习记录 ----------
  function getRecord(type: ItemType, id: string): LearningRecord | undefined {
    return data.value.records[recordKey(type, id)]
  }

  /** 卡片评分：认识/不熟/忘记 */
  function rate(type: ItemType, id: string, grade: Grade, active = false) {
    const key = recordKey(type, id)
    const t = Date.now()
    const existing = data.value.records[key]
    const isNew = !existing
    const rec = review(existing || newRecord(type, id, t), grade, t, active)
    data.value.records[key] = rec
    const s = session.value
    if (isNew) {
      if (type === 'word' && !s.learnedWords.includes(id)) s.learnedWords.push(id)
      if (type === 'phrase' && !s.learnedPhrases.includes(id)) s.learnedPhrases.push(id)
    }
    if (!s.reviewedItems.includes(key)) s.reviewedItems.push(key)
    if (grade === 'again' && type === 'phrase') {
      logError({ at: t, category: 'collocation', itemKey: key, verbId: phraseMap.get(id)?.verbId, detail: '搭配卡片：忘记' })
    }
    return rec
  }

  function logError(e: ErrorLog) {
    data.value.errors.push(e)
    if (data.value.errors.length > MAX_ERRORS) data.value.errors.splice(0, data.value.errors.length - MAX_ERRORS)
  }

  /** 提交练习答案：判题 → 更新记忆曲线 → 记录薄弱点 */
  async function submitAnswer(ex: Exercise, input: string, opts: { practice?: boolean; quiz?: QuizStage } = {}): Promise<JudgeResult> {
    let res: JudgeResult
    if (ex.kind === 'fill') res = judgeChoice(input, ex.answers[0], ex.focus || 'verb')
    else if (ex.kind === 'dictation') res = judgeDictation(input, ex.answers[0])
    else {
      const phraseText = ex.itemType === 'phrase' ? phraseMap.get(ex.itemId)?.phrase : undefined
      res = judge(input, ex.answers, { phraseText })
      if (ex.kind === 'recall' && ex.itemType === 'word' && res.verdict === 'acceptable') {
        // 单词拼写题：拼写错误不算通过
        res = { ...res, verdict: 'wrong' }
      }
    }
    // 预留：规则判错时请 AI 进行语义判断（未配置则跳过，离线不受影响）
    const ai = getAIProvider()
    if (ai && res.verdict === 'wrong' && ex.kind === 'translate' && navigator.onLine) {
      try {
        const ev = await ai.evaluate(input, ex)
        if (ev.equivalent) {
          res = { ...res, verdict: 'acceptable', notes: ['AI 判定：语义正确。', ...(ev.suggestion ? [`更自然的说法：${ev.suggestion}`] : []), ...(ev.explanation ? [ev.explanation] : [])] }
        }
      } catch {
        /* 回退到规则判题 */
      }
    }
    const t = Date.now()
    // 听写是听力练习，不算“主动用出来”
    const active = ex.kind !== 'fill' && ex.kind !== 'dictation' && res.verdict !== 'wrong'
    const key = recordKey(ex.itemType, ex.itemId)
    if (opts.quiz) {
      // 阶段小测验：卡片评分已经安排过复习间隔。答对只记录“验证通过/会用”，不再重复升级；
      // 答错说明并没有真正记住，覆盖为 10 分钟后重新复习
      const rec = data.value.records[key]
      if (res.verdict === 'wrong' || !rec) rate(ex.itemType, ex.itemId, res.verdict === 'wrong' ? 'again' : 'good', active)
      else {
        // 测验答对也算一次“答对”，用于判断薄弱点是否已改正
        rec.recent = pushResult(rec.recent, Date.now(), res.verdict === 'correct')
        if (active) rec.activeCorrect++
      }
      const s = session.value
      const r: ExerciseResult = { exerciseId: ex.id, kind: ex.kind, itemKey: key, input, verdict: res.verdict, categories: res.categories, at: t, stage: opts.quiz }
      s.quizResults = [...(s.quizResults || []), r]
      for (const c of res.categories) logError({ at: t, category: c, itemKey: key, verbId: ex.verbId, detail: res.notes.find((n) => n.includes('→')) || '' })
      // 搭配答错时 rate('again') 已记录过“固定搭配”错误，这里不重复记录
      if (res.verdict === 'wrong' && !res.categories.length && ex.itemType !== 'phrase') logError({ at: t, category: ex.focus || 'missing', itemKey: key, verbId: ex.verbId, detail: '' })
      return res
    }
    const grade: Grade = res.verdict === 'correct' ? 'good' : res.verdict === 'acceptable' ? 'hard' : 'again'
    rate(ex.itemType, ex.itemId, grade, active)
    // 句子中用到的、已学过的搭配和单词：标记为“主动用出来了”（不改变复习间隔）
    if (ex.itemType === 'sentence' && res.verdict !== 'wrong' && ex.kind !== 'fill' && ex.kind !== 'dictation') {
      const sen = sentenceMap.get(ex.itemId)
      for (const pid of sen?.phraseIds || []) {
        const r = getRecord('phrase', pid)
        if (r) r.activeCorrect++
      }
      for (const wid of sen?.wordIds || []) {
        const r = getRecord('word', wid)
        if (r) r.activeCorrect++
      }
    }
    for (const c of res.categories) {
      logError({ at: t, category: c, itemKey: key, verbId: ex.verbId, detail: res.notes.find((n) => n.includes('→')) || '' })
    }
    if (res.verdict === 'wrong' && !res.categories.length) {
      logError({ at: t, category: ex.focus || 'missing', itemKey: key, verbId: ex.verbId, detail: '' })
    }
    if (!opts.practice) {
      const result: ExerciseResult = { exerciseId: ex.id, kind: ex.kind, itemKey: key, input, verdict: res.verdict, categories: res.categories, at: t }
      const s = session.value
      s.exerciseResults = s.exerciseResults.filter((r) => r.exerciseId !== ex.id)
      s.exerciseResults.push(result)
    }
    return res
  }

  // ---------- 收藏 ----------
  function isFav(type: ItemType, id: string) {
    return data.value.favorites.includes(recordKey(type, id))
  }
  function toggleFav(type: ItemType, id: string) {
    const k = recordKey(type, id)
    const i = data.value.favorites.indexOf(k)
    if (i >= 0) data.value.favorites.splice(i, 1)
    else data.value.favorites.push(k)
  }
  /** 标记为已掌握（跳过学习） */
  function markMastered(type: ItemType, id: string) {
    rate(type, id, 'easy')
    const r = getRecord(type, id)!
    if (r.masteryLevel < 4) {
      r.masteryLevel = 4
      r.nextReviewAt = Date.now() + 15 * 86_400_000
    }
  }

  // ---------- 统计 ----------
  const dueRecords = computed(() => {
    void now.value
    const t = now.value
    return Object.values(data.value.records).filter((r) => r.nextReviewAt <= t)
  })
  const dueCount = computed(() => dueRecords.value.length)
  const masteredWords = computed(() => Object.values(data.value.records).filter((r) => r.itemType === 'word' && isMastered(r)).length)
  const weakPhrases = computed(() =>
    Object.values(data.value.records)
      .filter((r) => r.itemType === 'phrase' && isWeak(r))
      .sort((a, b) => weakness(b) - weakness(a))
      .slice(0, 6),
  )
  const reviewCompletion = computed(() => {
    const s = session.value
    const planned = s.plan.reviewWordIds.length + s.plan.reviewPhraseIds.length
    if (!planned) return 1
    const done = [...s.plan.reviewWordIds.map((id) => recordKey('word', id)), ...s.plan.reviewPhraseIds.map((id) => recordKey('phrase', id))].filter((k) => s.reviewedItems.includes(k)).length
    return done / planned
  })
  const recentVerbs = computed(() => {
    const seen: string[] = []
    const sessions = Object.values(data.value.sessions).sort((a, b) => b.date.localeCompare(a.date))
    for (const day of sessions) {
      for (const s of [day, ...(day.rounds || []).slice().reverse()]) {
        if (!s.stages.verbs.done && s.stages.verbs.index === 0) continue
        for (const v of s.plan.verbIds) if (!seen.includes(v) && verbMap.has(v)) seen.push(v)
      }
    }
    return seen.slice(0, 6)
  })
  const streak = computed(() => {
    void now.value
    return calcStreak(data.value, now.value)
  })
  const totals = computed(() => calcTotals(data.value))

  // ---------- 设置 ----------
  function updateSettings(patch: Partial<Settings>) {
    data.value.settings = { ...data.value.settings, ...patch }
    applyTheme()
    configureAI()
  }
  function applyTheme() {
    const t = data.value.settings.theme
    const dark = t === 'dark' || (t === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches)
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111214' : '#f7f7f5')
  }
  function configureAI() {
    const ep = data.value.settings.aiEndpoint.trim()
    setAIProvider(/^https?:\/\//.test(ep) ? httpAIProvider(ep) : null)
  }

  // ---------- 发音 ----------
  function speak(text: string, slow = false) {
    const s = data.value.settings
    return tts.speak(text, { rate: slow ? s.slowRate : 0.95, voiceURI: s.voiceURI || undefined })
  }

  // ---------- 备份 ----------
  function exportJSON() {
    flush()
    return exportBackup(data.value)
  }
  function importJSON(text: string) {
    const d = parseBackup(text)
    data.value = d
    ensureSession()
    applyTheme()
    flush()
  }
  function resetAll() {
    data.value = migrate(null)
    ensureSession()
    applyTheme()
    flush()
  }

  return {
    data, ready, now, today, session, autoPausedStage,
    init, flush, ensureSession, regeneratePlan, round, startExtraRound,
    startStage, pauseStage, completeStage, stageMs, stageRemaining, totalPlannedMs, totalElapsedMs, dayProgress, remainingMs, refreshReport,
    getRecord, rate, submitAnswer, logError,
    isFav, toggleFav, markMastered,
    dueRecords, dueCount, masteredWords, weakPhrases, reviewCompletion, recentVerbs, streak, totals,
    updateSettings, applyTheme, speak,
    exportJSON, importJSON, resetAll,
    _stop: () => clearInterval(tickTimer),
  }
})
