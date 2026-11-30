// 文本处理工具：规范化、分词、词形还原、编辑距离

const CONTRACTIONS: [RegExp, string][] = [
  [/\bwon't\b/g, 'will not'],
  [/\bcan't\b/g, 'cannot'],
  [/\bshan't\b/g, 'shall not'],
  [/\blet's\b/g, 'let us'],
  [/\b(\w+)n't\b/g, '$1 not'],
  [/\bi'm\b/g, 'i am'],
  [/\b(\w+)'re\b/g, '$1 are'],
  [/\b(\w+)'ve\b/g, '$1 have'],
  [/\b(\w+)'ll\b/g, '$1 will'],
  [/\b(\w+)'d\b/g, '$1 would'],
  [/\b(it|that|what|there|here|who|where|how|he|she)'s\b/g, '$1 is'],
]

/** 统一引号、大小写、缩写和标点，便于比较 */
export function normalize(input: string): string {
  let s = input
    .toLowerCase()
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\bok\b|\bokay\b/g, 'ok')
  for (const [re, rep] of CONTRACTIONS) s = s.replace(re, rep)
  s = s
    .replace(/\bcan not\b/g, 'cannot')
    .replace(/\bwi-?fi\b/g, 'wifi')
    .replace(/\b(\d+)\s*(am|pm)\b/g, '$1$2')
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/(^|\s)-+|-+(\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return s
}

export function tokenize(input: string): string[] {
  const n = normalize(input)
  return n ? n.split(' ') : []
}

/** 展示用分词：保留原始大小写和标点附着 */
export function displayTokens(sentence: string): string[] {
  return sentence.trim().split(/\s+/)
}

export function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[b.length]
}

/** 常见不规则动词：原形 → 其他形式 */
export const IRREGULAR: Record<string, string[]> = {
  be: ['am', 'is', 'are', 'was', 'were', 'been', 'being'],
  have: ['has', 'had', 'having'],
  do: ['does', 'did', 'done', 'doing'],
  go: ['goes', 'went', 'gone', 'going'],
  get: ['got', 'gotten', 'getting'],
  take: ['took', 'taken'],
  make: ['made'],
  come: ['came'],
  give: ['gave', 'given'],
  keep: ['kept'],
  put: ['putting'],
  bring: ['brought'],
  leave: ['left'],
  find: ['found'],
  know: ['knew', 'known'],
  think: ['thought'],
  feel: ['felt'],
  say: ['said'],
  tell: ['told'],
  speak: ['spoke', 'spoken'],
  see: ['saw', 'seen'],
  hear: ['heard'],
  become: ['became'],
  begin: ['began', 'begun', 'beginning'],
  run: ['ran', 'running'],
  sit: ['sat', 'sitting'],
  stand: ['stood'],
  buy: ['bought'],
  pay: ['paid'],
  sell: ['sold'],
  spend: ['spent'],
  send: ['sent'],
  eat: ['ate', 'eaten'],
  drink: ['drank', 'drunk'],
  sleep: ['slept'],
  wake: ['woke', 'woken'],
  drive: ['drove', 'driven'],
  ride: ['rode', 'ridden'],
  fly: ['flew', 'flown', 'flies'],
  meet: ['met'],
  lose: ['lost'],
  win: ['won', 'winning'],
  hold: ['held'],
  break: ['broke', 'broken'],
  wear: ['wore', 'worn'],
  read: ['read'],
  write: ['wrote', 'written', 'writing'],
  choose: ['chose', 'chosen'],
  forget: ['forgot', 'forgotten'],
  understand: ['understood'],
  teach: ['taught'],
  catch: ['caught'],
  cut: ['cutting'],
  fall: ['fell', 'fallen'],
  grow: ['grew', 'grown'],
  hurt: ['hurt'],
  lead: ['led'],
  lend: ['lent'],
  build: ['built'],
  lie: ['lay', 'lain', 'lying'],
  set: ['setting'],
  shut: ['shutting'],
  steal: ['stole', 'stolen'],
  swim: ['swam', 'swum', 'swimming'],
  throw: ['threw', 'thrown'],
  sing: ['sang', 'sung'],
  shake: ['shook', 'shaken'],
  hang: ['hung'],
  hit: ['hitting'],
  draw: ['drew', 'drawn'],
  fight: ['fought'],
  mean: ['meant'],
  learn: ['learnt'],
  rise: ['rose', 'risen'],
}

/** 生成动词的所有常见形式 */
export function verbForms(base: string): string[] {
  const forms = new Set<string>([base, ...(IRREGULAR[base] || [])])
  const irregularPast = !!IRREGULAR[base]?.length
  // 三单
  if (/(s|sh|ch|x|z|o)$/.test(base)) forms.add(base + 'es')
  else if (/[^aeiou]y$/.test(base)) forms.add(base.slice(0, -1) + 'ies')
  else forms.add(base + 's')
  // -ing
  if (/ie$/.test(base)) forms.add(base.slice(0, -2) + 'ying')
  else if (/[^e]e$/.test(base)) forms.add(base.slice(0, -1) + 'ing')
  else forms.add(base + 'ing')
  // -ed（不规则动词也加，避免遗漏，如 learned）
  if (!irregularPast || base === 'learn') {
    if (/e$/.test(base)) forms.add(base + 'd')
    else if (/[^aeiou]y$/.test(base)) forms.add(base.slice(0, -1) + 'ied')
    else if (/^[^aeiou]*[aeiou][bdgmnpt]$/.test(base)) forms.add(base + base.slice(-1) + 'ed')
    else forms.add(base + 'ed')
  }
  if (/^[^aeiou]*[aeiou][bdgmnpt]$/.test(base)) forms.add(base + base.slice(-1) + 'ing')
  return [...forms]
}

/** 词形还原候选：返回可能的原形 */
export function lemmaCandidates(token: string): string[] {
  const t = token.toLowerCase()
  const out = new Set<string>([t])
  for (const [base, forms] of Object.entries(IRREGULAR)) if (forms.includes(t)) out.add(base)
  if (t.endsWith('ies')) out.add(t.slice(0, -3) + 'y')
  if (t.endsWith('es')) out.add(t.slice(0, -2))
  if (t.endsWith('s') && !t.endsWith('ss')) out.add(t.slice(0, -1))
  if (t.endsWith('ied')) out.add(t.slice(0, -3) + 'y')
  if (t.endsWith('ed')) {
    out.add(t.slice(0, -2))
    out.add(t.slice(0, -1))
    if (/(.)\1ed$/.test(t)) out.add(t.slice(0, -3))
  }
  if (t.endsWith('ing')) {
    out.add(t.slice(0, -3))
    out.add(t.slice(0, -3) + 'e')
    if (/(.)\1ing$/.test(t)) out.add(t.slice(0, -4))
  }
  if (t === 'children') out.add('child')
  if (t === 'people') out.add('person')
  if (t === 'men') out.add('man')
  if (t === 'women') out.add('woman')
  if (t === 'teeth') out.add('tooth')
  if (t === 'feet') out.add('foot')
  return [...out]
}

export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 基于字符串种子的确定性随机数（保证同一天生成同一份计划） */
export function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}
