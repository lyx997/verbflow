<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { phraseMap, sceneMap, sentenceMap, wordMap } from '../data'
import { useApp } from '../stores/app'
import PageHeader from '../components/PageHeader.vue'
import SpeakButton from '../components/SpeakButton.vue'
import DialogueView from '../components/DialogueView.vue'
import Icon from '../components/Icon.vue'

const route = useRoute()
const app = useApp()
const sc = computed(() => sceneMap.get(route.params.id as string))
const tab = ref<'words' | 'phrases' | 'sentences' | 'dialogue'>('sentences')
const nouns = computed(() => sc.value!.wordIds.map((id) => wordMap.get(id)!).filter((w) => w.partOfSpeech === 'n'))
const others = computed(() => sc.value!.wordIds.map((id) => wordMap.get(id)!).filter((w) => w.partOfSpeech !== 'n'))
</script>

<template>
  <main v-if="sc" class="page stack-lg">
    <PageHeader>
      <router-link :to="`/practice?scene=${sc.id}`" class="btn sm soft"><Icon name="pencil" :size="15" /> 场景练习</router-link>
      <router-link :to="`/network?center=scene:${sc.id}`" class="icon-btn" aria-label="关系网络"><Icon name="network" :size="21" /></router-link>
    </PageHeader>
    <section class="row" style="gap: 14px">
      <div class="sicon">{{ sc.icon }}</div>
      <div>
        <h1 style="font-size: 24px">{{ sc.name }}</h1>
        <div class="small faint en">{{ sc.nameEn }}</div>
      </div>
    </section>
    <p class="small muted" style="margin-top: -8px">{{ sc.description }}</p>

    <div class="seg">
      <button :class="{ on: tab === 'sentences' }" @click="tab = 'sentences'">句子</button>
      <button :class="{ on: tab === 'dialogue' }" @click="tab = 'dialogue'">对话</button>
      <button :class="{ on: tab === 'phrases' }" @click="tab = 'phrases'">搭配</button>
      <button :class="{ on: tab === 'words' }" @click="tab = 'words'">词汇</button>
    </div>

    <section v-if="tab === 'sentences'" class="stack">
      <div v-for="id in sc.sentenceIds" :key="id" class="card tight">
        <div class="row" style="align-items: flex-start"><span class="en grow" style="font-size: 16px; font-weight: 540">{{ sentenceMap.get(id)!.english }}</span><SpeakButton :text="sentenceMap.get(id)!.english" /></div>
        <div class="small muted">{{ sentenceMap.get(id)!.chinese }}</div>
        <div v-if="sentenceMap.get(id)!.accepted.length" class="tiny faint en" style="margin-top: 4px">也可以说：{{ sentenceMap.get(id)!.accepted[0] }}</div>
        <div v-if="sentenceMap.get(id)!.phraseIds.length" class="chips" style="margin-top: 6px">
          <router-link v-for="pid in sentenceMap.get(id)!.phraseIds" :key="pid" :to="`/phrase/${pid}`" class="chip outline en">{{ phraseMap.get(pid)?.phrase }}</router-link>
        </div>
      </div>
    </section>

    <section v-else-if="tab === 'dialogue'"><DialogueView :lines="sc.dialogue" /></section>

    <section v-else-if="tab === 'phrases'" class="list">
      <router-link v-for="pid in sc.phraseIds" :key="pid" :to="`/phrase/${pid}`" class="list-item">
        <div class="grow"><div class="title en">{{ phraseMap.get(pid)?.phrase }}</div><div class="sub">{{ phraseMap.get(pid)?.meaning }}</div></div>
        <span class="chip">{{ phraseMap.get(pid)?.verbId.toUpperCase() }}</span>
      </router-link>
    </section>

    <section v-else class="stack">
      <h3 class="section-title">高频名词</h3>
      <div class="chips">
        <router-link v-for="w in nouns" :key="w.id" :to="`/word/${w.id}`" class="chip en" :class="{ good: !!app.getRecord('word', w.id) }">{{ w.word }} <span class="faint" style="font-weight: 400">{{ w.meanings[0] }}</span></router-link>
      </div>
      <h3 class="section-title">动词与描述词</h3>
      <div class="chips">
        <router-link v-for="w in others" :key="w.id" :to="`/word/${w.id}`" class="chip en" :class="{ good: !!app.getRecord('word', w.id) }">{{ w.word }} <span class="faint" style="font-weight: 400">{{ w.meanings[0] }}</span></router-link>
      </div>
      <router-link :to="`/words?tag=${sc.id}`" class="btn block">查看该场景全部相关词汇</router-link>
    </section>
  </main>
  <main v-else class="page"><PageHeader title="未找到" /><div class="empty">该场景不存在</div></main>
</template>

<style scoped>
.sicon { font-size: 32px; width: 60px; height: 60px; display: grid; place-items: center; background: var(--bg-elev); border: 1px solid var(--border); border-radius: 16px; }
.seg { display: grid; grid-template-columns: repeat(4, 1fr); background: var(--bg-sunken); border-radius: 11px; padding: 3px; gap: 3px; }
.seg button { border: none; background: transparent; height: 34px; border-radius: 8px; font-size: 13px; font-weight: 550; color: var(--text-2); }
.seg button.on { background: var(--bg-elev); color: var(--text); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
</style>
