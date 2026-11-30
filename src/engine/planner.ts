// 每日 30 分钟学习计划生成
// 原则：新词 + 到期复习；动词优先照顾薄弱项；场景与当天的词汇、搭配互相关联；练习按薄弱点加权
import type { DailyPlan, Exercise, StageId, StageState, UserData, DailySession } from '../types'
import { coreVerbs, learningOrder, phraseMap, phrases, sceneMap, scenes, sentenceMap, sentences, verbMap, wordMap, SCENE_IDS } from '../data'
import { recordKey } from './srs'
import { focusCategories, verbWeakness, weakRecords } from './weakness'
import {
  completeExercise, dictationExercise, fillPrepExercise, fillVerbExercise, orderExercise, phraseTranslateExercise,
  recallPhraseExercise, recallWordExercise, translateExercise,
} from './exercises'
import { seeded, shuffle } from '../utils/text'

export const STAGES: { id: StageId; name: string; en: string; desc: string }[] = [
  { id: 'vocab', name: '高频词汇', en: 'Vocabulary', desc: '新词与到期复习' },
  { id: 'verbs', name: '动词搭配', en: 'Verb Patterns', desc: '核心动词与真实搭配' },
  { id: 'scene', name: '场景英语', en: 'Real Scenes', desc: '一个真实生活场景' },
  { id: 'express', name: '主动表达', en: 'Speak Out', desc: '自己组织英文' },
]

export function dayIndex(date: string) {
  return Math.floor(new Date(date + 'T00:00:00').getTime() / 86_400_000)
}

export function todayStr(now = Date.now()) {
  const d = new Date(now)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function dueIds(data: UserData, type: 'word' | 'phrase' | 'sentence', now: number, exclude: Set<string>, limit: number) {
  return Object.values(data.records)
    .filter((r) => r.itemType === type && r.nextReviewAt <= now && !exclude.has(r.itemId))
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt)
    .slice(0, limit)
    .map((r) => r.itemId)
}

/** 选择场景：按日轮换，跳过已基本掌握的场景；优先与当天动词相关的场景 */
function pickScene(data: UserData, date: string, verbIds: string[], round = 1, avoid: string[] = []): string {
  const idx = dayIndex(date) + round - 1
  const progress = (sceneId: string) => {
    const sc = sceneMap.get(sceneId)!
    const done = sc.sentenceIds.filter((id) => (data.records[recordKey('sentence', id)]?.masteryLevel ?? 0) >= 2).length
    return done / sc.sentenceIds.length
  }
  const order = SCENE_IDS.map((_, i) => SCENE_IDS[(idx + i) % SCENE_IDS.length])
  const candidates = order.filter((s) => progress(s) < 0.8)
  const base = candidates.length ? candidates : order
  // 同一天加学时避开前几轮已经学过的场景
  const fresh = base.filter((s) => !avoid.includes(s))
  const pool = fresh.length ? fresh : base
  // 若前三个候选中有与今日动词关联的场景，则选它
  const linked = pool.slice(0, 3).find((s) => sceneMap.get(s)!.phraseIds.some((p) => verbIds.includes(phraseMap.get(p)!.verbId)))
  return linked || pool[0]
}

const VERB_PRIORITY = ['take', 'get', 'make', 'have', 'go', 'check', 'book', 'pay', 'come', 'give', 'keep', 'look', 'leave', 'put', 'call', 'feel', 'work', 'bring', 'find', 'need', 'help', 'know', 'think', 'want', 'use', 'be', 'do', 'confirm', 'recommend', 'suggest', 'receive', 'provide', 'require', 'allow']

function pickVerbs(data: UserData, date: string, count: number, now: number): string[] {
  const weak = verbWeakness(data, now).map((v) => v.verbId)
  const learnedRatio = (vId: string) => {
    const v = verbMap.get(vId)!
    const learned = v.phraseIds.filter((p) => data.records[recordKey('phrase', p)]).length
    return learned / v.phraseIds.length
  }
  const rand = seeded('verbs' + date)
  // 未学完的动词按核心顺序排列（BE/HAVE/DO 之后依次推进），加入少许随机避免单调
  // 学习顺序：先学搭配最丰富、日常最常用的动词，BE/DO 等基础动词靠后
  const fresh = coreVerbs
    .map((v) => {
      const p = VERB_PRIORITY.indexOf(v.id)
      return { id: v.id, key: learnedRatio(v.id) * 10 + (p < 0 ? VERB_PRIORITY.length : p) * 0.1 + rand() * 0.25 }
    })
    .filter((v) => learnedRatio(v.id) < 1)
    .sort((a, b) => a.key - b.key)
    .map((v) => v.id)
  const out: string[] = []
  if (weak[0]) out.push(weak[0]) // 最多 1 个薄弱动词，保证每天也有新内容
  for (const v of fresh) if (out.length < count && !out.includes(v)) out.push(v)
  for (const v of weak) if (out.length < count && !out.includes(v)) out.push(v)
  if (out.length < count) for (const v of shuffle(coreVerbs.map((c) => c.id), rand)) if (out.length < count && !out.includes(v)) out.push(v)
  return out
}

export interface PlanOptions {
  /** 当天第几轮：第 2 轮起相当于提前学习“下一天”的内容 */
  round?: number
  /** 当天前几轮用过的场景，尽量不重复 */
  avoidScenes?: string[]
}

export function buildPlan(data: UserData, date: string, now: number, opts: PlanOptions = {}): DailyPlan {
  const s = data.settings
  const round = opts.round ?? 1
  const seedKey = round > 1 ? `${date}#${round}` : date
  const rand = seeded(seedKey)
  const verbIds = pickVerbs(data, seedKey, s.coreVerbsPerDay, now)
  const sceneId = pickScene(data, date, verbIds, round, opts.avoidScenes)
  const scene = sceneMap.get(sceneId)!
  const known = (type: 'word' | 'phrase', id: string) => !!data.records[recordKey(type, id)]

  // ---- 新词：与场景相关的优先，其余按频率 ----
  const pickNew = (group: 'noun' | 'verb' | 'adjadv' | 'function', n: number) => {
    const order = learningOrder(group).filter((w) => !known('word', w.id))
    const inScene = order.filter((w) => w.tags.includes(sceneId) || scene.wordIds.includes(w.id))
    const verbLinked = group === 'verb' ? order.filter((w) => verbIds.includes(w.word)) : []
    const res: string[] = []
    for (const w of [...verbLinked, ...inScene.slice(0, Math.ceil(n / 2)), ...order]) if (res.length < n && !res.includes(w.id)) res.push(w.id)
    return res
  }
  const extraGroup = (dayIndex(date) + round - 1) % 3 === 0 ? 'function' : 'adjadv'
  const newWordIds = [...pickNew('noun', s.newNouns), ...pickNew('verb', s.newVerbs), ...pickNew(extraGroup, 2)]
  const reviewWordIds = dueIds(data, 'word', now, new Set(newWordIds), 20)

  // ---- 搭配：每个动词最多 4 个新搭配；没有新的就复习 ----
  const phraseIds: string[] = []
  for (const v of verbIds) {
    const verb = verbMap.get(v)!
    const fresh = verb.phraseIds.filter((p) => !known('phrase', p))
    const sceneFirst = [...fresh.filter((p) => phraseMap.get(p)!.sceneIds.includes(sceneId)), ...fresh]
    const pick = [...new Set(sceneFirst)].slice(0, 4)
    if (pick.length < 2) {
      const weak = verb.phraseIds.filter((p) => !pick.includes(p)).sort((a, b) => (data.records[recordKey('phrase', a)]?.masteryLevel ?? 0) - (data.records[recordKey('phrase', b)]?.masteryLevel ?? 0))
      pick.push(...weak.slice(0, 3 - pick.length))
    }
    phraseIds.push(...pick)
  }
  const reviewPhraseIds = dueIds(data, 'phrase', now, new Set(phraseIds), 10)

  // ---- 练习 ----
  const focus = focusCategories(data, now)
  const exercises: Exercise[] = []
  const add = (e: Exercise | null) => {
    if (e && !exercises.some((x) => x.id === e.id)) exercises.push(e)
  }
  const sceneSentences = scene.sentenceIds.map((id) => sentenceMap.get(id)!)
  const unmastered = sceneSentences.filter((x) => (data.records[recordKey('sentence', x.id)]?.masteryLevel ?? 0) < 3)
  const pool = shuffle(unmastered.length >= 4 ? unmastered : sceneSentences, rand).sort((a, b) => a.difficulty - b.difficulty)

  // 1) 中译英（场景句）
  pool.slice(0, 3).forEach((x) => add(translateExercise(x)))
  // 1.5) 听写：今天场景里的另外两句（只听不看，练听力）
  ;[pool[5] || pool[0], pool[6] || pool[1]].forEach((x) => x && add(dictationExercise({ en: x.english, zh: x.chinese }, { type: 'sentence', id: x.id })))
  // 2) 单词排序
  add(orderExercise(pool[3] || pool[0], rand))
  // 3) 场景补全
  add(completeExercise(pool[4] || pool[1] || pool[0], rand))
  // 4) 动词填空（今日搭配例句）
  const todays = phraseIds.map((id) => phraseMap.get(id)!)
  for (const p of shuffle(todays, rand)) {
    if (exercises.filter((e) => e.id.startsWith('fv:')).length >= 2) break
    add(fillVerbExercise(p.examples[0], p, rand, { type: 'phrase', id: p.id }))
  }
  // 5) 中文回忆搭配
  shuffle(todays, rand).slice(0, 2).forEach((p) => add(recallPhraseExercise(p)))
  // 6) 曾经答错、到期的句子
  dueIds(data, 'sentence', now, new Set(pool.slice(0, 5).map((x) => x.id)), 2).forEach((id) => {
    const sen = sentenceMap.get(id)
    if (sen) add(translateExercise(sen))
  })
  weakRecords(data, 'phrase', 3).forEach((r) => {
    const p = phraseMap.get(r.itemId)
    if (p) add(phraseTranslateExercise(p))
  })
  // 7) 薄弱点专项
  for (const f of focus) {
    if (f === 'preposition') {
      const prepPool = shuffle(sentences.filter((x) => /\b(in|on|at)\b/i.test(x.english)), rand)
      let n = 0
      for (const x of prepPool) {
        if (n >= 2) break
        const e = fillPrepExercise({ en: x.english, zh: x.chinese }, rand, { type: 'sentence', id: x.id })
        if (e) {
          e.id = 'focus-' + e.id
          add(e)
          n++
        }
      }
    } else if (f === 'spelling' || f === 'noun') {
      weakRecords(data, 'word', 2).forEach((r) => add(recallWordExercise(r.itemId)))
      if (exercises.filter((e) => e.id.startsWith('rw:')).length === 0) newWordIds.slice(0, 2).forEach((id) => add(recallWordExercise(id)))
    } else if (f === 'listening') {
      // 听力薄弱：多加两道听写（今日搭配的例句）
      phraseIds.slice(0, 2).forEach((pid) => {
        const p = phraseMap.get(pid)
        if (p?.examples[0]) add(dictationExercise(p.examples[0], { type: 'phrase', id: p.id }))
      })
    } else if (f === 'order') {
      add(orderExercise(pool[5] || pool[2], rand))
    } else if (f === 'collocation' || f === 'verb') {
      const weakP = weakRecords(data, 'phrase', 2)
      weakP.forEach((r) => {
        const p = phraseMap.get(r.itemId)
        if (p) add(recallPhraseExercise(p))
      })
    } else {
      add(translateExercise(pool[5] || pool[2]))
    }
  }

  // 控制总量：约 5 分钟，10~14 题
  const capped = exercises.slice(0, 14)
  return { newWordIds, reviewWordIds, verbIds, phraseIds, reviewPhraseIds, sceneId, exercises: capped, focus }
}

export function emptyStage(): StageState {
  return { elapsedMs: 0, running: false, lastTick: 0, done: false, index: 0 }
}

export function newSession(data: UserData, date: string, now: number, opts: PlanOptions = {}): DailySession {
  return {
    date,
    plan: buildPlan(data, date, now, opts),
    stages: { vocab: emptyStage(), verbs: emptyStage(), scene: emptyStage(), express: emptyStage() },
    completedStages: [],
    learnedWords: [],
    learnedPhrases: [],
    reviewedItems: [],
    exerciseResults: [],
    startedAt: now,
  }
}

/** 每日一句：按日期轮换的场景句 */
export function sentenceOfDay(date: string) {
  return sentences[dayIndex(date) % sentences.length]
}

export { phrases, scenes, wordMap }
