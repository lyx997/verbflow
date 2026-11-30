<script setup lang="ts">
// 学习卡片：点击翻面 → 显示释义 → 评分（忘记/不熟/认识/很熟），支持收藏、发音、标记已掌握
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Grade } from '../types'
import { phraseMap, phrasesForWord, POS_LABELS, sceneMap, verbMap, wordMap } from '../data'
import { formatInterval, intervalFor, LEVEL_LABELS } from '../engine/srs'
import { useApp } from '../stores/app'
import Icon from './Icon.vue'
import SpeakButton from './SpeakButton.vue'
import CollocationChip from './CollocationChip.vue'

const props = defineProps<{ type: 'word' | 'phrase'; id: string; badge?: string }>()
const emit = defineEmits<{ (e: 'rated', grade: Grade): void }>()
const app = useApp()
const flipped = ref(false)
watch(() => props.id, () => (flipped.value = false))

const word = computed(() => (props.type === 'word' ? wordMap.get(props.id) : undefined))
const phrase = computed(() => (props.type === 'phrase' ? phraseMap.get(props.id) : undefined))
const front = computed(() => word.value?.word ?? phrase.value?.phrase ?? '')
const record = computed(() => app.getRecord(props.type, props.id))
const fav = computed(() => app.isFav(props.type, props.id))
const wordPhrases = computed(() => (word.value ? phrasesForWord(word.value.id).slice(0, 6) : []))
const levelText = ['', '基础', '进阶', '提高']

/** 预估下一次复习间隔，帮助用户理解评分的含义 */
function preview(g: Grade) {
  const r = record.value
  const lvl = r?.masteryLevel ?? 0
  const ease = r?.ease ?? 2
  if (g === 'again') return '10 分钟'
  if (g === 'hard') return '1 天'
  if (g === 'good') return formatInterval(intervalFor(Math.min(7, Math.max(2, lvl + 1)), ease))
  return formatInterval(intervalFor(Math.min(7, Math.max(3, lvl + 2)), ease + 0.15))
}

function rate(g: Grade) {
  app.rate(props.type, props.id, g)
  emit('rated', g)
}
function mastered() {
  app.markMastered(props.type, props.id)
  emit('rated', 'easy')
}
function onKey(e: KeyboardEvent) {
  if ((e.target as HTMLElement)?.tagName === 'INPUT') return
  if (e.code === 'Space') {
    e.preventDefault()
    flipped.value = !flipped.value
  } else if (flipped.value && ['1', '2', '3', '4'].includes(e.key)) {
    rate((['again', 'hard', 'good', 'easy'] as Grade[])[Number(e.key) - 1])
  }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="fc card raised pop" :class="{ flipped }">
    <div class="row-between fc-top">
      <div class="row" style="gap: 6px">
        <span v-if="badge" class="chip active">{{ badge }}</span>
        <span v-if="word" class="chip">{{ POS_LABELS[word.partOfSpeech] }}</span>
        <span v-if="word" class="chip outline">{{ levelText[word.level] }}</span>
        <span v-if="phrase" class="chip">{{ verbMap.get(phrase.verbId)?.verb.toUpperCase() }}</span>
        <span class="chip outline">{{ record ? LEVEL_LABELS[record.masteryLevel] : '未学习' }}</span>
      </div>
      <button class="icon-btn" :class="{ on: fav }" :aria-label="fav ? '取消收藏' : '收藏'" @click="app.toggleFav(type, id)">
        <Icon name="star" :size="20" :style="fav ? 'fill: currentColor' : ''" />
      </button>
    </div>

    <div class="fc-face" role="button" tabindex="0" @click="flipped = !flipped" @keydown.enter="flipped = !flipped">
      <div class="row" style="justify-content: center; gap: 4px">
        <h2 class="fc-word en">{{ front }}</h2>
        <SpeakButton :text="front" />
      </div>
      <div v-if="word?.phonetic" class="ipa" style="text-align: center">/{{ word.phonetic }}/</div>
      <div v-if="!flipped" class="fc-hint faint small"><Icon name="flip" :size="15" /> 点击翻面查看释义（空格键）</div>

      <div v-else class="fc-back stack">
        <div class="fc-meaning">{{ word ? word.meanings.join('；') : phrase?.meaning }}</div>

        <template v-if="word">
          <div v-if="word.collocations.length" class="stack" style="gap: 6px">
            <div class="tiny faint">常见搭配</div>
            <div class="chips"><CollocationChip v-for="c in word.collocations" :key="c" :text="c" /></div>
          </div>
          <div v-for="ex in word.examples" :key="ex.en" class="ex">
            <div class="row" style="gap: 2px"><span class="en grow">{{ ex.en }}</span><SpeakButton :text="ex.en" :size="17" /></div>
            <div class="small muted">{{ ex.zh }}</div>
          </div>
          <div v-if="wordPhrases.length" class="stack" style="gap: 6px">
            <div class="tiny faint">动词搭配</div>
            <div class="chips">
              <router-link v-for="p in wordPhrases" :key="p.id" :to="`/phrase/${p.id}`" class="chip active en" @click.stop>{{ p.phrase }}</router-link>
            </div>
          </div>
        </template>

        <template v-if="phrase">
          <div v-for="ex in phrase.examples" :key="ex.en" class="ex">
            <div class="row" style="gap: 2px"><span class="en grow">{{ ex.en }}</span><SpeakButton :text="ex.en" :size="17" /></div>
            <div class="small muted">{{ ex.zh }}</div>
          </div>
          <div class="chips">
            <span v-for="s in phrase.sceneIds" :key="s" class="chip">{{ sceneMap.get(s)?.icon }} {{ sceneMap.get(s)?.name }}</span>
          </div>
          <router-link :to="`/phrase/${phrase.id}`" class="small" style="color: var(--accent-text)" @click.stop>查看搭配详情与相关搭配 →</router-link>
        </template>
      </div>
    </div>

    <div v-if="flipped" class="fc-actions">
      <button class="btn bad" @click="rate('again')"><span>忘记</span><small>{{ preview('again') }}</small></button>
      <button class="btn warn" @click="rate('hard')"><span>不熟</span><small>{{ preview('hard') }}</small></button>
      <button class="btn soft" @click="rate('good')"><span>认识</span><small>{{ preview('good') }}</small></button>
      <button class="btn good" @click="rate('easy')"><span>很熟</span><small>{{ preview('easy') }}</small></button>
    </div>
    <div v-else class="row" style="justify-content: center">
      <button class="btn ghost sm faint" @click="mastered"><Icon name="check" :size="16" /> 已经掌握，跳过</button>
    </div>
  </div>
</template>

<style scoped>
.fc { display: flex; flex-direction: column; gap: 14px; min-height: 340px; }
.fc-top { margin: -4px -6px 0 0; }
.fc-face { flex: 1; display: flex; flex-direction: column; gap: 8px; justify-content: center; cursor: pointer; outline: none; padding: 6px 0; }
.fc-word { font-size: 32px; font-weight: 650; text-align: center; letter-spacing: -0.02em; }
.fc-hint { display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 18px; }
.fc-back { margin-top: 10px; padding-top: 14px; border-top: 1px dashed var(--border); cursor: default; }
.fc-meaning { font-size: 18px; font-weight: 600; text-align: center; }
.ex { background: var(--bg-sunken); border-radius: 10px; padding: 10px 12px; }
.fc-actions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.fc-actions .btn { flex-direction: column; height: 54px; gap: 0; padding: 0 4px; }
.fc-actions small { font-size: 11px; font-weight: 500; opacity: .8; }
</style>
