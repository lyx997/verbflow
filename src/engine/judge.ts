// 规则判题：标准答案 + 可接受答案 + 词级对齐分析
// 不因表达方式与标准答案不同就判错：同义替换、礼貌程度不同、缩写形式均视为可接受
import type { ErrorCategory } from '../types'
import { lemmaCandidates, levenshtein, normalize, tokenize, verbForms } from '../utils/text'
import { isKnownToken, lookupWord } from '../data'

export type Verdict = 'correct' | 'acceptable' | 'wrong'

export interface DiffToken {
  text: string
  status: 'ok' | 'typo' | 'wrong' | 'extra' | 'missing' | 'synonym'
  expected?: string
}

export interface JudgeResult {
  verdict: Verdict
  score: number // 0..1
  best: string // 最接近的参考答案（原始写法）
  categories: ErrorCategory[]
  notes: string[]
  diff: DiffToken[]
  alternatives: string[]
}

const ARTICLES = new Set(['a', 'an', 'the'])
const PREPOSITIONS = new Set([
  'in', 'on', 'at', 'to', 'from', 'for', 'with', 'without', 'of', 'by', 'about', 'after', 'before', 'during', 'until',
  'since', 'between', 'under', 'over', 'into', 'through', 'across', 'along', 'around', 'near', 'behind', 'per', 'off', 'up', 'out', 'down', 'back',
])
const FILLERS = new Set(['please', 'just', 'really', 'hi', 'hello', 'ok', 'so', 'well', 'um', 'actually'])

/** 可互换的同义词（语境中基本等价） */
const SYNONYM_GROUPS = [
  ['can', 'could', 'may'],
  ['photo', 'picture', 'photos', 'pictures'],
  ['bill', 'check'],
  ['luggage', 'baggage', 'bags'],
  ['big', 'large'],
  ['shop', 'store'],
  ['movie', 'film'],
  ['holiday', 'vacation'],
  ['get', 'have'],
  ['need', 'have to'],
  ['want', 'would like'],
  ['nearby', 'near here'],
  ['subway', 'metro', 'underground'],
  ['restroom', 'bathroom', 'toilet'],
  ['reservation', 'booking'],
  ['reserve', 'book'],
  ['fall', 'autumn'],
  ['cell phone', 'phone', 'mobile'],
]
const SYN = new Map<string, Set<string>>()
for (const g of SYNONYM_GROUPS) for (const w of g) {
  if (!SYN.has(w)) SYN.set(w, new Set())
  g.forEach((x) => SYN.get(w)!.add(x))
}

function isSynonym(a: string, b: string) {
  return SYN.get(a)?.has(b) ?? false
}

function isTypo(a: string, b: string) {
  if (a === b) return false
  const d = levenshtein(a, b)
  const len = Math.max(a.length, b.length)
  if (len <= 3) return false
  return d <= (len <= 5 ? 1 : 2)
}

function sameLemma(a: string, b: string) {
  if (a === b) return true
  const la = lemmaCandidates(a)
  const lb = lemmaCandidates(b)
  if (la.some((x) => lb.includes(x))) return true
  return la.some((x) => verbForms(x).includes(b)) || lb.some((x) => verbForms(x).includes(a))
}

type Op = { op: 'match' | 'sub' | 'del' | 'ins'; a?: string; b?: string; cost: number; kind?: DiffToken['status'] }

/** 词级编辑距离对齐（a = 用户输入，b = 参考答案） */
function align(a: string[], b: string[]): { cost: number; ops: Op[] } {
  const n = a.length
  const m = b.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  const bt: (Op | null)[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null))
  const insCost = (t: string) => (ARTICLES.has(t) ? 0.35 : FILLERS.has(t) ? 0.15 : 1)
  for (let i = 1; i <= n; i++) {
    dp[i][0] = dp[i - 1][0] + insCost(a[i - 1])
    bt[i][0] = { op: 'ins', a: a[i - 1], cost: insCost(a[i - 1]) }
  }
  for (let j = 1; j <= m; j++) {
    dp[0][j] = dp[0][j - 1] + insCost(b[j - 1])
    bt[0][j] = { op: 'del', b: b[j - 1], cost: insCost(b[j - 1]) }
  }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const x = a[i - 1]
      const y = b[j - 1]
      let sub: Op
      if (x === y) sub = { op: 'match', a: x, b: y, cost: 0, kind: 'ok' }
      else if (isSynonym(x, y)) sub = { op: 'sub', a: x, b: y, cost: 0.05, kind: 'synonym' }
      else if (isTypo(x, y) && !sameLemma(x, y) && !isKnownToken(x)) sub = { op: 'sub', a: x, b: y, cost: 0.3, kind: 'typo' }
      else if (sameLemma(x, y)) sub = { op: 'sub', a: x, b: y, cost: 0.7, kind: 'wrong' }
      else sub = { op: 'sub', a: x, b: y, cost: 1, kind: 'wrong' }
      const options: [number, Op][] = [
        [dp[i - 1][j - 1] + sub.cost, sub],
        [dp[i - 1][j] + insCost(x), { op: 'ins', a: x, cost: insCost(x) }],
        [dp[i][j - 1] + insCost(y), { op: 'del', b: y, cost: insCost(y) }],
      ]
      options.sort((p, q) => p[0] - q[0])
      dp[i][j] = options[0][0]
      bt[i][j] = options[0][1]
    }
  }
  const ops: Op[] = []
  let i = n
  let j = m
  while (i > 0 || j > 0) {
    const o = bt[i][j]!
    ops.unshift(o)
    if (o.op === 'match' || o.op === 'sub') {
      i--
      j--
    } else if (o.op === 'ins') i--
    else j--
  }
  return { cost: dp[n][m], ops }
}

function sortedKey(t: string[]) {
  return t.slice().sort().join(' ')
}

/** 宽松比较用：去掉礼貌填充词 */
function stripFillers(t: string[]) {
  return t.filter((x) => x !== 'please')
}

export function judge(input: string, answers: string[], opts: { phraseText?: string } = {}): JudgeResult {
  const userTok = stripFillers(normalize(input).split(' ').filter(Boolean))
  const refs = answers.map((a) => ({ raw: a, tok: stripFillers(normalize(a).split(' ').filter(Boolean)) }))
  const alternatives = answers.slice(1, 4)

  if (!userTok.length) {
    return { verdict: 'wrong', score: 0, best: answers[0], categories: ['missing'], notes: ['还没有输入答案。'], diff: [], alternatives }
  }

  // 1. 完全一致（忽略大小写、标点、缩写差异）
  const exact = refs.find((r) => r.tok.join(' ') === userTok.join(' '))
  if (exact) {
    const notes: string[] = []
    if (exact !== refs[0]) notes.push(`你的表达完全正确。参考表达：${answers[0]}`)
    return {
      verdict: 'correct', score: 1, best: exact.raw, categories: [], notes,
      diff: userTok.map((t) => ({ text: t, status: 'ok' })), alternatives: answers.filter((a) => a !== exact.raw).slice(0, 3),
    }
  }

  // 2. 找到对齐代价最小的参考答案
  let bestRef = refs[0]
  let bestAlign = align(userTok, refs[0].tok)
  for (const r of refs.slice(1)) {
    const al = align(userTok, r.tok)
    if (al.cost < bestAlign.cost) {
      bestAlign = al
      bestRef = r
    }
  }
  const len = Math.max(bestRef.tok.length, 1)
  const score = Math.max(0, 1 - bestAlign.cost / len)

  // 3. 错误分类
  const categories = new Set<ErrorCategory>()
  const notes: string[] = []
  const phraseToks = opts.phraseText ? normalize(opts.phraseText).split(' ') : []
  let onlyMinor = true

  // 词序：词完全相同但顺序不同
  if (sortedKey(userTok) === sortedKey(bestRef.tok)) {
    categories.add('order')
    notes.push('用词都对，但词序不对。英语通常是“主语 + 动词 + 宾语 + 地点 + 时间”。')
    onlyMinor = false
  }

  for (const o of bestAlign.ops) {
    if (o.op === 'match') continue
    if (o.kind === 'synonym') {
      notes.push(`“${o.a}” 与 “${o.b}” 在这里都可以。`)
      continue
    }
    if (o.op === 'sub' && o.kind === 'typo') {
      categories.add('spelling')
      notes.push(`拼写：${o.a} → ${o.b}`)
      continue
    }
    if ((o.op === 'del' || o.op === 'ins') && ARTICLES.has((o.b || o.a)!)) {
      categories.add('article')
      notes.push(o.op === 'del' ? `冠词：这里需要 “${o.b}”` : `冠词：这里不需要 “${o.a}”`)
      continue
    }
    if ((o.op === 'ins' || o.op === 'del') && FILLERS.has((o.a || o.b)!)) continue
    onlyMinor = false
    const exp = o.b
    const got = o.a
    if (o.op === 'sub' && exp && got) {
      if (PREPOSITIONS.has(exp) && PREPOSITIONS.has(got)) {
        categories.add('preposition')
        notes.push(`介词：${got} → ${exp}`)
      } else if (sameLemma(got, exp)) {
        categories.add('tense')
        notes.push(`词形/时态：${got} → ${exp}`)
      } else if (phraseToks.includes(exp)) {
        categories.add('collocation')
        notes.push(`固定搭配：应为 “${opts.phraseText}”，这里用 “${exp}” 而不是 “${got}”`)
      } else {
        const w = lookupWord(exp)
        if (w?.partOfSpeech === 'v' || w?.partOfSpeech === 'aux') {
          categories.add('verb')
          notes.push(`动词：${got} → ${exp}`)
        } else if (w?.partOfSpeech === 'n') {
          categories.add('noun')
          notes.push(`名词：${got} → ${exp}`)
        } else {
          notes.push(`用词：${got} → ${exp}`)
        }
      }
    } else if (o.op === 'del' && exp) {
      if (PREPOSITIONS.has(exp)) {
        categories.add('preposition')
        notes.push(`介词：缺少 “${exp}”`)
      } else if (phraseToks.includes(exp)) {
        categories.add('collocation')
        notes.push(`固定搭配：缺少 “${exp}”（${opts.phraseText}）`)
      } else {
        categories.add('missing')
        notes.push(`缺少：“${exp}”`)
      }
    } else if (o.op === 'ins' && got) {
      if (PREPOSITIONS.has(got)) {
        categories.add('preposition')
        notes.push(`介词：这里不需要 “${got}”`)
      } else notes.push(`多余：“${got}”`)
    }
  }

  // 4. 判定：只有拼写/冠词/同义词等轻微差异 → 可接受
  let verdict: Verdict
  if (onlyMinor && score >= 0.6) verdict = categories.size ? 'acceptable' : 'correct'
  else verdict = 'wrong'
  if (verdict === 'correct' && bestRef !== refs[0]) notes.unshift(`表达正确。参考表达：${answers[0]}`)
  if (verdict === 'acceptable') notes.unshift('意思表达到位，注意以下细节：')
  if (verdict === 'wrong' && bestRef.raw !== answers[0]) notes.push(`最接近你的表达：${bestRef.raw}`)

  const diff: DiffToken[] = []
  for (const o of bestAlign.ops) {
    if (o.op === 'match') diff.push({ text: o.a!, status: 'ok' })
    else if (o.op === 'sub') diff.push({ text: o.a!, status: o.kind!, expected: o.b })
    else if (o.op === 'ins') diff.push({ text: o.a!, status: 'extra' })
    else diff.push({ text: o.b!, status: 'missing' })
  }

  return { verdict, score, best: bestRef.raw, categories: [...categories], notes, diff, alternatives: answers.filter((a) => a !== bestRef.raw).slice(0, 3) }
}

/** 选择题判定（填空选动词/介词） */
export function judgeChoice(choice: string, answer: string, focus: ErrorCategory = 'verb'): JudgeResult {
  const plain = (x: string) => x.trim().toLowerCase().replace(/[.?!。？！]+$/, '')
  const ok = /[a-z]/i.test(answer) ? normalize(choice) === normalize(answer) : plain(choice) === plain(answer)
  return {
    verdict: ok ? 'correct' : 'wrong',
    score: ok ? 1 : 0,
    best: answer,
    categories: ok ? [] : [focus],
    notes: ok ? [] : [`正确答案是 “${answer}”，不是 “${choice}”`],
    diff: [],
    alternatives: [],
  }
}

export const CATEGORY_LABELS: Record<ErrorCategory, string> = {
  noun: '单词记忆',
  verb: '动词使用',
  preposition: '介词使用',
  tense: '时态/词形',
  order: '词序',
  collocation: '固定搭配',
  spelling: '拼写',
  article: '冠词',
  missing: '表达不完整',
  listening: '听力',
}

// ---------------- 听写判题 ----------------
// 只认原句（听到什么写什么，同义词不算），缩写与展开等价（I'm = I am），数字与英文数字等价，
// 忽略大小写和标点。逐词对齐后标出：漏听、听错、拼写小错、多写。
const NUM_WORDS: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
  eleven: '11', twelve: '12', fifteen: '15', twenty: '20', thirty: '30', fifty: '50', hundred: '100',
}
const numKey = (w: string) => NUM_WORDS[w] ?? w

export function judgeDictation(input: string, answer: string): JudgeResult {
  const exp = tokenize(answer)
  const got = tokenize(input)
  const expRaw = answer
  const same = (a: string, b: string) => numKey(a) === numKey(b)
  // 写成了另一个真实存在的词（here / there）是听错，不是拼写错误
  const typoOk = (a: string, b: string) => {
    if (isKnownToken(a)) return false
    const d = levenshtein(a, b)
    return a.length >= 4 && b.length >= 4 && d <= (b.length >= 8 ? 2 : 1)
  }
  // 编辑距离对齐：匹配 0，拼写小错 0.6，替换 1，增删 1
  const n = got.length
  const m = exp.length
  const dp: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      const c = same(got[i - 1], exp[j - 1]) ? 0 : typoOk(got[i - 1], exp[j - 1]) ? 0.6 : 1
      dp[i][j] = Math.min(dp[i - 1][j - 1] + c, dp[i - 1][j] + 1, dp[i][j - 1] + 1)
    }
  const diff: DiffToken[] = []
  let i = n
  let j = m
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const a = got[i - 1]
      const b = exp[j - 1]
      const c = same(a, b) ? 0 : typoOk(a, b) ? 0.6 : 1
      if (Math.abs(dp[i][j] - (dp[i - 1][j - 1] + c)) < 1e-9) {
        diff.unshift(c === 0 ? { text: a, status: 'ok' } : { text: a, status: c < 1 ? 'typo' : 'wrong', expected: b })
        i--
        j--
        continue
      }
    }
    if (j > 0 && (i === 0 || Math.abs(dp[i][j] - (dp[i][j - 1] + 1)) < 1e-9)) {
      diff.unshift({ text: exp[j - 1], status: 'missing' })
      j--
    } else {
      diff.unshift({ text: got[i - 1], status: 'extra' })
      i--
    }
  }
  const count = (s: DiffToken['status']) => diff.filter((d) => d.status === s).length
  const typos = count('typo')
  const wrong = count('wrong')
  const missing = count('missing')
  const extra = count('extra')
  const okCount = count('ok')
  const verdict: Verdict = !typos && !wrong && !missing && !extra ? 'correct' : !wrong && !missing && !extra && typos <= 2 ? 'acceptable' : 'wrong'
  const categories: ErrorCategory[] = []
  if (wrong || missing || extra) categories.push('listening')
  if (typos) categories.push('spelling')
  const notes: string[] = []
  if (missing) notes.push(`漏听了 ${missing} 个词：${diff.filter((d) => d.status === 'missing').map((d) => d.text).join('、')}`)
  for (const d of diff.filter((x) => x.status === 'wrong').slice(0, 3)) notes.push(`听成了 ${d.text} → 应为 ${d.expected}`)
  for (const d of diff.filter((x) => x.status === 'typo').slice(0, 3)) notes.push(`拼写：${d.text} → ${d.expected}`)
  if (extra) notes.push(`多写了：${diff.filter((d) => d.status === 'extra').map((d) => d.text).join('、')}`)
  if (verdict === 'correct') notes.push('全部听对了！')
  return { verdict, score: m ? okCount / m : 0, best: expRaw, categories, notes, diff, alternatives: [] }
}
