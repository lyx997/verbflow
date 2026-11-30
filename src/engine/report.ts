// 学习报告与统计
import type { DailyReport, DailyRound, DailySession, StageId, UserData } from '../types'
import { CATEGORY_LABELS } from './judge'
import { DAY, isMastered, recordKey } from './srs'
import { todayStr } from './planner'

/** 把当天所有轮次（含"再学一天"归档的轮次）合并成一个会话，用于统计和报告 */
export function mergedSession(s: DailySession): DailySession {
  const rounds = s.rounds || []
  if (!rounds.length) return s
  const all = [...rounds, s]
  const stages = { ...s.stages }
  for (const k of Object.keys(stages) as StageId[]) {
    stages[k] = { ...stages[k], elapsedMs: all.reduce((a, r) => a + r.stages[k].elapsedMs, 0) }
  }
  const cat = <T,>(f: (r: DailyRound) => T[] | undefined) => all.flatMap((r) => f(r) || [])
  return {
    ...s,
    rounds: undefined, // 已合并，避免重复计算时长
    stages,
    learnedWords: [...new Set(cat((r) => r.learnedWords))],
    learnedPhrases: [...new Set(cat((r) => r.learnedPhrases))],
    reviewedItems: [...new Set(cat((r) => r.reviewedItems))],
    exerciseResults: cat((r) => r.exerciseResults),
    quizResults: cat((r) => r.quizResults),
  }
}

/** 当天是否完成过完整的一轮（四个阶段） */
export function dayCompleted(s: DailySession) {
  return s.completedStages.length === 4 || !!s.rounds?.length
}

export function sessionDuration(s: DailySession) {
  return [...(s.rounds || []), s].reduce((sum, r) => sum + Object.values(r.stages).reduce((a, st) => a + st.elapsedMs, 0), 0)
}

export function sessionAccuracy(s: DailySession) {
  const r = mergedSession(s).exerciseResults
  if (!r.length) return 0
  return r.filter((x) => x.verdict !== 'wrong').length / r.length
}

export function buildReport(day: DailySession, data: UserData, now: number): DailyReport {
  const s = mergedSession(day)
  const weak = new Map<string, number>()
  for (const r of s.exerciseResults) for (const c of r.categories) weak.set(CATEGORY_LABELS[c], (weak.get(CATEGORY_LABELS[c]) || 0) + 1)
  // 今日答“不熟/忘记”的单词和搭配也算薄弱点
  const wrongItems = s.reviewedItems.filter((k) => {
    const rec = data.records[k]
    return rec && rec.masteryLevel <= 1 && rec.lastReviewedAt >= now - DAY
  }).length
  if (wrongItems) weak.set('需要再巩固的单词/搭配', wrongItems)

  // 明日复习：明天结束前到期的条目
  const tomorrowEnd = new Date(s.date + 'T00:00:00').getTime() + 2 * DAY
  const tomorrowReview = Object.values(data.records).filter((r) => r.nextReviewAt < tomorrowEnd).length

  const masteredWordIds = s.learnedWords.filter((id) => (data.records[recordKey('word', id)]?.masteryLevel ?? 0) >= 2)

  return {
    date: s.date,
    durationMs: sessionDuration(s),
    newWords: s.learnedWords.length,
    newPhrases: s.learnedPhrases.length,
    sentencesDone: s.exerciseResults.length,
    accuracy: sessionAccuracy(s),
    masteredWordIds,
    weakPoints: [...weak.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    tomorrowReview,
    generatedAt: now,
  }
}

export interface DayStat {
  date: string
  minutes: number
  accuracy: number | null
  newWords: number
  newPhrases: number
  exercises: number
  completed: boolean
}

export function history(data: UserData, days: number | 'all', now = Date.now()): DayStat[] {
  const sessions = Object.values(data.sessions).sort((a, b) => a.date.localeCompare(b.date))
  if (days === 'all') {
    return sessions.map(toStat)
  }
  const out: DayStat[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = todayStr(now - i * DAY)
    const s = data.sessions[d]
    out.push(s ? toStat(s) : { date: d, minutes: 0, accuracy: null, newWords: 0, newPhrases: 0, exercises: 0, completed: false })
  }
  return out
}

function toStat(day: DailySession): DayStat {
  const s = mergedSession(day)
  return {
    date: s.date,
    minutes: Math.round(sessionDuration(s) / 60000),
    accuracy: s.exerciseResults.length ? sessionAccuracy(s) : null,
    newWords: s.learnedWords.length,
    newPhrases: s.learnedPhrases.length,
    exercises: s.exerciseResults.length,
    completed: dayCompleted(day),
  }
}

/** 连续学习天数：当天完成至少一个阶段即计为学习日；今天尚未学习不打断连续 */
export function streak(data: UserData, now = Date.now()): number {
  const studied = (d: string) => {
    const s = data.sessions[d]
    return !!s && (s.completedStages.length > 0 || !!s.rounds?.length || sessionDuration(s) >= 5 * 60000)
  }
  let n = 0
  let i = studied(todayStr(now)) ? 0 : 1
  for (; ; i++) {
    if (studied(todayStr(now - i * DAY))) n++
    else break
  }
  return n
}

export function totals(data: UserData) {
  const recs = Object.values(data.records)
  const words = recs.filter((r) => r.itemType === 'word')
  const phrases = recs.filter((r) => r.itemType === 'phrase')
  const sessions = Object.values(data.sessions)
  return {
    wordsLearned: words.length,
    wordsMastered: words.filter((r) => isMastered(r)).length,
    phrasesLearned: phrases.length,
    phrasesMastered: phrases.filter((r) => isMastered(r)).length,
    sentencesPracticed: recs.filter((r) => r.itemType === 'sentence').length,
    totalMinutes: Math.round(sessions.reduce((a, s) => a + sessionDuration(s), 0) / 60000),
    days: sessions.filter((s) => s.completedStages.length > 0 || !!s.rounds?.length).length,
    completedDays: sessions.filter(dayCompleted).length,
  }
}
