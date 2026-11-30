// 间隔重复（Spaced Repetition）
// 掌握等级 0..7 对应基础间隔阶梯；个人难度系数 ease 动态缩放间隔
import type { Grade, ItemType, LearningRecord } from '../types'

export const MINUTE = 60_000
export const DAY = 24 * 60 * MINUTE

/** 基础间隔（天）：等级 0 为答错后 10 分钟重现 */
export const LADDER_DAYS = [0, 1, 3, 7, 15, 30, 60, 120]
export const WRONG_RETRY_MS = 10 * MINUTE
export const MASTERED_LEVEL = 4 // ≥ 15 天间隔视为“已掌握”
export const LONG_TERM_LEVEL = 6

export const LEVEL_LABELS = ['新学', '不熟悉', '初步记住', '基本掌握', '熟练', '牢固', '长期记忆', '长期记忆']

export function recordKey(type: ItemType, id: string) {
  return `${type}:${id}`
}

export function newRecord(type: ItemType, id: string, now: number): LearningRecord {
  return {
    id: recordKey(type, id),
    itemType: type,
    itemId: id,
    correctCount: 0,
    wrongCount: 0,
    activeCorrect: 0,
    firstLearnedAt: now,
    lastReviewedAt: 0,
    nextReviewAt: now,
    masteryLevel: 0,
    ease: 2.0,
    lapses: 0,
  }
}

/** 某等级对应的间隔（毫秒），ease=2.0 时等于阶梯基准 */
export function intervalFor(level: number, ease: number): number {
  if (level <= 0) return WRONG_RETRY_MS
  const base = LADDER_DAYS[Math.min(level, LADDER_DAYS.length - 1)]
  // 前三级保持固定节奏（1/3/7 天），之后按个人系数伸缩
  const factor = level <= 3 ? 1 : ease / 2
  return Math.round(base * factor * DAY)
}

/**
 * 根据作答结果更新记录
 * again：答错 → 10 分钟后重现，等级回落
 * hard ：不熟悉 → 1 天后
 * good ：基本掌握 → 升一级（3 天、7 天…）
 * easy ：熟练 → 升两级
 * active：本次是否为主动输出（拼写/翻译），用于区分“认得”和“会用”
 */
export function review(rec: LearningRecord, grade: Grade, now: number, active = false): LearningRecord {
  const r = { ...rec }
  r.lastReviewedAt = now
  // “不熟/勉强答对”不算改正，只有明确答对（good/easy）才算
  r.recent = pushResult(rec.recent, now, grade === 'good' || grade === 'easy')
  switch (grade) {
    case 'again':
      r.wrongCount++
      if (rec.masteryLevel >= 2) r.lapses++
      // 已长期掌握的内容遗忘后保留少量进度，其余回到起点
      r.masteryLevel = rec.masteryLevel >= MASTERED_LEVEL ? 1 : 0
      r.ease = Math.max(1.3, r.ease - 0.2)
      r.nextReviewAt = now + WRONG_RETRY_MS
      return r
    case 'hard':
      r.correctCount++
      r.masteryLevel = Math.max(1, rec.masteryLevel - 1)
      r.ease = Math.max(1.3, r.ease - 0.1)
      r.nextReviewAt = now + DAY
      break
    case 'good':
      r.correctCount++
      r.masteryLevel = Math.min(7, Math.max(2, rec.masteryLevel + 1))
      r.nextReviewAt = now + intervalFor(r.masteryLevel, r.ease)
      break
    case 'easy':
      r.correctCount++
      r.masteryLevel = Math.min(7, Math.max(3, rec.masteryLevel + 2))
      r.ease = Math.min(2.8, r.ease + 0.15)
      r.nextReviewAt = now + intervalFor(r.masteryLevel, r.ease)
      break
  }
  if (active) {
    r.activeCorrect++
  }
  return r
}

export function isDue(rec: LearningRecord, now: number) {
  return rec.nextReviewAt <= now
}

export function isMastered(rec?: LearningRecord) {
  return !!rec && rec.masteryLevel >= MASTERED_LEVEL
}

/** 真正会用：已达到掌握等级，且至少有过一次主动输出正确 */
export function isActive(rec?: LearningRecord) {
  return !!rec && rec.masteryLevel >= 2 && rec.activeCorrect > 0
}

/** 记录薄弱度：错误率 + 遗忘次数，用于挑选薄弱搭配 */
/** 记录一次作答结果，只保留最近 8 次 */
export function pushResult(recent: LearningRecord['recent'], at: number, ok: boolean) {
  return [...(recent || []), { at, ok }].slice(-RECENT_KEEP)
}
const RECENT_KEEP = 8
/** 连续答对多少次算改正 */
export const RECOVER_STREAK = 2

/** 最近连续答对的次数 */
export function okStreak(rec: LearningRecord): number {
  const list = rec.recent
  if (!list?.length) return rec.masteryLevel >= 3 ? RECOVER_STREAK : 0 // 旧数据没有作答历史时的估计
  let n = 0
  for (let i = list.length - 1; i >= 0 && list[i].ok; i--) n++
  return n
}

/** 答错过，并且还没有连续答对 2 次 → 仍是薄弱点 */
export function isWeak(rec: LearningRecord): boolean {
  return rec.wrongCount > 0 && okStreak(rec) < RECOVER_STREAK
}

/** 薄弱程度（用于排序）；已改正的为 0。最近答错得越多越靠前 */
export function weakness(rec: LearningRecord): number {
  if (!isWeak(rec)) return 0
  const recent = rec.recent || []
  const recentWrong = recent.filter((x) => !x.ok).length
  const total = rec.correctCount + rec.wrongCount
  return 0.3 + recentWrong * 0.25 + (total ? rec.wrongCount / total : 0) * 0.5 + (rec.masteryLevel <= 1 ? 0.2 : 0) - okStreak(rec) * 0.1
}

export function formatInterval(ms: number): string {
  if (ms < 60 * MINUTE) return `${Math.max(1, Math.round(ms / MINUTE))} 分钟`
  if (ms < DAY) return `${Math.round(ms / (60 * MINUTE))} 小时`
  return `${Math.round(ms / DAY)} 天`
}
