import { describe, it, expect } from 'vitest'
import { judge, judgeChoice, judgeDictation } from '../src/engine/judge'
import { review, newRecord, DAY, MINUTE, isMastered, isWeak, weakness } from '../src/engine/srs'
import { openErrors, weakRecords } from '../src/engine/weakness'
import { buildPlan, newSession } from '../src/engine/planner'
import { emptyUserData, parseBackup, exportBackup } from '../src/engine/storage'
import { fillVerbExercise, orderExercise, completeExercise, fillPrepExercise } from '../src/engine/exercises'
import { phraseMap, phrases, sentences } from '../src/data'
import { seeded } from '../src/utils/text'
import { streak, buildReport } from '../src/engine/report'

const ANS = ['I need to confirm my hotel reservation.', 'I have to confirm my hotel reservation.', 'I need to confirm my hotel booking.']

describe('判题', () => {
  it('标准答案判对（忽略大小写、标点）', () => {
    expect(judge('i need to confirm my hotel reservation', ANS).verdict).toBe('correct')
  })
  it('可接受答案判对', () => {
    expect(judge('I have to confirm my hotel reservation.', ANS).verdict).toBe('correct')
  })
  it('缩写与展开等价', () => {
    expect(judge("I would like to check in.", ["I'd like to check in."]).verdict).toBe('correct')
    expect(judge('It does not fit me.', ["It doesn't fit me."]).verdict).toBe('correct')
  })
  it('同义替换不判错', () => {
    const r = judge('Could you take a picture of us?', ['Could you take a photo of us?'])
    expect(r.verdict).not.toBe('wrong')
  })
  it('拼写小错 → 可接受并提示拼写', () => {
    const r = judge('I need to confirm my hotel reservaton.', ANS)
    expect(r.verdict).toBe('acceptable')
    expect(r.categories).toContain('spelling')
  })
  it('冠词缺失 → 可接受并提示冠词', () => {
    const r = judge('Could I have window seat?', ['Could I have a window seat?'])
    expect(r.verdict).toBe('acceptable')
    expect(r.categories).toContain('article')
  })
  it('介词错误 → 判错并归类介词', () => {
    const r = judge('The meeting is in Monday.', ['The meeting is on Monday.'])
    expect(r.verdict).toBe('wrong')
    expect(r.categories).toContain('preposition')
  })
  it('词序错误识别', () => {
    const r = judge('I to need confirm my hotel reservation.', ANS)
    expect(r.verdict).toBe('wrong')
  })
  it('完全打乱的词序 → 词序错误', () => {
    const r = judge('reservation my confirm', ['confirm my reservation'])
    expect(r.categories).toContain('order')
  })
  it('时态/词形错误识别', () => {
    const r = judge('I miss my connecting flight.', ['I missed my connecting flight.'])
    expect(r.verdict).toBe('wrong')
    expect(r.categories).toContain('tense')
  })
  it('搭配错误识别', () => {
    const r = judge('make a photo', ['take a photo'], { phraseText: 'take a photo' })
    expect(r.verdict).toBe('wrong')
    expect(r.categories).toContain('collocation')
  })
  it('空答案判错', () => {
    expect(judge('', ANS).verdict).toBe('wrong')
  })
  it('选择题', () => {
    expect(judgeChoice('take', 'take').verdict).toBe('correct')
    expect(judgeChoice('make', 'take', 'verb').categories).toEqual(['verb'])
  })
})

describe('间隔重复', () => {
  const now = Date.UTC(2026, 0, 1)
  it('答错 10 分钟后重现', () => {
    const r = review(newRecord('word', 'n-hotel', now), 'again', now)
    expect(r.nextReviewAt - now).toBe(10 * MINUTE)
    expect(r.wrongCount).toBe(1)
  })
  it('不熟悉 1 天、基本掌握 3 天、熟练 7 天', () => {
    expect(review(newRecord('word', 'x', now), 'hard', now).nextReviewAt - now).toBe(DAY)
    expect(review(newRecord('word', 'x', now), 'good', now).nextReviewAt - now).toBe(3 * DAY)
    expect(review(newRecord('word', 'x', now), 'easy', now).nextReviewAt - now).toBe(7 * DAY)
  })
  it('持续答对间隔逐步延长到 15/30/60 天', () => {
    let r = newRecord('word', 'x', now)
    const intervals: number[] = []
    let t = now
    for (let i = 0; i < 6; i++) {
      r = review(r, 'good', t)
      intervals.push(Math.round((r.nextReviewAt - t) / DAY))
      t = r.nextReviewAt
    }
    expect(intervals.slice(0, 2)).toEqual([3, 7])
    expect(intervals[2]).toBeGreaterThanOrEqual(15)
    expect(intervals[4]).toBeGreaterThanOrEqual(60)
    expect(isMastered(r)).toBe(true)
  })
  it('间隔随个人难度动态调整', () => {
    let easy = newRecord('word', 'a', now)
    let hard = newRecord('word', 'b', now)
    for (let i = 0; i < 4; i++) {
      easy = review(easy, 'easy', now)
      hard = review(hard, 'again', now)
      hard = review(hard, 'good', now)
    }
    expect(easy.ease).toBeGreaterThan(hard.ease)
  })
})

describe('每日计划', () => {
  const now = new Date('2026-11-30T09:00:00').getTime()
  it('生成完整的四阶段内容', () => {
    const data = emptyUserData()
    const plan = buildPlan(data, '2026-11-30', now)
    expect(plan.newWordIds.length).toBeGreaterThanOrEqual(10)
    expect(plan.verbIds.length).toBe(2)
    expect(plan.phraseIds.length).toBeGreaterThanOrEqual(4)
    expect(plan.sceneId).toBeTruthy()
    expect(plan.exercises.length).toBeGreaterThanOrEqual(8)
    const kinds = new Set(plan.exercises.map((e) => e.kind))
    expect(kinds.has('translate')).toBe(true)
    expect(kinds.has('order')).toBe(true)
    expect(kinds.has('fill')).toBe(true)
    expect(kinds.has('recall')).toBe(true)
    expect(kinds.has('complete')).toBe(true)
  })
  it('同一天生成的计划一致', () => {
    const data = emptyUserData()
    expect(JSON.stringify(buildPlan(data, '2026-11-30', now))).toBe(JSON.stringify(buildPlan(data, '2026-11-30', now)))
  })
  it('薄弱介词 → 增加介词专项', () => {
    const data = emptyUserData()
    for (let i = 0; i < 5; i++) data.errors.push({ at: now - i * 1000, category: 'preposition', detail: 'in → on' })
    const plan = buildPlan(data, '2026-11-30', now)
    expect(plan.focus).toContain('preposition')
    expect(plan.exercises.some((e) => e.focus === 'preposition')).toBe(true)
  })
  it('薄弱动词 GET → 当天安排 GET', () => {
    const data = emptyUserData()
    for (let i = 0; i < 4; i++) data.errors.push({ at: now - i * 1000, category: 'verb', verbId: 'get', detail: '' })
    const plan = buildPlan(data, '2026-11-30', now)
    expect(plan.verbIds).toContain('get')
  })
  it('已学单词不会重复作为新词', () => {
    const data = emptyUserData()
    const first = buildPlan(data, '2026-11-30', now)
    for (const id of first.newWordIds) data.records['word:' + id] = newRecord('word', id, now)
    const second = buildPlan(data, '2026-12-01', now + DAY)
    expect(second.newWordIds.some((id) => first.newWordIds.includes(id))).toBe(false)
  })
})

describe('练习生成', () => {
  const rand = seeded('t')
  it('所有搭配例句都能生成填空或其他练习', () => {
    let ok = 0
    for (const p of phrases) if (fillVerbExercise(p.examples[0], p, rand, { type: 'phrase', id: p.id })) ok++
    expect(ok / phrases.length).toBeGreaterThan(0.8)
  })
  it('填空题包含正确答案且选项不重复', () => {
    const p = phraseMap.get('take-a-photo')!
    const e = fillVerbExercise(p.examples[0], p, rand, { type: 'phrase', id: p.id })!
    expect(e.options).toContain(e.answers[0])
    expect(new Set(e.options).size).toBe(e.options!.length)
    expect(e.cloze).toContain('___')
  })
  it('排序题词块与答案一致', () => {
    const s = sentences[0]
    const e = orderExercise(s, rand)!
    expect(judge(s.english.replace(/[.?!]$/, '').split(' ').join(' '), e.answers).verdict).toBe('correct')
  })
  it('场景补全和介词题可生成', () => {
    expect(sentences.filter((s) => completeExercise(s, rand)).length / sentences.length).toBeGreaterThan(0.7)
    expect(fillPrepExercise({ en: 'The meeting is on Monday.', zh: '' }, rand, { type: 'sentence', id: 'x' })!.answers[0]).toBe('on')
  })
})

describe('备份与报告', () => {
  it('导出后可以导入还原', () => {
    const data = emptyUserData()
    data.favorites.push('word:n-hotel')
    const back = parseBackup(exportBackup(data))
    expect(back.favorites).toEqual(['word:n-hotel'])
  })
  it('非法备份报错', () => {
    expect(() => parseBackup('{"a":1}')).toThrow()
  })
  it('报告与连续天数', () => {
    const now = new Date('2026-11-30T09:00:00').getTime()
    const data = emptyUserData()
    const s = newSession(data, '2026-11-30', now)
    s.completedStages = ['vocab', 'verbs', 'scene', 'express']
    s.stages.vocab.elapsedMs = 600000
    s.exerciseResults.push({ exerciseId: 'a', kind: 'translate', itemKey: 'sentence:x', input: '', verdict: 'correct', categories: [], at: now })
    data.sessions[s.date] = s
    const y = newSession(data, '2026-11-29', now - DAY)
    y.completedStages = ['vocab']
    data.sessions[y.date] = y
    expect(streak(data, now)).toBe(2)
    const rep = buildReport(s, data, now)
    expect(rep.accuracy).toBe(1)
    expect(rep.durationMs).toBe(600000)
  })
})

describe('再学一天', () => {
  it('第二轮计划：新词、搭配都不重复，场景避开第一轮', () => {
    const data = emptyUserData()
    const now = new Date('2026-11-30T09:00:00').getTime()
    const r1 = buildPlan(data, '2026-11-30', now)
    // 模拟第一轮学完：所有新词和搭配都已有记录
    for (const id of r1.newWordIds) data.records['word:' + id] = review(newRecord('word', id, now), 'good', now)
    for (const id of r1.phraseIds) data.records['phrase:' + id] = review(newRecord('phrase', id, now), 'good', now)
    const r2 = buildPlan(data, '2026-11-30', now + 3600_000, { round: 2, avoidScenes: [r1.sceneId] })
    expect(r2.newWordIds.length).toBe(r1.newWordIds.length)
    expect(r2.newWordIds.filter((id) => r1.newWordIds.includes(id))).toEqual([])
    expect(r2.phraseIds.filter((id) => r1.phraseIds.includes(id))).toEqual([])
    expect(r2.sceneId).not.toBe(r1.sceneId)
  })
  it('报告和统计合并当天所有轮次', () => {
    const data = emptyUserData()
    const now = new Date('2026-11-30T09:00:00').getTime()
    const first = newSession(data, '2026-11-30', now)
    first.learnedWords = ['a', 'b']
    first.stages.vocab.elapsedMs = 10 * 60000
    first.completedStages = ['vocab', 'verbs', 'scene', 'express']
    const { date: _d, startedAt: _s, ...archived } = first
    const second = { ...newSession(data, '2026-11-30', now), round: 2, rounds: [archived] }
    second.learnedWords = ['c']
    second.stages.vocab.elapsedMs = 5 * 60000
    data.sessions['2026-11-30'] = second
    const rep = buildReport(second, data, now)
    expect(rep.newWords).toBe(3)
    expect(rep.durationMs).toBe(15 * 60000)
    expect(streak(data, now)).toBe(1)
  })
})

describe('薄弱点改正', () => {
  const t0 = new Date('2026-11-30T09:00:00').getTime()
  it('答错后连续答对 2 次就移出薄弱列表，再错会重新加入', () => {
    let r = review(newRecord('phrase', 'p1', t0), 'good', t0)
    r = review(r, 'again', t0 + MINUTE)
    r = review(r, 'again', t0 + 2 * MINUTE)
    expect(isWeak(r)).toBe(true)
    r = review(r, 'good', t0 + 20 * MINUTE)
    expect(isWeak(r)).toBe(true)
    r = review(r, 'good', t0 + 40 * MINUTE)
    expect(isWeak(r)).toBe(false)
    expect(weakness(r)).toBe(0)
    r = review(r, 'again', t0 + DAY)
    expect(isWeak(r)).toBe(true)
  })
  it('遗忘过多次的条目练好后也能移出（不再永久卡住）', () => {
    let r = newRecord('word', 'w1', t0)
    for (let i = 0; i < 3; i++) {
      r = review(r, 'easy', t0 + i * 10 * MINUTE)
      r = review(r, 'again', t0 + i * 10 * MINUTE + MINUTE)
    }
    expect(r.lapses).toBeGreaterThan(1)
    r = review(r, 'good', t0 + DAY)
    r = review(r, 'good', t0 + DAY + MINUTE)
    expect(isWeak(r)).toBe(false)
  })
  it('“不熟”不算改正', () => {
    let r = review(newRecord('word', 'w2', t0), 'again', t0)
    r = review(r, 'hard', t0 + MINUTE)
    r = review(r, 'hard', t0 + 2 * MINUTE)
    expect(isWeak(r)).toBe(true)
  })
  it('错误类型统计：改正后的错误不再计入；薄弱列表只列未改正的', () => {
    const data = emptyUserData()
    let r = review(newRecord('phrase', 'p1', t0), 'again', t0)
    data.records[r.id] = r
    data.records['phrase:p2'] = review(newRecord('phrase', 'p2', t0), 'again', t0)
    data.errors.push({ at: t0, category: 'preposition', itemKey: r.id, detail: '' })
    data.errors.push({ at: t0, category: 'preposition', itemKey: 'phrase:p2', detail: '' })
    expect(openErrors(data, t0 + MINUTE).length).toBe(2)
    r = review(r, 'good', t0 + 10 * MINUTE)
    r = review(r, 'good', t0 + 20 * MINUTE)
    data.records[r.id] = r
    expect(openErrors(data, t0 + 30 * MINUTE).map((e) => e.itemKey)).toEqual(['phrase:p2'])
    expect(weakRecords(data, 'phrase').map((x) => x.id)).toEqual(['phrase:p2'])
  })
})

describe('听写', () => {
  const S = "I'll be there in ten minutes."
  it('完全听对（忽略大小写、标点，缩写等价，数字等价）', () => {
    expect(judgeDictation("i'll be there in ten minutes", S).verdict).toBe('correct')
    expect(judgeDictation('I will be there in 10 minutes.', S).verdict).toBe('correct')
  })
  it('拼写小错算基本正确，并标出', () => {
    const r = judgeDictation("I'll be there in ten minuts.", S)
    expect(r.verdict).toBe('acceptable')
    expect(r.categories).toContain('spelling')
  })
  it('漏听、听错算错，并归为听力错误', () => {
    const r = judgeDictation("I'll be there ten minutes.", S)
    expect(r.verdict).toBe('wrong')
    expect(r.categories).toContain('listening')
    expect(r.diff.find((d) => d.status === 'missing')?.text).toBe('in')
    const r2 = judgeDictation("I'll be here in ten minutes.", S)
    expect(r2.diff.find((d) => d.status === 'wrong')?.expected).toBe('there')
  })
  it('同义说法不算对（听写只认原句）', () => {
    expect(judgeDictation("I'll arrive in ten minutes.", S).verdict).toBe('wrong')
  })
  it('每日计划包含两道听写', () => {
    const plan = buildPlan(emptyUserData(), '2026-11-30', new Date('2026-11-30T09:00:00').getTime())
    expect(plan.exercises.filter((e) => e.kind === 'dictation').length).toBe(2)
  })
})
