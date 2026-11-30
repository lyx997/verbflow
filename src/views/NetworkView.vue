<script setup lang="ts">
// 词汇网络：以中心词为核心的局部关系图。支持点击节点查看、设为中心、拖动平移、滚轮/双指缩放
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { buildGraph, edgeKind, nodeInfo, type GNode } from '../engine/network'
import { confusableGroups, coreVerbs, RELATION_LABELS, scenes, wordMap, wordRelations, type RelationKind } from '../data'
import { useApp } from '../stores/app'
import PageHeader from '../components/PageHeader.vue'
import Icon from '../components/Icon.vue'
import SpeakButton from '../components/SpeakButton.vue'

const route = useRoute()
const router = useRouter()
const app = useApp()
const center = ref((route.query.center as string) || 'verb:take')
if (!nodeInfo(center.value)) center.value = 'verb:take'
const graph = computed(() => buildGraph(center.value))
const selected = ref<string | null>(null)
const history = ref<string[]>([])
const sel = computed(() => (selected.value ? nodeInfo(selected.value) : null))
const nodeMap = computed(() => new Map(graph.value.nodes.map((n) => [n.key, n])))

watch(center, (c) => {
  router.replace({ query: { center: c } })
  selected.value = null
  resetView()
})

function setCenter(k: string) {
  if (k === center.value) return
  history.value.push(center.value)
  center.value = k
}
// 已在网络页时，从其他页面带着新的 center 参数进来，也要切换中心
watch(
  () => route.query.center as string | undefined,
  (c) => {
    if (c && c !== center.value && nodeInfo(c)) setCenter(c)
  },
)
function backCenter() {
  const k = history.value.pop()
  if (k) center.value = k
}

// ---------- 平移与缩放 ----------
const scale = ref(1)
const tx = ref(0)
const ty = ref(0)
const svgEl = ref<SVGSVGElement | null>(null)
const pointers = new Map<number, { x: number; y: number }>()
let lastDist = 0
let moved = 0

/** 每个 SVG 单位对应的屏幕像素，用于让文字保持可读的屏幕尺寸 */
const unitPx = ref(0.5)
function measure() {
  if (svgEl.value) unitPx.value = svgEl.value.clientWidth / 700
}
onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
})
onBeforeUnmount(() => window.removeEventListener('resize', measure))
const px = (n: number) => n / (unitPx.value * scale.value)
/** 第二层标签：放大到足够大，或其所在分支被选中时才显示，避免小屏幕上文字重叠 */
function showLabel(n: GNode) {
  if (n.ring < 2) return true
  if (unitPx.value * scale.value >= 0.95) return true
  return !!selected.value && (selected.value === n.key || selected.value === n.parent)
}
function resetView() {
  scale.value = 1
  tx.value = 0
  ty.value = 0
}
resetView()

function onDown(e: PointerEvent) {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  moved = 0
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()]
    lastDist = Math.hypot(a.x - b.x, a.y - b.y)
  }
}
function onMove(e: PointerEvent) {
  const p = pointers.get(e.pointerId)
  if (!p) return
  const svg = svgEl.value!
  const ratio = 700 / svg.clientWidth
  if (pointers.size === 1) {
    tx.value += (e.clientX - p.x) * ratio
    ty.value += (e.clientY - p.y) * ratio
    moved += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y)
    // 真正开始拖动后才捕获指针，否则会吞掉节点上的点击
    if (moved > 6) svg.setPointerCapture?.(e.pointerId)
  }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()]
    const d = Math.hypot(a.x - b.x, a.y - b.y)
    if (lastDist) zoomBy(d / lastDist)
    lastDist = d
    moved += 10
  }
}
function onUp(e: PointerEvent) {
  pointers.delete(e.pointerId)
  if (pointers.size < 2) lastDist = 0
}
function zoomBy(f: number) {
  scale.value = Math.min(2.6, Math.max(0.4, scale.value * f))
}
function onWheel(e: WheelEvent) {
  e.preventDefault()
  zoomBy(e.deltaY < 0 ? 1.1 : 0.9)
}
function clickNode(n: GNode) {
  if (moved > 8) return
  selected.value = n.key
}
onBeforeUnmount(() => pointers.clear())

const COLORS: Record<string, string> = { verb: 'var(--accent)', phrase: 'var(--good)', word: 'var(--warn)', scene: '#9b59b6' }
const TYPE_LABEL: Record<string, string> = { verb: '核心动词', phrase: '动词搭配', word: '单词', scene: '场景' }
/** 语义关系连线颜色：近义绿、反义红、词族蓝、易混橙（虚线） */
const REL_COLORS: Record<RelationKind, string> = { syn: '#2e9e5b', ant: '#d64545', fam: '#3b7dd8', conf: '#e8890c' }
const relKinds = computed(() => [...new Set(graph.value.edges.map((e) => e.kind).filter(Boolean))] as RelationKind[])
function edgeStroke(e: { from: string; to: string; kind?: RelationKind }) {
  if (e.kind) return REL_COLORS[e.kind]
  return selected.value && (e.from === selected.value || e.to === selected.value) ? 'var(--accent)' : 'var(--border-strong)'
}
/** 是否在连线中点标注关系名（只标中心与第一圈之间） */
function edgeLabeled(e: { from: string; to: string; kind?: RelationKind }) {
  return !!e.kind && nodeMap.value.get(e.from)!.ring + nodeMap.value.get(e.to)!.ring <= 1
}
function mid(e: { from: string; to: string }) {
  const a = nodeMap.value.get(e.from)!
  const b = nodeMap.value.get(e.to)!
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}
/** 易混词组入口（按数据文件顺序），点击以组里第一个词为中心 */
const confGroups = confusableGroups.map((ids) => ({ id: ids[0], label: ids.map((x) => wordMap.get(x)?.word).join(' / ') }))
/** 选中的词与中心词之间的语义关系（含易混说明） */
const selRelation = computed(() => {
  const s = selected.value
  if (!s || !center.value.startsWith('word:') || !s.startsWith('word:')) return null
  const kind = edgeKind(center.value, s)
  if (!kind) return null
  const r = wordRelations.get(center.value.slice(5))?.find((x) => x.kind === kind && x.wordIds.includes(s.slice(5)))
  return r ? { label: RELATION_LABELS[kind], color: REL_COLORS[kind], note: r.note, examples: r.examples } : null
})
function radius(n: GNode) {
  return n.ring === 0 ? Math.max(36, px(28)) : n.ring === 1 ? Math.max(9, px(6)) : Math.max(6, px(4))
}
/** 标签沿径向朝外放置：右侧左对齐、左侧右对齐，顶部/底部居中，减少重叠 */
function labelPos(n: GNode) {
  const len = Math.hypot(n.x, n.y) || 1
  const ux = n.x / len
  const uy = n.y / len
  const gap = radius(n) + px(4)
  const fs = px(n.ring === 1 ? 11.5 : 10.5)
  if (Math.abs(ux) < 0.35) return { anchor: 'middle', x: 0, y: uy > 0 ? gap + fs * 0.9 : -gap - fs * 0.25 }
  return { anchor: ux > 0 ? 'start' : 'end', x: ux * gap, y: uy * gap + fs * 0.35 }
}
function shortLabel(n: GNode) {
  const l = n.label
  const max = n.ring === 2 ? 16 : 22
  return l.length > max ? l.slice(0, max - 1) + '…' : l
}
const learned = (n: GNode) => n.type !== 'verb' && n.type !== 'scene' && !!app.getRecord(n.type as 'word' | 'phrase', n.id)
</script>

<template>
  <main class="page stack" style="padding-bottom: 96px">
    <PageHeader title="词汇网络" :sub="`中心：${nodeInfo(center)?.label}`">
      <button v-if="history.length" class="btn sm ghost" @click="backCenter"><Icon name="left" :size="15" /> 上一个</button>
    </PageHeader>

    <div class="scroll-x">
      <button v-for="v in coreVerbs" :key="v.id" class="chip en" :class="{ active: center === 'verb:' + v.id }" @click="setCenter('verb:' + v.id)">{{ v.verb.toUpperCase() }}</button>
    </div>
    <div class="scroll-x">
      <span class="tiny faint" style="flex-shrink: 0; align-self: center">易混词</span>
      <button v-for="g in confGroups" :key="g.id" class="chip en" :class="{ active: center === 'word:' + g.id }" @click="setCenter('word:' + g.id)">{{ g.label }}</button>
    </div>
    <div class="scroll-x">
      <button v-for="s in scenes" :key="s.id" class="chip" :class="{ active: center === 'scene:' + s.id }" @click="setCenter('scene:' + s.id)">{{ s.icon }} {{ s.name }}</button>
    </div>

    <div class="graph card">
      <svg ref="svgEl" viewBox="-350 -350 700 700" class="gsvg" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @wheel="onWheel">
        <g :transform="`translate(${tx} ${ty}) scale(${scale})`">
          <line v-for="(e, i) in graph.edges" :key="i" :x1="nodeMap.get(e.from)!.x" :y1="nodeMap.get(e.from)!.y" :x2="nodeMap.get(e.to)!.x" :y2="nodeMap.get(e.to)!.y"
            :stroke="edgeStroke(e)" :stroke-width="e.kind ? 2.2 : selected && (e.from === selected || e.to === selected) ? 1.6 : 1"
            :stroke-dasharray="e.kind === 'conf' ? '7 5' : undefined" :opacity="e.kind ? 0.95 : nodeMap.get(e.to)!.ring === 2 ? 0.6 : 0.9" />
          <template v-for="(e, i) in graph.edges" :key="`l${i}`">
            <text v-if="edgeLabeled(e)" :x="mid(e).x" :y="mid(e).y" text-anchor="middle" :dy="px(3.5)" :font-size="px(9.5)" font-weight="650" :fill="REL_COLORS[e.kind!]" class="glabel">{{ RELATION_LABELS[e.kind!] }}</text>
          </template>
          <g v-for="n in graph.nodes" :key="n.key" class="gnode" :transform="`translate(${n.x} ${n.y})`" @click.stop="clickNode(n)" @dblclick.stop="setCenter(n.key)">
            <circle :r="radius(n) + 10" fill="transparent" />
            <circle :r="radius(n)" :fill="n.ring === 0 ? COLORS[n.type] : learned(n) ? COLORS[n.type] : 'var(--bg-elev)'" :stroke="COLORS[n.type]" :stroke-width="selected === n.key ? 3.5 : 2" />
            <text v-if="n.ring === 0" text-anchor="middle" :dy="px(5)" :font-size="px(13)" font-weight="700" fill="#fff">{{ n.type === 'scene' ? n.label.split(' ')[0] : n.label.length > 7 ? n.label.slice(0, 6) + '…' : n.label }}</text>
            <text v-else-if="showLabel(n)" :text-anchor="labelPos(n).anchor" :x="labelPos(n).x" :y="labelPos(n).y" :font-size="px(n.ring === 1 ? 11.5 : 10.5)" :font-weight="n.ring === 1 ? 600 : 400" fill="var(--text)" :opacity="n.ring === 2 ? 0.75 : 1" class="glabel">{{ shortLabel(n) }}</text>
          </g>
          <text v-if="graph.nodes[0]?.type === 'scene' || (graph.nodes[0]?.label.length ?? 0) > 7" text-anchor="middle" :y="radius(graph.nodes[0]) + px(18)" :font-size="px(13)" font-weight="650" fill="var(--text)">{{ graph.nodes[0]?.label }}</text>
        </g>
      </svg>
      <div class="gtools">
        <button class="icon-btn" aria-label="放大" @click="zoomBy(1.2)"><Icon name="zoomin" :size="18" /></button>
        <button class="icon-btn" aria-label="缩小" @click="zoomBy(0.83)"><Icon name="zoomout" :size="18" /></button>
        <button class="icon-btn" aria-label="复位" @click="resetView"><Icon name="center" :size="18" /></button>
      </div>
      <div class="legend tiny">
        <span v-for="(c, t) in COLORS" :key="t" class="row" style="gap: 4px"><i :style="{ background: c }" />{{ TYPE_LABEL[t] }}</span>
        <span class="faint">实心 = 已学</span>
        <span v-for="k in relKinds" :key="k" class="row" style="gap: 4px"><b class="rel-line" :class="k" :style="{ borderColor: REL_COLORS[k] }" />{{ RELATION_LABELS[k] }}</span>
      </div>
    </div>
    <p class="tiny faint" style="text-align: center">拖动平移 · 滚轮或双指缩放（放大后显示外圈文字）· 点击节点查看 · 双击设为中心</p>

    <div v-if="sel" class="sheet card raised pop">
      <div class="row-between">
        <span class="chip" :style="{ color: COLORS[sel.type] }">{{ TYPE_LABEL[sel.type] }}</span>
        <button class="icon-btn" aria-label="关闭" @click="selected = null"><Icon name="x" :size="18" /></button>
      </div>
      <div class="row" style="gap: 4px">
        <div class="en" style="font-size: 20px; font-weight: 650">{{ sel.label }}</div>
        <SpeakButton v-if="sel.type !== 'scene'" :text="sel.label.toLowerCase()" :slow="false" />
      </div>
      <div class="small muted sheet-sub">{{ sel.sub }}</div>
      <div v-if="selRelation" class="rel-box" :style="{ borderColor: selRelation.color }">
        <div class="tiny" :style="{ color: selRelation.color, fontWeight: 650 }">与中心词：{{ selRelation.label }}</div>
        <div v-if="selRelation.note" class="small">{{ selRelation.note }}</div>
        <div v-for="x in selRelation.examples || []" :key="x" class="small en muted">{{ x }}</div>
      </div>
      <div class="row" style="gap: 8px; margin-top: 4px">
        <button class="btn soft grow" :disabled="selected === center" @click="setCenter(selected!)"><Icon name="network" :size="16" /> 设为中心</button>
        <router-link :to="sel.route" class="btn primary grow">查看详情</router-link>
      </div>
    </div>
  </main>
</template>

<style scoped>
.graph { position: relative; padding: 0; overflow: hidden; }
.gsvg { width: 100%; aspect-ratio: 1 / 1; max-height: 70vh; display: block; touch-action: none; cursor: grab; user-select: none; }
.gsvg:active { cursor: grabbing; }
.gnode { cursor: pointer; }
.glabel { paint-order: stroke; stroke: var(--bg-elev); stroke-width: 3px; stroke-linejoin: round; }
.gtools { position: absolute; right: 8px; top: 8px; display: flex; flex-direction: column; background: var(--bg-elev); border: 1px solid var(--border); border-radius: 10px; }
.legend { position: absolute; left: 10px; bottom: 8px; display: flex; flex-wrap: wrap; gap: 10px; color: var(--text-2); background: color-mix(in srgb, var(--bg-elev) 85%, transparent); padding: 4px 8px; border-radius: 8px; }
.legend i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; }
.rel-line { display: inline-block; width: 14px; height: 0; border-top: 2.5px solid; }
.rel-line.conf { border-top-style: dashed; }
.rel-box { border-left: 3px solid; padding: 6px 10px; background: var(--bg-sunken); border-radius: 0 8px 8px 0; display: flex; flex-direction: column; gap: 2px; }
.sheet { position: fixed; left: 12px; right: 12px; bottom: calc(var(--nav-h) + 12px + env(safe-area-inset-bottom)); max-width: 616px; margin: 0 auto; z-index: 60; display: flex; flex-direction: column; gap: 6px; }
.sheet-sub { max-height: 3.2em; overflow: hidden; }
@media (min-width: 700px) { .sheet { bottom: calc(var(--nav-h) + 28px); } }
</style>
