<script setup lang="ts">
// 动词详情：以动词为中心的搭配树，展示每个搭配的掌握程度
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { phraseMap, sceneMap, verbMap, wordMap } from '../data'
import { useApp } from '../stores/app'
import PageHeader from '../components/PageHeader.vue'
import SpeakButton from '../components/SpeakButton.vue'
import MasteryDots from '../components/MasteryDots.vue'
import Icon from '../components/Icon.vue'

const route = useRoute()
const app = useApp()
const v = computed(() => verbMap.get(route.params.id as string))
const list = computed(() => (v.value ? v.value.phraseIds.map((id) => phraseMap.get(id)!) : []))
const sceneIds = computed(() => [...new Set(list.value.flatMap((p) => p.sceneIds))])
const word = computed(() => (v.value?.wordId ? wordMap.get(v.value.wordId) : undefined))
</script>

<template>
  <main v-if="v" class="page stack-lg">
    <PageHeader>
      <router-link :to="`/network?center=verb:${v.id}`" class="icon-btn" aria-label="关系网络"><Icon name="network" :size="21" /></router-link>
    </PageHeader>

    <section class="stack" style="gap: 6px">
      <div class="row" style="gap: 4px">
        <h1 class="en vtitle">{{ v.verb.toUpperCase() }}</h1>
        <SpeakButton :text="v.verb" />
      </div>
      <div class="row wrap" style="gap: 8px"><span class="ipa">/{{ v.phonetic }}/</span><span class="chip en">{{ v.forms }}</span></div>
      <div style="font-size: 17px; font-weight: 600">{{ v.meaning }}</div>
      <p class="small muted">{{ v.note }}</p>
      <div class="row" style="gap: 8px; margin-top: 6px">
        <router-link :to="`/practice?verb=${v.id}`" class="btn primary sm"><Icon name="pencil" :size="15" /> 练习 {{ v.verb.toUpperCase() }} 的搭配</router-link>
        <router-link v-if="word" :to="`/word/${word.id}`" class="btn sm">单词详情</router-link>
      </div>
    </section>

    <section class="stack">
      <h3 class="section-title">搭配网络 · {{ list.length }} 个</h3>
      <div class="tree card">
        <div class="tree-root en">{{ v.verb.toUpperCase() }}</div>
        <router-link v-for="(p, i) in list" :key="p.id" :to="`/phrase/${p.id}`" class="tree-item" :class="{ last: i === list.length - 1 }">
          <div class="grow" style="min-width: 0">
            <div class="row" style="gap: 6px"><span class="en" style="font-weight: 600">{{ p.phrase }}</span><span class="small muted">{{ p.meaning }}</span></div>
            <div class="tiny faint en ex">{{ p.examples[0]?.en }}</div>
          </div>
          <MasteryDots v-if="app.getRecord('phrase', p.id)" :level="app.getRecord('phrase', p.id)!.masteryLevel" />
          <span v-else class="tiny faint">未学</span>
        </router-link>
      </div>
    </section>

    <section class="stack">
      <h3 class="section-title">常用场景</h3>
      <div class="chips">
        <router-link v-for="s in sceneIds" :key="s" :to="`/scene/${s}`" class="chip active">{{ sceneMap.get(s)?.icon }} {{ sceneMap.get(s)?.name }}</router-link>
      </div>
    </section>
  </main>
  <main v-else class="page"><PageHeader title="未找到" /><div class="empty">该动词不在核心动词库中</div></main>
</template>

<style scoped>
.vtitle { font-size: 36px; font-weight: 750; letter-spacing: 0.02em; color: var(--accent-text); }
.tree { padding: 12px 10px; }
.tree-root { font-weight: 750; font-size: 16px; padding: 0 6px 6px; color: var(--accent-text); }
.tree-item { position: relative; display: flex; align-items: center; gap: 8px; padding: 7px 6px 7px 30px; border-radius: 8px; }
.tree-item::before { content: ''; position: absolute; left: 14px; top: 0; bottom: 0; border-left: 1.5px solid var(--border-strong); }
.tree-item.last::before { bottom: 50%; }
.tree-item::after { content: ''; position: absolute; left: 14px; top: 50%; width: 10px; border-top: 1.5px solid var(--border-strong); }
.tree-item:active { background: var(--bg-sunken); }
@media (hover: hover) { .tree-item:hover { background: var(--bg-sunken); } }
.ex { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
