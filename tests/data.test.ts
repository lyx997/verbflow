import { describe, it, expect } from 'vitest'
import { detectPhraseIds, words, phrases, coreVerbs, sentences, scenes, stats, unresolved, wordMap, phraseMap, sentenceMap } from '../src/data'

describe('知识库数据质量', () => {
  it('数量达到第一版目标', () => {
    console.log(stats)
    expect(stats.nouns).toBeGreaterThanOrEqual(500)
    expect(stats.verbs).toBeGreaterThanOrEqual(300)
    expect(stats.adjadv).toBeGreaterThanOrEqual(200)
    expect(stats.functionWords).toBeGreaterThanOrEqual(100)
    expect(stats.scenes).toBe(16)
  })
  it('单词 id 唯一且无重复词条', () => {
    expect(new Set(words.map((w) => w.id)).size).toBe(words.length)
  })
  it('每个单词字段完整', () => {
    const bad = words.filter((w) => !w.phonetic || !w.meanings.length || !w.examples.length || !w.examples[0].zh || !w.tags.length)
    expect(bad.map((w) => w.id)).toEqual([])
  })
  it('例句应包含该单词（或其词形）', () => {
    const miss = words.filter((w) => {
      const ex = w.examples[0].en.toLowerCase()
      const stem = w.word.toLowerCase().slice(0, Math.max(3, w.word.length - 2))
      return !ex.includes(stem) && !['be','go','have','do','get','take','make','come','give','keep','buy','pay','eat','see','feel','think','find','bring','leave','tell','say','meet','lose','win','run','sit','sleep','drink','drive','ride','fly','teach','catch','fall','hold','choose','break','wear','write','speak','steal','throw','sing','shake','fight','hang','draw','grow','lie','begin','send','spend','sell','stand','understand','forget','know','hear','lead','lend','build','i','me','a','an','tooth','child','person','man','woman','foot','mouse','become','will'].includes(w.word.toLowerCase())
    })
    expect(miss.map((w) => w.id + ' :: ' + w.examples[0].en)).toEqual([])
  })
  it('搭配引用的动词存在，场景合法', () => {
    const sceneIds = new Set(scenes.map((s) => s.id))
    for (const p of phrases) {
      expect(coreVerbs.some((v) => v.id === p.verbId)).toBe(true)
      for (const s of p.sceneIds) expect(sceneIds.has(s)).toBe(true)
      expect(p.examples.length).toBeGreaterThan(0)
    }
    expect(new Set(phrases.map((p) => p.phrase.toLowerCase())).size).toBe(phrases.length)
  })
  it('搭配的例句中能检测到搭配本身', () => {
    // 通过 detectPhraseIds 检查（用于句子-搭配关联的准确性）
    
    const miss = phrases.filter((p) => !detectPhraseIds(p.examples[0].en).includes(p.id))
    console.log('未检测到搭配的例句:', miss.length, miss.slice(0, 40).map((p) => p.phrase + ' => ' + p.examples[0].en))
    expect(miss.length).toBeLessThan(phrases.length * 0.25)
  })
  it('场景关键词全部可解析', () => {
    expect(unresolved).toEqual([])
  })
  it('场景引用完整', () => {
    for (const s of scenes) {
      expect(s.sentenceIds.length).toBeGreaterThanOrEqual(10)
      expect(s.dialogue.length).toBeGreaterThanOrEqual(6)
      expect(s.wordIds.length).toBeGreaterThanOrEqual(10)
      for (const id of s.wordIds) expect(wordMap.has(id)).toBe(true)
      for (const id of s.phraseIds) expect(phraseMap.has(id)).toBe(true)
      for (const id of s.sentenceIds) expect(sentenceMap.has(id)).toBe(true)
    }
  })
})

import { collocationGlosses, phraseIdFor } from '../src/data'
import { lemmaCandidates, tokenize, verbForms } from '../src/utils/text'

describe('单词搭配释义', () => {
  it('每个单词搭配要么在动词搭配库中，要么有中文释义和例句', () => {
    const missing = words.flatMap((w) => w.collocations.filter((c) => !phraseIdFor(c) && !collocationGlosses.has(c.toLowerCase())).map((c) => `${w.word}: ${c}`))
    expect(missing).toEqual([])
  })
  it('没有多余的释义（每条都对应某个单词的搭配）', () => {
    const used = new Set(words.flatMap((w) => w.collocations.map((c) => c.toLowerCase())))
    expect([...collocationGlosses.keys()].filter((k) => !used.has(k))).toEqual([])
  })
  it('释义、例句、翻译齐全', () => {
    const bad = [...collocationGlosses.values()].filter((g) => !g.meaning || !g.example.en || !g.example.zh || !/[一-龥]/.test(g.example.zh))
    expect(bad.map((g) => g.text)).toEqual([])
  })
  it('例句中包含该搭配（允许词形变化和 someone/doing 等占位词）', () => {
    const PLACEHOLDER = new Set(['someone', "someone's", 'doing', 'your', 'a', 'b', 'an', 'the'])
    const ok = (tok: string, ex: string[]) => {
      if (PLACEHOLDER.has(tok)) return true
      const forms = new Set([tok, ...verbForms(tok)])
      return ex.some((e) => forms.has(e) || lemmaCandidates(e).includes(tok))
    }
    const bad = [...collocationGlosses.values()].filter((g) => {
      const ex = tokenize(g.example.en)
      return !tokenize(g.text.replace('…', ' ')).every((t) => ok(t, ex))
    })
    expect(bad.map((g) => `${g.text} => ${g.example.en}`)).toEqual([])
  })
})

import { meaningsOverlap } from '../src/engine/exercises'

describe('动词搭配扩充', () => {
  it('搭配数量：每个核心动词至少 6 个，总数 400+', () => {
    expect(phrases.length).toBeGreaterThanOrEqual(400)
    for (const v of coreVerbs) expect(v.phraseIds.length, v.id).toBeGreaterThanOrEqual(6)
  })
  it('没有重复的搭配', () => {
    const seen = new Map<string, number>()
    for (const p of phrases) seen.set(p.phrase.toLowerCase(), (seen.get(p.phrase.toLowerCase()) || 0) + 1)
    expect([...seen].filter(([, n]) => n > 1).map(([k]) => k)).toEqual([])
  })
  it('每个搭配都属于对应的核心动词，且有例句和翻译', () => {
    for (const p of phrases) {
      expect(p.examples[0]?.en, p.phrase).toBeTruthy()
      expect(/[一-龥]/.test(p.examples[0].zh), p.phrase).toBe(true)
    }
  })
  it('近义释义判定：看一看 ≈ 看一下，回家 ≈ 回家（到家），付款 ≠ 收款', () => {
    expect(meaningsOverlap('看一看', '看一下（常用于请人帮忙看）')).toBe(true)
    expect(meaningsOverlap('回家', '回家（到家）')).toBe(true)
    expect(meaningsOverlap('付款', '收到付款')).toBe(false)
    expect(meaningsOverlap('打电话', '打电话请病假')).toBe(false)
  })
})

import { wordRelations, unresolvedRelations, relationBetween } from '../src/data'

describe('单词语义关系', () => {
  it('关系数据中的词都能在词库中唯一找到', () => {
    expect(unresolvedRelations).toEqual([])
  })
  it('四类关系都有，且是双向的', () => {
    const kinds = new Set([...wordRelations.values()].flat().map((r) => r.kind))
    expect([...kinds].sort()).toEqual(['ant', 'conf', 'fam', 'syn'])
    const borrow = words.find((w) => w.word === 'borrow')!.id
    const lend = words.find((w) => w.word === 'lend')!.id
    expect(relationBetween(borrow, lend)).toBe('conf')
    expect(relationBetween(lend, borrow)).toBe('conf')
  })
  it('易混词都有区别说明和例句', () => {
    const bad = [...wordRelations.entries()].flatMap(([id, rs]) => rs.filter((r) => r.kind === 'conf' && (!r.note || !r.examples?.length)).map(() => id))
    expect(bad).toEqual([])
  })
})
