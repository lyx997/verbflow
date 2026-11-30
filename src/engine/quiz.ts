// 阶段小测验：学完卡片后立即检验是否真的记住
// 题型按用户对卡片的自评决定，自评越高，题目越要求主动输出：
//   不熟/忘记 → 看英文选中文（认得吗）
//   认识      → 看中文选英文（分得清吗）
//   很熟      → 看中文写英文（写得出吗）
import type { Exercise, LearningRecord } from '../types'
import { phraseMap, verbMap, wordMap, words } from '../data'
import { fillVerbExercise, meaningsOverlap, recallPhraseExercise, recallWordExercise } from './exercises'
import { shuffle } from '../utils/text'

type Rand = () => number
type Claim = 'weak' | 'known' | 'strong'

/** 根据记录推断用户自评：刚评过“很熟”的条目等级会跳到 ≥3 */
export function claimOf(rec?: LearningRecord): Claim {
  if (!rec || rec.masteryLevel <= 1) return 'weak'
  if (rec.masteryLevel >= 3) return 'strong'
  return 'known'
}

function meaningText(id: string) {
  return wordMap.get(id)!.meanings.slice(0, 2).join('；')
}

/** 干扰项：同词性、意思不重叠，优先同一主题 */
function wordDistractors(id: string, n: number, rand: Rand, show: (id: string) => string): string[] {
  const w = wordMap.get(id)!
  const firstMeanings = new Set(w.meanings)
  const pool = words.filter(
    (x) => x.id !== id && x.group === w.group && x.word.toLowerCase() !== w.word.toLowerCase() && !x.meanings.some((m) => firstMeanings.has(m)),
  )
  const sameTag = pool.filter((x) => x.tags.some((t) => w.tags.includes(t)))
  // 按显示文本去重：不同的词可能有相同的中文释义（如 maybe / perhaps）
  const picked: string[] = []
  const seen = new Set([show(id)])
  for (const x of [...shuffle(sameTag, rand), ...shuffle(pool, rand)]) {
    if (picked.length >= n) break
    const t = show(x.id)
    if (seen.has(t)) continue
    seen.add(t)
    picked.push(x.id)
  }
  return picked
}

export function meaningChoice(id: string, rand: Rand): Exercise {
  const w = wordMap.get(id)!
  const answer = meaningText(id)
  const options = shuffle([answer, ...wordDistractors(id, 3, rand, meaningText).map(meaningText)], rand)
  return {
    id: `q:mc:${id}`,
    kind: 'fill',
    label: '看英文，选意思',
    prompt: w.word,
    promptEn: true,
    context: w.phonetic ? `/${w.phonetic}/` : undefined,
    options,
    answers: [answer],
    speak: w.word,
    itemType: 'word',
    itemId: id,
    focus: w.partOfSpeech === 'v' ? 'verb' : 'noun',
  }
}

export function wordChoice(id: string, rand: Rand): Exercise {
  const w = wordMap.get(id)!
  const options = shuffle([w.word, ...wordDistractors(id, 3, rand, (x) => wordMap.get(x)!.word.toLowerCase()).map((x) => wordMap.get(x)!.word)], rand)
  return {
    id: `q:wc:${id}`,
    kind: 'fill',
    label: '看意思，选单词',
    prompt: w.meanings.join('；'),
    options,
    answers: [w.word],
    speak: w.word,
    itemType: 'word',
    itemId: id,
    focus: w.partOfSpeech === 'v' ? 'verb' : 'noun',
  }
}

export function buildWordQuiz(ids: string[], records: Record<string, LearningRecord>, rand: Rand, max = 15): Exercise[] {
  const out: Exercise[] = []
  for (const id of ids.slice(0, max)) {
    if (!wordMap.has(id)) continue
    const claim = claimOf(records['word:' + id])
    if (claim === 'strong') {
      const e = recallWordExercise(id)!
      out.push({ ...e, id: `q:sp:${id}`, label: '看意思，写单词' })
    } else if (claim === 'known') out.push(wordChoice(id, rand))
    else out.push(meaningChoice(id, rand))
  }
  return shuffle(out, rand)
}

/** 搭配：英文看中文选择（认得吗） */
function phraseMeaningChoice(id: string, rand: Rand): Exercise {
  const p = phraseMap.get(id)!
  const others = shuffle(
    [...phraseMap.values()].filter((x) => x.id !== id && !meaningsOverlap(x.meaning, p.meaning)),
    rand,
  )
  // 优先同一动词的其他搭配作为干扰项，最能检验是否区分清楚
  const same = others.filter((x) => x.verbId === p.verbId)
  const pick = [...new Set([...same, ...others].map((x) => x.meaning))].slice(0, 3)
  return {
    id: `q:pm:${id}`,
    kind: 'fill',
    label: '看搭配，选意思',
    prompt: p.phrase,
    promptEn: true,
    options: shuffle([p.meaning, ...pick], rand),
    answers: [p.meaning],
    speak: p.phrase,
    itemType: 'phrase',
    itemId: id,
    verbId: p.verbId,
    focus: 'collocation',
  }
}

export function buildPhraseQuiz(ids: string[], records: Record<string, LearningRecord>, rand: Rand, max = 12): Exercise[] {
  const out: Exercise[] = []
  for (const id of ids.slice(0, max)) {
    const p = phraseMap.get(id)
    if (!p || !verbMap.has(p.verbId)) continue
    const claim = claimOf(records['phrase:' + id])
    let e: Exercise | null = null
    if (claim === 'strong') e = { ...recallPhraseExercise(p), label: '看意思，写搭配' }
    else if (claim === 'known') {
      const f = fillVerbExercise(p.examples[0], p, rand, { type: 'phrase', id })
      e = f ? { ...f, label: '选择正确的动词' } : null
    }
    if (!e) e = phraseMeaningChoice(id, rand)
    out.push({ ...e, id: 'q:' + e.id.replace(/^q:/, '') })
  }
  return shuffle(out, rand)
}
