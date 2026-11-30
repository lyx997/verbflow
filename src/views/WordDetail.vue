<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { phrasesForWord, POS_LABELS, RELATION_LABELS, scenesForWord, sentencesForWord, TAG_LABELS, verbMap, wordMap, wordRelations, words, type RelationKind } from '../data'
import { formatInterval } from '../engine/srs'
import { useApp } from '../stores/app'
import PageHeader from '../components/PageHeader.vue'
import SpeakButton from '../components/SpeakButton.vue'
import CollocationChip from '../components/CollocationChip.vue'
import MasteryDots from '../components/MasteryDots.vue'
import Icon from '../components/Icon.vue'

const route = useRoute()
const app = useApp()
const w = computed(() => wordMap.get(route.params.id as string))
/** 语义关系：按 近义 → 反义 → 易混 → 同词族 排列 */
const REL_ORDER: RelationKind[] = ['syn', 'ant', 'conf', 'fam']
const relations = computed(() =>
  (w.value ? wordRelations.get(w.value.id) || [] : [])
    .slice()
    .sort((a, b) => REL_ORDER.indexOf(a.kind) - REL_ORDER.indexOf(b.kind))
    .map((r) => ({ ...r, words: r.wordIds.map((id) => wordMap.get(id)!).filter(Boolean) })),
)
const rec = computed(() => (w.value ? app.getRecord('word', w.value.id) : undefined))
const phrases = computed(() => (w.value ? phrasesForWord(w.value.id) : []))
const sentences = computed(() => (w.value ? sentencesForWord(w.value.id).filter((x) => !w.value!.examples.some((e) => e.en === x.english)).slice(0, 6) : []))
const scenes = computed(() => (w.value ? scenesForWord(w.value.id) : []))
const core = computed(() => (w.value?.partOfSpeech === 'v' ? verbMap.get(w.value.word) : undefined))
const homographs = computed(() => (w.value ? words.filter((x) => x.word === w.value!.word && x.id !== w.value!.id) : []))
const levelText = ['', '基础', '进阶', '提高']
</script>

<template>
  <main v-if="w" class="page stack-lg">
    <PageHeader>
      <button class="icon-btn" :class="{ on: app.isFav('word', w.id) }" :aria-label="app.isFav('word', w.id) ? '取消收藏' : '收藏'" @click="app.toggleFav('word', w.id)">
        <Icon name="star" :size="21" :style="app.isFav('word', w.id) ? 'fill: currentColor' : ''" />
      </button>
      <router-link :to="`/network?center=word:${w.id}`" class="icon-btn" aria-label="关系网络"><Icon name="network" :size="21" /></router-link>
    </PageHeader>

    <section class="stack" style="gap: 6px">
      <div class="row" style="gap: 4px">
        <h1 class="en" style="font-size: 34px; letter-spacing: -0.02em">{{ w.word }}</h1>
        <SpeakButton :text="w.word" />
      </div>
      <div class="row wrap" style="gap: 8px">
        <span class="ipa">/{{ w.phonetic }}/</span>
        <span class="chip">{{ POS_LABELS[w.partOfSpeech] }}</span>
        <span class="chip outline">{{ levelText[w.level] }}</span>
        <span class="chip outline">频率 {{ '●'.repeat(w.frequency) }}<span class="faint">{{ '●'.repeat(5 - w.frequency) }}</span></span>
      </div>
      <div class="meanings">
        <div v-for="(m, i) in w.meanings" :key="m" class="row" style="gap: 8px"><span class="tiny faint tabular">{{ i + 1 }}</span><span>{{ m }}</span></div>
      </div>
      <div v-if="homographs.length" class="small muted">
        同形词：<router-link v-for="h in homographs" :key="h.id" :to="`/word/${h.id}`" class="chip active" style="margin-right: 4px">{{ h.word }} · {{ POS_LABELS[h.partOfSpeech] }}</router-link>
      </div>
    </section>

    <section class="card tight row-between">
      <div class="stack" style="gap: 2px">
        <div class="tiny faint">学习状态</div>
        <MasteryDots :level="rec?.masteryLevel ?? 0" show-label />
        <div v-if="rec" class="tiny faint">
          答对 {{ rec.correctCount }} · 答错 {{ rec.wrongCount }} · {{ rec.activeCorrect > 0 ? '已能主动使用' : '尚未主动使用' }}
          · {{ rec.nextReviewAt > app.now ? `${formatInterval(rec.nextReviewAt - app.now)}后复习` : '现在需要复习' }}
        </div>
        <div v-else class="tiny faint">尚未学习</div>
      </div>
      <div class="row" style="gap: 6px">
        <button v-if="!rec || rec.masteryLevel < 4" class="btn sm soft" @click="app.markMastered('word', w.id)">已掌握</button>
        <button class="btn sm" @click="app.rate('word', w.id, 'again')">需要复习</button>
      </div>
    </section>

    <section v-if="relations.length" class="stack">
      <h3 class="section-title">相关词</h3>
      <div class="list">
        <div v-for="(r, i) in relations" :key="i" class="list-item rel" :class="r.kind">
          <span class="rel-tag">{{ RELATION_LABELS[r.kind] }}</span>
          <div class="grow stack" style="gap: 4px">
            <div class="chips">
              <router-link v-for="x in r.words" :key="x.id" :to="`/word/${x.id}`" class="chip outline en">
                {{ x.word }} <span class="faint" style="font-weight: 400">{{ x.meanings[0] }}</span>
              </router-link>
            </div>
            <div v-if="r.note" class="small">{{ r.note }}</div>
            <div v-for="ex in r.examples || []" :key="ex" class="small en muted">{{ ex }}</div>
          </div>
        </div>
      </div>
    </section>

    <section v-if="w.collocations.length" class="stack">
      <h3 class="section-title">常见搭配</h3>
      <div class="chips"><CollocationChip v-for="c in w.collocations" :key="c" :text="c" /></div>
      <div class="tiny faint">蓝色为核心动词搭配，点开看详情；其余点一下看例句、听发音</div>
    </section>

    <section class="stack">
      <h3 class="section-title">实用例句</h3>
      <div v-for="ex in w.examples" :key="ex.en" class="card tight">
        <div class="row"><span class="en grow" style="font-size: 16px">{{ ex.en }}</span><SpeakButton :text="ex.en" /></div>
        <div class="small muted">{{ ex.zh }}</div>
      </div>
      <div v-for="s in sentences" :key="s.id" class="card tight">
        <div class="row"><span class="en grow">{{ s.english }}</span><SpeakButton :text="s.english" /></div>
        <div class="small muted">{{ s.chinese }}</div>
      </div>
    </section>

    <section v-if="core" class="card" style="background: var(--accent-soft); border-color: transparent">
      <div class="row-between">
        <div>
          <div class="tiny" style="color: var(--accent-text)">核心动词</div>
          <div style="font-weight: 650">{{ core.verb.toUpperCase() }} · {{ core.meaning }}</div>
          <div class="tiny muted">{{ core.note }}</div>
        </div>
        <router-link :to="`/verb/${core.id}`" class="btn sm primary">搭配网络</router-link>
      </div>
    </section>

    <section v-if="phrases.length" class="stack">
      <h3 class="section-title">相关动词搭配</h3>
      <div class="list">
        <router-link v-for="p in phrases.slice(0, 12)" :key="p.id" :to="`/phrase/${p.id}`" class="list-item">
          <div class="grow"><div class="title en">{{ p.phrase }}</div><div class="sub">{{ p.meaning }}</div></div>
          <Icon name="right" :size="16" class="faint" />
        </router-link>
      </div>
    </section>

    <section class="stack">
      <h3 class="section-title">分类与场景</h3>
      <div class="chips">
        <router-link v-for="s in scenes" :key="s.id" :to="`/scene/${s.id}`" class="chip active">{{ s.icon }} {{ s.name }}</router-link>
        <router-link v-for="t in w.tags.filter((t) => !scenes.some((s) => s.id === t))" :key="t" :to="`/words?tag=${t}`" class="chip">{{ TAG_LABELS[t] || t }}</router-link>
      </div>
    </section>
  </main>
  <main v-else class="page"><PageHeader title="未找到" /><div class="empty">该单词不存在</div></main>
</template>

<style scoped>
.meanings { display: flex; flex-direction: column; gap: 2px; font-size: 17px; font-weight: 550; margin-top: 4px; }
.rel { align-items: flex-start; }
.rel-tag { flex-shrink: 0; font-size: 12px; font-weight: 650; padding: 2px 8px; border-radius: 6px; margin-top: 3px; }
.rel.syn .rel-tag { background: rgba(46, 158, 91, 0.14); color: #2e9e5b; }
.rel.ant .rel-tag { background: rgba(214, 69, 69, 0.14); color: #d64545; }
.rel.fam .rel-tag { background: rgba(59, 125, 216, 0.14); color: #3b7dd8; }
.rel.conf .rel-tag { background: rgba(232, 137, 12, 0.16); color: #e8890c; }
</style>
