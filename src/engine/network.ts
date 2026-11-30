// 局部关系图：以一个中心节点（动词/搭配/单词/场景）展开两层关联，避免一次渲染全部词汇
import { phraseMap, phrasesForWord, relationBetween, sceneMap, scenesForWord, sentencesForWord, verbMap, wordMap, wordRelations, type RelationKind } from '../data'

export type NodeType = 'verb' | 'phrase' | 'word' | 'scene'
export interface GNode {
  key: string // type:id
  type: NodeType
  id: string
  label: string
  sub: string
  ring: 0 | 1 | 2
  x: number
  y: number
  parent?: string
}
export interface GEdge {
  from: string
  to: string
  /** 单词之间的语义关系（近义/反义/词族/易混）；普通关联为空 */
  kind?: RelationKind
}

/** 两个节点之间的语义关系（只在两个单词之间存在） */
export function edgeKind(a: string, b: string): RelationKind | undefined {
  if (!a.startsWith('word:') || !b.startsWith('word:')) return undefined
  return relationBetween(a.slice(5), b.slice(5))
}
const REL_ORDER: RelationKind[] = ['syn', 'ant', 'conf', 'fam']

const R1 = 165
const R2 = 290

export function nodeInfo(key: string): { type: NodeType; id: string; label: string; sub: string; route: string } | null {
  const [type, id] = key.split(/:(.+)/) as [NodeType, string]
  if (type === 'verb') {
    const v = verbMap.get(id)
    return v ? { type, id, label: v.verb.toUpperCase(), sub: v.meaning, route: `/verb/${id}` } : null
  }
  if (type === 'phrase') {
    const p = phraseMap.get(id)
    return p ? { type, id, label: p.phrase, sub: p.meaning, route: `/phrase/${id}` } : null
  }
  if (type === 'word') {
    const w = wordMap.get(id)
    return w ? { type, id, label: w.word, sub: w.meanings.join('；'), route: `/word/${id}` } : null
  }
  const s = sceneMap.get(id)
  return s ? { type: 'scene', id, label: `${s.icon} ${s.name}`, sub: s.description, route: `/scene/${id}` } : null
}

/** 一个节点的直接邻居（按重要性排序） */
export function neighbors(key: string): string[] {
  const [type, id] = key.split(/:(.+)/) as [NodeType, string]
  if (type === 'verb') return (verbMap.get(id)?.phraseIds || []).map((p) => 'phrase:' + p)
  if (type === 'phrase') {
    const p = phraseMap.get(id)
    if (!p) return []
    return [
      'verb:' + p.verbId,
      ...p.wordIds.filter((w) => w !== 'v-' + p.verbId).map((w) => 'word:' + w),
      ...p.sceneIds.map((s) => 'scene:' + s),
      ...p.related.filter((r) => phraseMap.get(r)?.verbId !== p.verbId).slice(0, 4).map((r) => 'phrase:' + r),
    ]
  }
  if (type === 'word') {
    const w = wordMap.get(id)
    if (!w) return []
    // 语义关系优先：近义、反义、易混、同词族
    const rels = (wordRelations.get(id) || []).slice().sort((a, b) => REL_ORDER.indexOf(a.kind) - REL_ORDER.indexOf(b.kind))
    const out = [
      ...rels.flatMap((r) => r.wordIds.map((x) => 'word:' + x)),
      ...(w.partOfSpeech === 'v' && verbMap.has(w.word) ? ['verb:' + w.word] : []),
      ...phrasesForWord(id).slice(0, 8).map((p) => 'phrase:' + p.id),
      ...scenesForWord(id).slice(0, 4).map((s) => 'scene:' + s.id),
    ]
    // 例句中经常共现的词
    const co = new Map<string, number>()
    for (const s of sentencesForWord(id)) for (const o of s.wordIds) if (o !== id) co.set(o, (co.get(o) || 0) + 1)
    out.push(...[...co.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([o]) => 'word:' + o))
    return out
  }
  const sc = sceneMap.get(id)
  if (!sc) return []
  return [...sc.phraseIds.slice(0, 8).map((p) => 'phrase:' + p), ...sc.wordIds.slice(0, 10).map((w) => 'word:' + w)]
}

export function buildGraph(center: string, maxRing1 = 14, maxRing2PerNode = 3, maxRing2 = 30): { nodes: GNode[]; edges: GEdge[] } {
  const c = nodeInfo(center)
  if (!c) return { nodes: [], edges: [] }
  const nodes = new Map<string, GNode>()
  const edges: GEdge[] = []
  nodes.set(center, { key: center, type: c.type, id: c.id, label: c.label, sub: c.sub, ring: 0, x: 0, y: 0 })

  const ring1 = [...new Set(neighbors(center))].filter((k) => k !== center && nodeInfo(k)).slice(0, maxRing1)
  ring1.forEach((k, i) => {
    const a = (i / ring1.length) * Math.PI * 2 - Math.PI / 2
    const info = nodeInfo(k)!
    nodes.set(k, { key: k, type: info.type, id: info.id, label: info.label, sub: info.sub, ring: 1, x: Math.cos(a) * R1, y: Math.sin(a) * R1 })
    edges.push({ from: center, to: k, kind: edgeKind(center, k) })
  })

  let ring2Count = 0
  ring1.forEach((k, i) => {
    const base = (i / ring1.length) * Math.PI * 2 - Math.PI / 2
    const kids = neighbors(k).filter((n) => !nodes.has(n) && nodeInfo(n)).slice(0, maxRing2PerNode)
    const spread = (Math.PI * 2) / ring1.length / Math.max(2, kids.length + 1)
    kids.forEach((n, j) => {
      if (ring2Count >= maxRing2) return
      if (nodes.has(n)) {
        edges.push({ from: k, to: n, kind: edgeKind(k, n) })
        return
      }
      const a = base + (j - (kids.length - 1) / 2) * spread
      const info = nodeInfo(n)!
      nodes.set(n, { key: n, type: info.type, id: info.id, label: info.label, sub: info.sub, ring: 2, x: Math.cos(a) * R2, y: Math.sin(a) * R2, parent: k })
      edges.push({ from: k, to: n, kind: edgeKind(k, n) })
      ring2Count++
    })
  })
  // 第一层节点之间的直接关联（例如同一场景下的两个搭配）
  for (let i = 0; i < ring1.length; i++) {
    const ni = new Set(neighbors(ring1[i]))
    for (let j = i + 1; j < ring1.length; j++) if (ni.has(ring1[j])) edges.push({ from: ring1[i], to: ring1[j], kind: edgeKind(ring1[i], ring1[j]) })
  }
  return { nodes: [...nodes.values()], edges }
}
