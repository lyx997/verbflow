import { describe, it, expect } from 'vitest'
import { buildPhraseQuiz, buildWordQuiz, claimOf } from '../src/engine/quiz'
import { judgeChoice } from '../src/engine/judge'
import { newRecord, review } from '../src/engine/srs'
import { verbMap, wordMap } from '../src/data'
import { seeded } from '../src/utils/text'

const now = Date.UTC(2026, 10, 30)
const rec = (type: 'word' | 'phrase', id: string, g: 'again' | 'hard' | 'good' | 'easy') => review(newRecord(type, id, now), g, now)

describe('阶段小测验', () => {
  it('自评映射：忘记/不熟→weak，认识→known，很熟→strong', () => {
    expect(claimOf(rec('word', 'x', 'again'))).toBe('weak')
    expect(claimOf(rec('word', 'x', 'hard'))).toBe('weak')
    expect(claimOf(rec('word', 'x', 'good'))).toBe('known')
    expect(claimOf(rec('word', 'x', 'easy'))).toBe('strong')
  })

  it('单词题型随自评变化，且题目包含正确答案、选项不重复', () => {
    const ids = ['n-hotel', 'n-passport', 'v-book']
    const records = {
      'word:n-hotel': rec('word', 'n-hotel', 'hard'),
      'word:n-passport': rec('word', 'n-passport', 'good'),
      'word:v-book': rec('word', 'v-book', 'easy'),
    }
    const qs = buildWordQuiz(ids, records, seeded('t'))
    const by = Object.fromEntries(qs.map((q) => [q.itemId, q]))
    expect(by['n-hotel'].label).toBe('看英文，选意思')
    expect(by['n-hotel'].options).toContain(by['n-hotel'].answers[0])
    expect(by['n-passport'].label).toBe('看意思，选单词')
    expect(by['n-passport'].options).toContain('passport')
    expect(by['v-book'].kind).toBe('recall')
    expect(by['v-book'].answers[0]).toBe('book')
    for (const q of qs) if (q.options) expect(new Set(q.options).size).toBe(4)
  })

  it('所有单词都能生成 4 个不重复选项', () => {
    const rand = seeded('all')
    for (const id of [...wordMap.keys()]) {
      const [q] = buildWordQuiz([id], {}, rand)
      expect(new Set(q.options).size, id).toBe(4)
    }
  })

  it('所有核心动词搭配都能生成测验题', () => {
    const ids = [...verbMap.values()].flatMap((v) => v.phraseIds)
    for (const claim of ['hard', 'good', 'easy'] as const) {
      const records = Object.fromEntries(ids.map((id) => ['phrase:' + id, rec('phrase', id, claim)]))
      const qs = buildPhraseQuiz(ids, records, seeded(claim), 999)
      expect(qs.length).toBe(ids.length)
      for (const q of qs) expect(q.id.startsWith('q:')).toBe(true)
    }
  })

  it('中文选项按原文比较，不会把错误选项判为正确', () => {
    expect(judgeChoice('酒店；旅馆', '酒店；旅馆').verdict).toBe('correct')
    expect(judgeChoice('护照', '酒店；旅馆').verdict).toBe('wrong')
    expect(judgeChoice('take', 'take').verdict).toBe('correct')
  })
})
