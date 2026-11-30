<script setup lang="ts">
// 搭配详情：含义、例句、使用场景、相关搭配（可互相跳转）、相关词汇、包含该搭配的场景句
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { phraseMap, sceneMap, sentencesForPhrase, verbMap, wordMap } from '../data'
import { formatInterval } from '../engine/srs'
import { useApp } from '../stores/app'
import PageHeader from '../components/PageHeader.vue'
import SpeakButton from '../components/SpeakButton.vue'
import MasteryDots from '../components/MasteryDots.vue'
import Icon from '../components/Icon.vue'

const route = useRoute()
const app = useApp()
const p = computed(() => phraseMap.get(route.params.id as string))
const verb = computed(() => (p.value ? verbMap.get(p.value.verbId) : undefined))
const rec = computed(() => (p.value ? app.getRecord('phrase', p.value.id) : undefined))
const sameVerb = computed(() => (p.value ? p.value.related.map((id) => phraseMap.get(id)!).filter((x) => x.verbId === p.value!.verbId) : []))
const otherRelated = computed(() => (p.value ? p.value.related.map((id) => phraseMap.get(id)!).filter((x) => x.verbId !== p.value!.verbId) : []))
const sentences = computed(() => (p.value ? sentencesForPhrase(p.value.id).filter((x) => !p.value!.examples.some((e) => e.en === x.english)) : []))
const relatedWords = computed(() => (p.value ? p.value.wordIds.map((id) => wordMap.get(id)!).filter(Boolean) : []))
</script>

<template>
  <main v-if="p && verb" class="page stack-lg">
    <PageHeader>
      <button class="icon-btn" :class="{ on: app.isFav('phrase', p.id) }" aria-label="收藏" @click="app.toggleFav('phrase', p.id)">
        <Icon name="star" :size="21" :style="app.isFav('phrase', p.id) ? 'fill: currentColor' : ''" />
      </button>
      <router-link :to="`/network?center=phrase:${p.id}`" class="icon-btn" aria-label="关系网络"><Icon name="network" :size="21" /></router-link>
    </PageHeader>

    <section class="stack" style="gap: 6px">
      <router-link :to="`/verb/${verb.id}`" class="chip active" style="align-self: flex-start">{{ verb.verb.toUpperCase() }} · {{ verb.meaning.split('；')[0] }}</router-link>
      <div class="row" style="gap: 4px">
        <h1 class="en" style="font-size: 30px; letter-spacing: -0.015em">{{ p.phrase }}</h1>
        <SpeakButton :text="p.phrase" />
      </div>
      <div style="font-size: 18px; font-weight: 600">{{ p.meaning }}</div>
    </section>

    <section class="card tight row-between">
      <div class="stack" style="gap: 2px">
        <MasteryDots :level="rec?.masteryLevel ?? 0" show-label />
        <div class="tiny faint">
          <template v-if="rec">答对 {{ rec.correctCount }} · 答错 {{ rec.wrongCount }} · {{ rec.nextReviewAt > app.now ? `${formatInterval(rec.nextReviewAt - app.now)}后复习` : '需要复习' }}</template>
          <template v-else>尚未学习</template>
        </div>
      </div>
      <div class="row" style="gap: 6px">
        <button v-if="!rec || rec.masteryLevel < 4" class="btn sm soft" @click="app.markMastered('phrase', p.id)">已掌握</button>
        <button class="btn sm" @click="app.rate('phrase', p.id, 'again')">需要复习</button>
      </div>
    </section>

    <section class="stack">
      <h3 class="section-title">例句</h3>
      <div v-for="ex in p.examples" :key="ex.en" class="card tight">
        <div class="row"><span class="en grow" style="font-size: 16px">{{ ex.en }}</span><SpeakButton :text="ex.en" /></div>
        <div class="small muted">{{ ex.zh }}</div>
      </div>
      <router-link v-for="s in sentences" :key="s.id" :to="`/scene/${s.sceneId}`" class="card tight card-link">
        <div class="row"><span class="en grow">{{ s.english }}</span><SpeakButton :text="s.english" /></div>
        <div class="small muted">{{ s.chinese }} <span class="faint">· {{ sceneMap.get(s.sceneId)?.name }}</span></div>
      </router-link>
    </section>

    <section class="stack">
      <h3 class="section-title">使用场景</h3>
      <div class="chips">
        <router-link v-for="s in p.sceneIds" :key="s" :to="`/scene/${s}`" class="chip active">{{ sceneMap.get(s)?.icon }} {{ sceneMap.get(s)?.name }}</router-link>
      </div>
    </section>

    <section v-if="sameVerb.length" class="stack">
      <h3 class="section-title">{{ verb.verb.toUpperCase() }} 的其他搭配</h3>
      <div class="chips">
        <router-link v-for="r in sameVerb" :key="r.id" :to="`/phrase/${r.id}`" class="chip outline en">{{ r.phrase }}</router-link>
      </div>
    </section>

    <section v-if="otherRelated.length" class="stack">
      <h3 class="section-title">相关搭配</h3>
      <div class="list">
        <router-link v-for="r in otherRelated" :key="r.id" :to="`/phrase/${r.id}`" class="list-item">
          <div class="grow"><div class="title en">{{ r.phrase }}</div><div class="sub">{{ r.meaning }}</div></div>
          <span class="chip">{{ r.verbId.toUpperCase() }}</span>
        </router-link>
      </div>
    </section>

    <section v-if="relatedWords.length" class="stack">
      <h3 class="section-title">相关词汇</h3>
      <div class="chips">
        <router-link v-for="w in relatedWords" :key="w.id" :to="`/word/${w.id}`" class="chip en">{{ w.word }} <span class="faint">{{ w.meanings[0] }}</span></router-link>
      </div>
    </section>
  </main>
  <main v-else class="page"><PageHeader title="未找到" /><div class="empty">该搭配不存在</div></main>
</template>
