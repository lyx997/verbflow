<script setup lang="ts">
// 词汇库：搜索（英文/中文）、按词性分组、主题/场景标签、难度、学习状态、收藏
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { WordGroup } from '../types'
import { GROUP_LABELS, POS_LABELS, stats, TAG_LABELS, words } from '../data'
import { isMastered } from '../engine/srs'
import { useApp } from '../stores/app'
import MasteryDots from '../components/MasteryDots.vue'
import SpeakButton from '../components/SpeakButton.vue'
import Icon from '../components/Icon.vue'

const app = useApp()
const route = useRoute()
const router = useRouter()
const q = ref((route.query.q as string) || '')
const group = ref<WordGroup | 'all'>((route.query.group as WordGroup) || 'all')
const tag = ref((route.query.tag as string) || '')
const filter = ref<'all' | 'new' | 'learning' | 'mastered' | 'fav'>((route.query.filter as any) || 'all')
const level = ref<number>(Number(route.query.level) || 0)
const limit = ref(60)

watch([q, group, tag, filter, level], () => {
  limit.value = 60
  router.replace({ query: { ...(q.value && { q: q.value }), ...(group.value !== 'all' && { group: group.value }), ...(tag.value && { tag: tag.value }), ...(filter.value !== 'all' && { filter: filter.value }), ...(level.value && { level: String(level.value) }) } })
})

const allTags = computed(() => {
  const counts = new Map<string, number>()
  for (const w of words) for (const t of w.tags) counts.set(t, (counts.get(t) || 0) + 1)
  return [...counts.entries()].filter(([t, n]) => n >= 8 && TAG_LABELS[t]).sort((a, b) => b[1] - a[1]).map(([t]) => t)
})

const list = computed(() => {
  const term = q.value.trim().toLowerCase()
  return words.filter((w) => {
    if (group.value !== 'all' && w.group !== group.value) return false
    if (tag.value && !w.tags.includes(tag.value)) return false
    if (level.value && w.level !== level.value) return false
    const rec = app.getRecord('word', w.id)
    if (filter.value === 'new' && rec) return false
    if (filter.value === 'learning' && (!rec || isMastered(rec))) return false
    if (filter.value === 'mastered' && !isMastered(rec)) return false
    if (filter.value === 'fav' && !app.isFav('word', w.id)) return false
    if (term) {
      return w.word.toLowerCase().includes(term) || w.meanings.some((m) => m.includes(term)) || w.collocations.some((c) => c.toLowerCase().includes(term))
    }
    return true
  }).sort((a, b) => {
    if (!term) return 0
    const ax = a.word.toLowerCase().startsWith(term) ? 0 : 1
    const bx = b.word.toLowerCase().startsWith(term) ? 0 : 1
    return ax - bx || b.frequency - a.frequency
  })
})
const FILTERS = [
  { id: 'all', label: '全部' }, { id: 'new', label: '未学' }, { id: 'learning', label: '学习中' }, { id: 'mastered', label: '已掌握' }, { id: 'fav', label: '收藏' },
] as const
</script>

<template>
  <main class="page stack">
    <header class="row-between">
      <h1 style="font-size: 24px">词汇</h1>
      <span class="tiny faint">{{ stats.words }} 词 · 名词 {{ stats.nouns }} · 动词 {{ stats.verbs }}</span>
    </header>

    <div class="search">
      <Icon name="search" :size="18" class="faint" />
      <input v-model="q" class="grow" placeholder="搜索英文、中文或搭配" type="search" autocomplete="off" />
      <button v-if="q" class="icon-btn" aria-label="清除" @click="q = ''"><Icon name="x" :size="16" /></button>
    </div>

    <div class="scroll-x">
      <button class="chip" :class="{ active: group === 'all' }" @click="group = 'all'">全部词性</button>
      <button v-for="(label, g) in GROUP_LABELS" :key="g" class="chip" :class="{ active: group === g }" @click="group = g">{{ label }}</button>
      <span style="width: 8px; flex-shrink: 0" />
      <button v-for="l in [1, 2, 3]" :key="l" class="chip outline" :class="{ active: level === l }" @click="level = level === l ? 0 : l">{{ ['', '基础', '进阶', '提高'][l] }}</button>
    </div>
    <div class="scroll-x">
      <button v-for="f in FILTERS" :key="f.id" class="chip outline" :class="{ active: filter === f.id }" @click="filter = f.id">{{ f.label }}</button>
    </div>
    <div class="scroll-x">
      <button class="chip" :class="{ active: !tag }" @click="tag = ''">全部分类</button>
      <button v-for="t in allTags" :key="t" class="chip" :class="{ active: tag === t }" @click="tag = tag === t ? '' : t">{{ TAG_LABELS[t] }}</button>
    </div>

    <div class="tiny faint">共 {{ list.length }} 个</div>
    <div v-if="list.length" class="list">
      <router-link v-for="w in list.slice(0, limit)" :key="w.id" :to="`/word/${w.id}`" class="list-item">
        <div class="grow">
          <div class="row" style="gap: 6px">
            <span class="title en">{{ w.word }}</span>
            <span class="tiny faint">{{ POS_LABELS[w.partOfSpeech] }}</span>
            <Icon v-if="app.isFav('word', w.id)" name="star" :size="13" style="color: var(--warn); fill: currentColor" />
          </div>
          <div class="sub">{{ w.meanings.join('；') }}</div>
        </div>
        <MasteryDots v-if="app.getRecord('word', w.id)" :level="app.getRecord('word', w.id)!.masteryLevel" />
        <SpeakButton :text="w.word" :slow="false" />
      </router-link>
    </div>
    <div v-else class="card empty">没有找到匹配的词汇</div>
    <button v-if="list.length > limit" class="btn block" @click="limit += 100">显示更多（剩余 {{ list.length - limit }}）</button>
  </main>
</template>

<style scoped>
.search { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 6px 0 14px; border-radius: 12px; background: var(--bg-elev); border: 1px solid var(--border); }
.search input { border: none; outline: none; background: transparent; height: 100%; font-size: 15px; }
.search:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
</style>
