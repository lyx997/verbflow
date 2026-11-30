// 主动表达练习生成：翻译、排序、动词填空、场景补全、中文回忆
import type { Exercise, Phrase, Sentence } from '../types'
import { coreVerbs, detectPhraseIds, phraseMap, sceneMap, verbMap, wordMap } from '../data'
import { IRREGULAR, normalize, shuffle, tokenize, verbForms } from '../utils/text'

type Rand = () => number

export function translateExercise(s: Sentence): Exercise {
  const scene = sceneMap.get(s.sceneId)
  return {
    id: `tr:${s.id}`,
    kind: 'translate',
    prompt: s.chinese,
    context: scene ? `${scene.icon} ${scene.name}` : undefined,
    answers: [s.english, ...s.accepted],
    itemType: 'sentence',
    itemId: s.id,
    verbId: s.phraseIds.map((p) => phraseMap.get(p)?.verbId).find(Boolean),
  }
}

export function phraseTranslateExercise(p: Phrase): Exercise {
  const ex = p.examples[0]
  return {
    id: `ptr:${p.id}`,
    kind: 'translate',
    prompt: ex.zh,
    context: `提示搭配：${p.phrase}`,
    answers: [ex.en],
    itemType: 'phrase',
    itemId: p.id,
    verbId: p.verbId,
  }
}

export function orderExercise(s: Sentence, rand: Rand): Exercise | null {
  const toks = s.english.replace(/[.?!]+$/, '').split(/\s+/)
  if (toks.length < 3 || toks.length > 12) return null
  let shuffled = shuffle(toks, rand)
  for (let i = 0; i < 5 && shuffled.join(' ') === toks.join(' '); i++) shuffled = shuffle(toks, rand)
  return {
    id: `or:${s.id}`,
    kind: 'order',
    prompt: s.chinese,
    context: sceneMap.get(s.sceneId)?.name,
    tokens: shuffled,
    answers: [s.english, ...s.accepted],
    itemType: 'sentence',
    itemId: s.id,
  }
}

/** 判断词形类别，以便为干扰项生成同类形式 */
function formCategory(token: string, base: string): 'base' | 's' | 'ing' | 'past' | 'pp' {
  if (token === base) return 'base'
  if (token.endsWith('ing')) return 'ing'
  const irr = IRREGULAR[base] || []
  if (base === 'be') return token === 'been' ? 'pp' : ['was', 'were'].includes(token) ? 'past' : 's'
  if (irr.length >= 2 && token === irr[1] && /(en|n|ne)$/.test(token)) return 'pp'
  if (irr.includes(token) && !/(s|es)$/.test(token)) return 'past'
  if (token.endsWith('ed')) return 'past'
  return 's'
}

function formOf(base: string, cat: ReturnType<typeof formCategory>): string {
  const forms = verbForms(base)
  const irr = IRREGULAR[base] || []
  const special: Record<string, Partial<Record<typeof cat, string>>> = {
    be: { base: 'be', s: 'is', past: 'was', pp: 'been', ing: 'being' },
    go: { pp: 'gone' },
    come: { pp: 'come' },
    get: { pp: 'got' },
  }
  if (special[base]?.[cat]) return special[base][cat]!
  switch (cat) {
    case 'base': return base
    case 'ing': return forms.find((f) => f.endsWith('ing') && f !== base) || base + 'ing'
    case 's': return base === 'have' ? 'has' : base === 'be' ? 'is' : forms.find((f) => /s$/.test(f) && f !== base) || base + 's'
    case 'past': return irr.find((f) => !/(ing|s)$/.test(f) || f === 'was') || forms.find((f) => f.endsWith('ed')) || base + 'ed'
    case 'pp': return irr.find((f) => /(en|n|ne|t|d)$/.test(f) && !f.endsWith('ing')) || forms.find((f) => f.endsWith('ed')) || base + 'ed'
  }
}

/** 动词填空：从含核心动词搭配的句子里挖掉动词 */
export function fillVerbExercise(text: { en: string; zh: string }, phrase: Phrase, rand: Rand, item: { type: Exercise['itemType']; id: string }): Exercise | null {
  const verb = verbMap.get(phrase.verbId)
  if (!verb) return null
  const forms = new Set(verbForms(verb.id))
  const display = text.en.split(/\s+/)
  const idx = display.findIndex((t) => {
    const n = normalize(t).split(' ')[0]
    return forms.has(n)
  })
  if (idx < 0) return null
  const raw = display[idx]
  const lead = raw.match(/^[^A-Za-z]*/)![0]
  const core = raw.slice(lead.length).replace(/[^A-Za-z'].*$/, '')
  const trail = raw.slice(lead.length + core.length)
  if (core.includes("'")) return null // 缩写形式不适合作为填空
  const cat = formCategory(core.toLowerCase(), verb.id)
  // 干扰项：其他核心动词的同类词形；若替换后恰好构成该动词的已知搭配（也是正确说法），则排除
  const restText = display.slice(idx + 1).join(' ')
  const distract: string[] = []
  for (const v of shuffle(coreVerbs.filter((x) => x.id !== verb.id && x.id !== 'be' && x.id !== 'need' && x.id !== 'want'), rand)) {
    if (distract.length >= 3) break
    const form = formOf(v.id, cat)
    if (!form || distract.includes(form) || form === core.toLowerCase()) continue
    if (detectPhraseIds(form + ' ' + restText).some((pid) => phraseMap.get(pid)?.verbId === v.id)) continue
    distract.push(form)
  }
  const isCap = /^[A-Z]/.test(core)
  const cap = (s: string) => (isCap ? s[0].toUpperCase() + s.slice(1) : s)
  const answer = cap(core.toLowerCase() === core ? core : core)
  const options = shuffle([answer, ...distract.map(cap)].filter((v, i, a) => a.indexOf(v) === i), rand)
  const cloze = [...display.slice(0, idx), `${lead}___${trail}`, ...display.slice(idx + 1)].join(' ')
  return {
    id: `fv:${item.type}:${item.id}`,
    kind: 'fill',
    prompt: text.zh,
    cloze,
    options,
    answers: [answer],
    itemType: item.type,
    itemId: item.id,
    verbId: verb.id,
    focus: 'verb',
  }
}

const PREP_SET = ['in', 'on', 'at', 'to', 'for', 'with', 'by', 'from', 'about', 'of']

/** 介词填空：专项训练 in / on / at 等 */
export function fillPrepExercise(text: { en: string; zh: string }, rand: Rand, item: { type: Exercise['itemType']; id: string }): Exercise | null {
  const display = text.en.split(/\s+/)
  const cands = display.map((t, i) => [t.toLowerCase().replace(/[^a-z]/g, ''), i] as const).filter(([t]) => PREP_SET.includes(t))
  if (!cands.length) return null
  // 优先 in/on/at
  const pick = cands.find(([t]) => ['in', 'on', 'at'].includes(t)) || cands[0]
  const [answer, idx] = pick
  const trail = display[idx].replace(/^[A-Za-z]+/, '')
  const base = ['in', 'on', 'at'].includes(answer) ? ['in', 'on', 'at', 'to'] : [answer, ...shuffle(PREP_SET.filter((p) => p !== answer), rand).slice(0, 3)]
  const options = shuffle([...new Set([answer, ...base])].slice(0, 4), rand)
  const cloze = [...display.slice(0, idx), `___${trail}`, ...display.slice(idx + 1)].join(' ')
  return {
    id: `fp:${item.type}:${item.id}`,
    kind: 'fill',
    prompt: text.zh,
    cloze,
    options,
    answers: [answer],
    itemType: item.type,
    itemId: item.id,
    focus: 'preposition',
  }
}

/** 场景补全：挖掉场景关键词，给出首字母提示，用户输入 */
export function completeExercise(s: Sentence, rand: Rand): Exercise | null {
  const scene = sceneMap.get(s.sceneId)
  if (!scene) return null
  const display = s.english.split(/\s+/)
  const keyWords = new Set(scene.wordIds.map((id) => wordMap.get(id)!.word.toLowerCase()))
  const cands = display
    .map((t, i) => [t.replace(/[^A-Za-z-]/g, ''), i] as const)
    .filter(([t]) => t.length >= 3 && (keyWords.has(t.toLowerCase()) || s.wordIds.some((id) => wordMap.get(id)?.word.toLowerCase() === t.toLowerCase())))
  if (!cands.length) return null
  const [word, idx] = cands.find(([t]) => keyWords.has(t.toLowerCase())) || cands[Math.floor(rand() * cands.length)]
  const raw = display[idx]
  const cloze = [...display.slice(0, idx), raw.replace(word, `${word[0]}${'_'.repeat(Math.max(2, word.length - 1))}`), ...display.slice(idx + 1)].join(' ')
  return {
    id: `co:${s.id}`,
    kind: 'complete',
    prompt: s.chinese,
    context: `${scene.icon} ${scene.name}`,
    cloze,
    answers: [word],
    itemType: 'sentence',
    itemId: s.id,
  }
}

/** 中文 → 英文搭配回忆 */
/**
 * 两个中文释义是否表达同一个意思：有任一义项相同。
 * 比较前去掉括号说明和“一下/一看/一会儿/一点”等成分，所以“看一看”与“看一下（…）”算同义，
 * 但“付款”与“收款”、“打电话”与“打电话请病假”不算。
 */
export function meaningsOverlap(a: string, b: string): boolean {
  const seg = (s: string) =>
    s.split(/[；;，,]/).map((x) => x.replace(/[（(].*?[)）]/g, '').replace(/一下|一看|一会儿|一点/g, '').trim()).filter(Boolean)
  const A = seg(a)
  const B = seg(b)
  return A.some((x) => B.includes(x))
}

export function recallPhraseExercise(p: Phrase): Exercise {
  // 意思相同的其他搭配也算对（如“看一下”：take a look / have a look），不同但正确的说法不判错
  const same = [...phraseMap.values()].filter((x) => x.id !== p.id && meaningsOverlap(x.meaning, p.meaning)).map((x) => x.phrase)
  return {
    id: `rp:${p.id}`,
    kind: 'recall',
    prompt: p.meaning,
    context: `核心动词：${p.verbId.toUpperCase()}`,
    answers: [p.phrase, ...same],
    itemType: 'phrase',
    itemId: p.id,
    verbId: p.verbId,
    focus: 'collocation',
  }
}

/** 听写：只播放英文，听完写下来；中文翻译作为提示 */
export function dictationExercise(text: { en: string; zh: string }, item: { type: Exercise['itemType']; id: string }): Exercise {
  return {
    id: `dt:${item.type}:${item.id}`,
    kind: 'dictation',
    prompt: text.zh,
    speak: text.en,
    answers: [text.en],
    itemType: item.type,
    itemId: item.id,
    focus: 'listening',
  }
}

/** 中文 → 英文单词回忆（拼写专项） */
export function recallWordExercise(wordId: string): Exercise | null {
  const w = wordMap.get(wordId)
  if (!w) return null
  return {
    id: `rw:${w.id}`,
    kind: 'recall',
    prompt: w.meanings.join('；'),
    context: `${w.phonetic ? '/' + w.phonetic + '/' : ''}`,
    answers: [w.word],
    itemType: 'word',
    itemId: w.id,
    focus: 'spelling',
  }
}

export function tokensOf(s: string) {
  return tokenize(s)
}
