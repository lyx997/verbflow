// 知识库装载：解析原始数据并建立 单词 ↔ 搭配 ↔ 句子 ↔ 场景 的交叉关联
// 内容（raw/*）与业务逻辑完全分离；新增内容只需修改 raw 文件
import type { CoreVerb, Phrase, POS, Scene, Sentence, Word, WordGroup } from '../types'
import { lemmaCandidates, slug, tokenize, verbForms } from '../utils/text'
import nouns1 from './raw/nouns1'
import nouns2 from './raw/nouns2'
import nouns3 from './raw/nouns3'
import verbs1 from './raw/verbs1'
import verbs2 from './raw/verbs2'
import verbs3 from './raw/verbs3'
import { adjectives, adverbs } from './raw/adjadv'
import { conjunctions, determiners, modals, prepositions, pronouns } from './raw/functionWords'
import phrasesRaw from './raw/phrases'
import phrasesRaw2 from './raw/phrases2'
import scenesRaw from './raw/scenes'

export const SCENE_IDS = ['airport', 'hotel', 'restaurant', 'shopping', 'bank', 'hospital', 'transport', 'work', 'social', 'travel', 'smalltalk', 'hobbies', 'opinions', 'plans', 'formalgreet', 'reception'] as const

export const TAG_LABELS: Record<string, string> = {
  airport: '机场', hotel: '酒店', restaurant: '餐厅', shopping: '购物', bank: '银行', hospital: '医疗',
  transport: '交通', work: '工作', social: '社交', travel: '旅行', smalltalk: '闲聊', hobbies: '爱好', opinions: '看法', plans: '约见', formalgreet: '正式寒暄', reception: '招待会',
  people: '人物', family: '家庭', time: '时间', home: '居家', food: '饮食', body: '身体', health: '健康',
  money: '金钱', place: '地点', city: '城市', nature: '自然', weather: '天气', tech: '科技', media: '媒体',
  education: '教育', clothing: '服饰', sport: '运动', emotion: '情绪', abstract: '抽象概念', object: '物品',
  core: '核心动词', speech: '言语表达', sense: '感官', state: '状态', mind: '思维', quality: '性质评价',
  size: '尺寸', speed: '速度', degree: '程度', frequency: '频率', manner: '方式', connect: '连接',
  prep: '介词', conj: '连词', pron: '代词', det: '限定词', aux: '情态动词', question: '疑问词', culture: '文化',
}

export const POS_LABELS: Record<POS, string> = {
  n: '名词', v: '动词', adj: '形容词', adv: '副词', prep: '介词', conj: '连词', pron: '代词', det: '限定词', int: '感叹词', num: '数词', aux: '情态动词',
}

export const GROUP_LABELS: Record<WordGroup, string> = {
  noun: '名词', verb: '动词', adjadv: '形容词/副词', function: '功能词',
}

// ---------- 解析 ----------

function parseWordLines(raw: string, pos: POS, group: WordGroup): Word[] {
  const out: Word[] = []
  for (const line of raw.split('\n')) {
    const l = line.trim()
    if (!l || l.startsWith('//')) continue
    const [word, phonetic, meaning, freq, level, tags, ex, exZh, cols] = l.split('|')
    if (!word || !meaning) continue
    out.push({
      id: `${pos}-${slug(word)}`,
      word,
      phonetic,
      meanings: meaning.split('；').map((m) => m.trim()).filter(Boolean),
      partOfSpeech: pos,
      group,
      frequency: Math.min(5, Math.max(1, Number(freq) || 3)) as Word['frequency'],
      level: Math.min(3, Math.max(1, Number(level) || 1)) as Word['level'],
      tags: (tags || '').split(',').map((t) => t.trim()).filter(Boolean),
      examples: ex ? [{ en: ex, zh: exZh || '' }] : [],
      collocations: (cols || '').split(';').map((c) => c.trim()).filter(Boolean),
    })
  }
  return out
}

export const words: Word[] = [
  ...parseWordLines(nouns1 + nouns2 + nouns3, 'n', 'noun'),
  ...parseWordLines(verbs1 + verbs2 + verbs3, 'v', 'verb'),
  ...parseWordLines(adjectives, 'adj', 'adjadv'),
  ...parseWordLines(adverbs, 'adv', 'adjadv'),
  ...parseWordLines(prepositions, 'prep', 'function'),
  ...parseWordLines(conjunctions, 'conj', 'function'),
  ...parseWordLines(pronouns, 'pron', 'function'),
  ...parseWordLines(determiners, 'det', 'function'),
  ...parseWordLines(modals, 'aux', 'function'),
]

export const wordMap = new Map(words.map((w) => [w.id, w]))

// 词形索引：小写文本 → 单词列表（同形异性如 book n./v.）
const textIndex = new Map<string, Word[]>()
for (const w of words) {
  const k = w.word.toLowerCase()
  if (!textIndex.has(k)) textIndex.set(k, [])
  textIndex.get(k)!.push(w)
}

const CONTENT_GROUPS: WordGroup[] = ['noun', 'verb', 'adjadv']
const STOP = new Set(['someone', 'something', 'your', 'my', 'it', 'a', 'an', 'the', 'one'])

/** 根据英文文本查找知识库单词（优先名词，再动词） */
export function lookupWord(text: string, prefer?: POS): Word | undefined {
  const k = text.toLowerCase().trim()
  for (const cand of [k, ...lemmaCandidates(k)]) {
    const list = textIndex.get(cand)
    if (list?.length) {
      if (prefer) {
        const p = list.find((w) => w.partOfSpeech === prefer)
        if (p) return p
      }
      return list.find((w) => w.partOfSpeech === 'n') || list[0]
    }
  }
  return undefined
}

/** 从任意英文中提取知识库内容词（含多词词条，如 boarding pass） */
export function extractWordIds(text: string, includeFunction = false): string[] {
  const toks = tokenize(text)
  const found: string[] = []
  const used = new Set<number>()
  // 多词词条优先（最多 3 词）
  for (let n = 3; n >= 2; n--) {
    for (let i = 0; i + n <= toks.length; i++) {
      if ([...Array(n).keys()].some((k) => used.has(i + k))) continue
      const list = textIndex.get(toks.slice(i, i + n).join(' '))
      if (list?.length) {
        const w = list[0]
        if (includeFunction || CONTENT_GROUPS.includes(w.group)) found.push(w.id)
        for (let k = 0; k < n; k++) used.add(i + k)
      }
    }
  }
  toks.forEach((t, i) => {
    if (used.has(i) || STOP.has(t)) return
    for (const cand of lemmaCandidates(t)) {
      const list = textIndex.get(cand)
      if (!list) continue
      const content = list.filter((w) => includeFunction || CONTENT_GROUPS.includes(w.group))
      if (content.length) {
        // 词形为 -ing/-ed/-s 时偏向动词
        const verbish = cand !== t && /(ed|ing)$/.test(t)
        const w = (verbish && content.find((x) => x.partOfSpeech === 'v')) || content[0]
        found.push(w.id)
        break
      }
    }
  })
  return [...new Set(found)]
}

// ---------- 核心动词与搭配 ----------

export const coreVerbs: CoreVerb[] = []
export const phrases: Phrase[] = []

{
  let current: CoreVerb | null = null
  for (const line of (phrasesRaw + '\n' + phrasesRaw2).split('\n')) {
    const l = line.trim()
    if (!l || l.startsWith('//')) continue
    if (l.startsWith('@')) {
      const [id, forms, phonetic, meaning, note] = l.slice(1).split('|')
      // 扩充文件里只写 @id：继续给已有动词追加搭配
      const existing = coreVerbs.find((v) => v.id === id)
      if (existing) {
        current = existing
        continue
      }
      current = { id, verb: id, forms, phonetic, meaning, note, phraseIds: [], wordId: wordMap.has(`v-${id}`) ? `v-${id}` : undefined }
      coreVerbs.push(current)
      continue
    }
    if (!current) continue
    const [phrase, meaning, ex, exZh, scenes] = l.split('|')
    let id = slug(phrase)
    if (phrases.some((p) => p.id === id)) id = `${id}-${current.id}`
    phrases.push({
      id,
      phrase,
      meaning,
      verbId: current.id,
      examples: ex ? [{ en: ex, zh: exZh || '' }] : [],
      sceneIds: (scenes || '').split(',').map((s) => s.trim()).filter(Boolean),
      related: [],
      wordIds: [],
    })
    current.phraseIds.push(id)
  }
}

export const verbMap = new Map(coreVerbs.map((v) => [v.id, v]))
export const phraseMap = new Map(phrases.map((p) => [p.id, p]))

/**
 * 在句子中检测搭配：识别动词屈折变化、可替换的限定词、
 * 动词与后续成分之间的少量插入成分（如 give me a discount / call you back / feel much better）
 */
const WILDCARD = new Set(['someone', 'something', 'yourself'])
const DET = new Set(['a', 'an', 'the', 'some', 'my', 'your', 'our', 'his', 'her', 'their', 'this', 'that', 'any'])
const phraseTokens = new Map<string, { forms: Set<string>; rest: string[] }>()
for (const p of phrases) {
  const toks = tokenize(p.phrase)
  phraseTokens.set(p.id, { forms: new Set(verbForms(toks[0])), rest: toks.slice(1) })
}

function tokEq(s: string | undefined, t: string): boolean {
  if (!s) return false
  return s === t || lemmaCandidates(s).includes(t)
}

function matchPhrase(forms: Set<string>, rest: string[], st: string[]): boolean {
  for (let i = 0; i < st.length; i++) {
    if (!forms.has(st[i])) continue
    let j = i + 1
    let ok = true
    for (let k = 0; k < rest.length; k++) {
      const t = rest[k]
      if (DET.has(t)) {
        if (st[j] && DET.has(st[j])) j++
        continue
      }
      if (WILDCARD.has(t)) {
        j++
        continue
      }
      const maxGap = k === 0 || DET.has(rest[k - 1]) ? 3 : 1
      let found = -1
      for (let g = 0; g <= maxGap && j + g < st.length; g++) {
        const cand = st[j + g]
        if (t === 'doing' ? cand.endsWith('ing') : tokEq(cand, t)) {
          found = j + g
          break
        }
      }
      if (found < 0) {
        ok = false
        break
      }
      j = found + 1
    }
    if (ok) return true
  }
  return false
}

export function detectPhraseIds(text: string): string[] {
  const st = tokenize(text)
  const out: string[] = []
  for (const [id, { forms, rest }] of phraseTokens) if (matchPhrase(forms, rest, st)) out.push(id)
  return out
}

// 搭配中包含的单词
for (const p of phrases) {
  p.wordIds = extractWordIds(p.phrase).filter((id) => id !== `v-${p.verbId}` || true)
}

// ---------- 场景与句子 ----------

export const scenes: Scene[] = []
export const sentences: Sentence[] = []
/** 场景原始关键词中未能匹配到知识库的条目（数据校验用） */
export const unresolved: string[] = []

{
  let sc: Scene | null = null
  for (const line of scenesRaw.split('\n')) {
    const l = line.trim()
    if (!l || l.startsWith('//')) continue
    if (l.startsWith('#')) {
      const [id, name, nameEn, icon, description] = l.slice(1).split('|')
      sc = { id, name, nameEn, icon, description, wordIds: [], phraseIds: [], sentenceIds: [], dialogue: [] }
      scenes.push(sc)
      continue
    }
    if (!sc) continue
    const body = l.slice(2).trim()
    if (l.startsWith('w:')) {
      for (const w of body.split(',').map((s) => s.trim()).filter(Boolean)) {
        const found = lookupWord(w)
        if (found) sc.wordIds.push(found.id)
        else unresolved.push(`${sc.id}: word "${w}"`)
      }
    } else if (l.startsWith('p:')) {
      for (const p of body.split(',').map((s) => s.trim()).filter(Boolean)) {
        const found = phrases.find((x) => x.phrase.toLowerCase() === p.toLowerCase())
        if (found) sc.phraseIds.push(found.id)
        else unresolved.push(`${sc.id}: phrase "${p}"`)
      }
    } else if (l.startsWith('s:')) {
      const [english, chinese, alts, diff] = body.split('|')
      const id = `${sc.id}-${sc.sentenceIds.length + 1}`
      sentences.push({
        id,
        english,
        chinese,
        accepted: (alts || '').split(';;').map((s) => s.trim()).filter(Boolean),
        sceneId: sc.id,
        wordIds: extractWordIds(english),
        phraseIds: detectPhraseIds(english),
        difficulty: (Number(diff) || 1) as Sentence['difficulty'],
      })
      sc.sentenceIds.push(id)
    } else if (l.startsWith('d:')) {
      const [speaker, role, en, zh] = body.split('|')
      sc.dialogue.push({ speaker: speaker as 'A' | 'B', role, en, zh })
    }
  }
}

export const sceneMap = new Map(scenes.map((s) => [s.id, s]))
export const sentenceMap = new Map(sentences.map((s) => [s.id, s]))

// 场景 ↔ 单词/搭配 双向补全
for (const sc of scenes) {
  for (const sid of sc.sentenceIds) {
    const s = sentenceMap.get(sid)!
    for (const pid of s.phraseIds) if (!sc.phraseIds.includes(pid)) sc.phraseIds.push(pid)
  }
  for (const p of phrases) if (p.sceneIds.includes(sc.id) && !sc.phraseIds.includes(p.id)) sc.phraseIds.push(p.id)
  for (const pid of sc.phraseIds) {
    const p = phraseMap.get(pid)!
    if (!p.sceneIds.includes(sc.id)) p.sceneIds.push(sc.id)
  }
  for (const wid of sc.wordIds) {
    const w = wordMap.get(wid)!
    if (!w.tags.includes(sc.id)) w.tags.push(sc.id)
  }
}

// 搭配之间的关联：同动词 + 同场景 + 共享单词
for (const p of phrases) {
  const rel = new Set<string>()
  const verb = verbMap.get(p.verbId)!
  for (const id of verb.phraseIds) if (id !== p.id) rel.add(id)
  const shareWord = phrases.filter((o) => o.id !== p.id && o.verbId !== p.verbId && o.wordIds.some((w) => p.wordIds.includes(w) && !w.startsWith('v-')))
  shareWord.slice(0, 4).forEach((o) => rel.add(o.id))
  const shareScene = phrases.filter((o) => o.id !== p.id && o.verbId !== p.verbId && o.sceneIds.some((s) => p.sceneIds.includes(s)))
  shareScene.slice(0, 4).forEach((o) => rel.add(o.id))
  p.related = [...rel]
}

// ---------- 查询辅助 ----------

const phrasesByWordIdx = new Map<string, string[]>()
for (const p of phrases) for (const w of p.wordIds) {
  if (!phrasesByWordIdx.has(w)) phrasesByWordIdx.set(w, [])
  phrasesByWordIdx.get(w)!.push(p.id)
}
const sentencesByWordIdx = new Map<string, string[]>()
for (const s of sentences) for (const w of s.wordIds) {
  if (!sentencesByWordIdx.has(w)) sentencesByWordIdx.set(w, [])
  sentencesByWordIdx.get(w)!.push(s.id)
}

export function phrasesForWord(wordId: string): Phrase[] {
  const ids = new Set(phrasesByWordIdx.get(wordId) || [])
  const w = wordMap.get(wordId)
  if (w?.partOfSpeech === 'v' && verbMap.has(w.word)) verbMap.get(w.word)!.phraseIds.forEach((id) => ids.add(id))
  return [...ids].map((id) => phraseMap.get(id)!).filter(Boolean)
}
export function sentencesForWord(wordId: string): Sentence[] {
  return (sentencesByWordIdx.get(wordId) || []).map((id) => sentenceMap.get(id)!)
}
export function sentencesForPhrase(phraseId: string): Sentence[] {
  return sentences.filter((s) => s.phraseIds.includes(phraseId))
}
export function scenesForWord(wordId: string): Scene[] {
  const w = wordMap.get(wordId)
  if (!w) return []
  return scenes.filter((s) => s.wordIds.includes(wordId) || w.tags.includes(s.id))
}

export function itemLabel(key: string): { title: string; sub: string; route: string } {
  const [type, id] = splitKey(key)
  if (type === 'word') {
    const w = wordMap.get(id)
    return { title: w?.word ?? id, sub: w?.meanings.join('；') ?? '', route: `/word/${id}` }
  }
  if (type === 'phrase') {
    const p = phraseMap.get(id)
    return { title: p?.phrase ?? id, sub: p?.meaning ?? '', route: `/phrase/${id}` }
  }
  const s = sentenceMap.get(id)
  return { title: s?.english ?? id, sub: s?.chinese ?? '', route: s ? `/scene/${s.sceneId}` : '/scenes' }
}

export function splitKey(key: string): [string, string] {
  const i = key.indexOf(':')
  return [key.slice(0, i), key.slice(i + 1)]
}

/** 新词学习顺序：频率高、难度低优先 */
export function learningOrder(group: WordGroup): Word[] {
  return words
    .filter((w) => w.group === group)
    .slice()
    .sort((a, b) => b.frequency - a.frequency || a.level - b.level)
}

export const stats = {
  words: words.length,
  nouns: words.filter((w) => w.group === 'noun').length,
  verbs: words.filter((w) => w.group === 'verb').length,
  adjadv: words.filter((w) => w.group === 'adjadv').length,
  functionWords: words.filter((w) => w.group === 'function').length,
  phrases: phrases.length,
  coreVerbs: coreVerbs.length,
  sentences: sentences.length,
  scenes: scenes.length,
}

/** 是否为知识库中的真实单词（含词形变化），用于区分“拼写错误”与“用错了词” */
export function isKnownToken(token: string): boolean {
  return lemmaCandidates(token).some((c) => textIndex.has(c))
}

/** 单词卡片上的“常见搭配”文本 → 搭配库中对应的搭配 id（没有收录则返回 undefined） */
const phraseByText = new Map(phrases.map((p) => [p.phrase.toLowerCase(), p.id]))
export function phraseIdFor(text: string): string | undefined {
  return phraseByText.get(text.trim().toLowerCase())
}

// ---------- 单词搭配释义 ----------
import col1 from './raw/collocations1'
import col2 from './raw/collocations2'
import col3 from './raw/collocations3'
import col4 from './raw/collocations4'
import col5 from './raw/collocations5'

export interface CollocationGloss {
  text: string
  meaning: string
  example: { en: string; zh: string }
}

/** 单词卡片上未收录进动词搭配库的常见搭配：中文释义 + 例句 */
export const collocationGlosses = new Map<string, CollocationGloss>()
for (const line of (col1 + col2 + col3 + col4 + col5).split('\n')) {
  const l = line.trim()
  if (!l || l.startsWith('//')) continue
  const [text, meaning, en, zh] = l.split('|')
  if (!text || !meaning) continue
  collocationGlosses.set(text.toLowerCase(), { text, meaning, example: { en, zh } })
}

export function collocationGloss(text: string): CollocationGloss | undefined {
  return collocationGlosses.get(text.trim().toLowerCase())
}

// ---------- 单词语义关系：近义 / 反义 / 词族 / 易混 ----------
import relationsRaw from './raw/relations'

export type RelationKind = 'syn' | 'ant' | 'fam' | 'conf'
export const RELATION_LABELS: Record<RelationKind, string> = { syn: '近义', ant: '反义', fam: '同词族', conf: '易混' }
export interface WordRelation {
  kind: RelationKind
  /** 同组的其他单词 id */
  wordIds: string[]
  /** 易混词：区别说明与对比例句 */
  note?: string
  examples?: string[]
}
/** 词 → 它参与的所有关系 */
export const wordRelations = new Map<string, WordRelation[]>()
/** 关系数据中无法在词库中唯一确定的词（数据校验用） */
export const unresolvedRelations: string[] = []
/** 易混词组（按数据文件顺序），用于网络页的快捷入口 */
export const confusableGroups: string[][] = []

/** 精确查词：word 或 word/词性；同一拼写有多个词性时必须标注词性 */
function resolveRelWord(token: string): Word | undefined {
  const [text, pos] = token.trim().split('/')
  const list = words.filter((w) => w.word.toLowerCase() === text.toLowerCase() && (!pos || w.partOfSpeech === pos))
  return list.length === 1 ? list[0] : undefined
}

for (const line of relationsRaw.split('\n')) {
  const l = line.trim()
  if (!l || l.startsWith('//')) continue
  const [kind, list, note, ex] = l.split('|') as [RelationKind, string, string?, string?]
  if (!(kind in RELATION_LABELS)) continue
  const ids: string[] = []
  for (const t of list.split(',')) {
    const w = resolveRelWord(t)
    if (w) ids.push(w.id)
    else unresolvedRelations.push(`${kind}: ${t}`)
  }
  if (kind === 'conf' && ids.length > 1) confusableGroups.push(ids)
  for (const id of ids) {
    const others = ids.filter((x) => x !== id)
    if (!others.length) continue
    const arr = wordRelations.get(id) || []
    arr.push({ kind, wordIds: others, note, examples: ex ? ex.split(' / ').map((s) => s.trim()) : undefined })
    wordRelations.set(id, arr)
  }
}

/** 两个单词之间的语义关系（没有则返回 undefined） */
export function relationBetween(a: string, b: string): RelationKind | undefined {
  return wordRelations.get(a)?.find((r) => r.wordIds.includes(b))?.kind
}
