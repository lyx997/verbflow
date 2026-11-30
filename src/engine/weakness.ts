// 薄弱点追踪：统计错误类型、薄弱动词、薄弱搭配，并判断“会认”与“会用”
import type { ErrorCategory, ErrorLog, LearningRecord, UserData } from '../types'
import { DAY, isWeak, RECOVER_STREAK, weakness } from './srs'
import { CATEGORY_LABELS } from './judge'
import { phraseMap, verbMap } from '../data'

export function recentErrors(errors: ErrorLog[], now: number, days = 14) {
  return errors.filter((e) => e.at >= now - days * DAY)
}

/**
 * 这次错误之后，该条目是否已经连续答对 2 次（即已改正）。
 * 同一次作答里先记成绩再记错误，所以只看错误之后 1 秒以上的作答。
 */
export function isResolved(e: ErrorLog, data: UserData): boolean {
  const rec = e.itemKey ? data.records[e.itemKey] : undefined
  if (!rec || isWeak(rec)) return false
  const after = (rec.recent || []).filter((x) => x.at > e.at + 1000)
  if (after.length < RECOVER_STREAK) return false
  return after.slice(-RECOVER_STREAK).every((x) => x.ok)
}

/** 最近仍未改正的错误：用于薄弱类型统计、每日专项 */
export function openErrors(data: UserData, now: number, days = 14) {
  return recentErrors(data.errors, now, days).filter((e) => !isResolved(e, data))
}

export function categoryCounts(errors: ErrorLog[]): { category: ErrorCategory; label: string; count: number }[] {
  const m = new Map<ErrorCategory, number>()
  for (const e of errors) m.set(e.category, (m.get(e.category) || 0) + 1)
  return [...m.entries()].map(([category, count]) => ({ category, label: CATEGORY_LABELS[category], count })).sort((a, b) => b.count - a.count)
}

/** 动词薄弱度：错误日志 + 该动词搭配的记录表现 */
export function verbWeakness(data: UserData, now: number): { verbId: string; score: number; errors: number }[] {
  const scores = new Map<string, { score: number; errors: number }>()
  const bump = (v: string, s: number, e = 0) => {
    const cur = scores.get(v) || { score: 0, errors: 0 }
    cur.score += s
    cur.errors += e
    scores.set(v, cur)
  }
  for (const e of openErrors(data, now, 21)) if (e.verbId && verbMap.has(e.verbId)) bump(e.verbId, 1, 1)
  for (const r of Object.values(data.records)) {
    if (r.itemType !== 'phrase') continue
    const p = phraseMap.get(r.itemId)
    if (p) bump(p.verbId, weakness(r))
  }
  return [...scores.entries()].map(([verbId, v]) => ({ verbId, ...v })).filter((v) => v.score > 0.3).sort((a, b) => b.score - a.score)
}

export function weakRecords(data: UserData, type: LearningRecord['itemType'], limit = 10): LearningRecord[] {
  return Object.values(data.records)
    .filter((r) => r.itemType === type && isWeak(r))
    .map((r) => [r, weakness(r)] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([r]) => r)
}

/**
 * 今日应加强的方向：最近 14 天出现 ≥3 次、或占比 ≥25% 的错误类型
 */
export function focusCategories(data: UserData, now: number): ErrorCategory[] {
  const recent = openErrors(data, now)
  const counts = categoryCounts(recent)
  const total = recent.length
  return counts.filter((c) => c.count >= 3 || (total >= 4 && c.count / total >= 0.25)).slice(0, 3).map((c) => c.category)
}

/** “认得”与“会用”的区分 */
export function activeUseSummary(data: UserData) {
  const recs = Object.values(data.records).filter((r) => r.itemType !== 'sentence')
  const learned = recs.length
  const active = recs.filter((r) => r.activeCorrect > 0).length
  const recognizedOnly = recs.filter((r) => r.correctCount > 0 && r.activeCorrect === 0).length
  return { learned, active, recognizedOnly, ratio: learned ? active / learned : 0 }
}
