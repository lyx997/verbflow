<script setup lang="ts">
// 动词页：核心动词网格，每个动词显示已学搭配进度；入口到关系网络
import { computed, ref } from 'vue'
import { coreVerbs, phraseMap, phrases, stats } from '../data'
import { isMastered } from '../engine/srs'
import { useApp } from '../stores/app'
import Icon from '../components/Icon.vue'

const app = useApp()
const q = ref('')
function progress(id: string) {
  const v = coreVerbs.find((x) => x.id === id)!
  const learned = v.phraseIds.filter((p) => app.getRecord('phrase', p)).length
  const mastered = v.phraseIds.filter((p) => isMastered(app.getRecord('phrase', p))).length
  return { learned, mastered, total: v.phraseIds.length }
}
const filtered = computed(() => {
  const t = q.value.trim().toLowerCase()
  if (!t) return null
  return phrases.filter((p) => p.phrase.toLowerCase().includes(t) || p.meaning.includes(t)).slice(0, 30)
})
const learnedTotal = computed(() => phrases.filter((p) => app.getRecord('phrase', p.id)).length)
</script>

<template>
  <main class="page stack">
    <header class="row-between">
      <h1 style="font-size: 24px">动词</h1>
      <router-link to="/network" class="btn sm soft"><Icon name="network" :size="16" /> 词汇网络</router-link>
    </header>
    <p class="small muted">VerbFlow 以 {{ stats.coreVerbs }} 个核心动词为骨架，收录 {{ stats.phrases }} 个真实常用搭配。你已学习 {{ learnedTotal }} 个。</p>

    <div class="search">
      <Icon name="search" :size="18" class="faint" />
      <input v-model="q" class="grow" placeholder="搜索搭配，如 take a break / 休息" type="search" />
    </div>

    <div v-if="filtered" class="list">
      <router-link v-for="p in filtered" :key="p.id" :to="`/phrase/${p.id}`" class="list-item">
        <div class="grow"><div class="title en">{{ p.phrase }}</div><div class="sub">{{ p.meaning }}</div></div>
        <span class="chip">{{ p.verbId.toUpperCase() }}</span>
      </router-link>
      <div v-if="!filtered.length" class="empty">没有找到匹配的搭配</div>
    </div>

    <div v-else class="vgrid">
      <router-link v-for="v in coreVerbs" :key="v.id" :to="`/verb/${v.id}`" class="vcard card-link">
        <div class="row-between">
          <span class="vword en">{{ v.verb.toUpperCase() }}</span>
          <span class="tiny faint tabular">{{ progress(v.id).learned }}/{{ progress(v.id).total }}</span>
        </div>
        <div class="tiny muted vmean">{{ v.meaning }}</div>
        <div class="tiny faint en vex">{{ v.phraseIds.slice(0, 2).map((p) => phraseMap.get(p)?.phrase).join(' · ') }}</div>
        <div class="bar" style="height: 3px; margin-top: 8px"><i :style="{ width: (progress(v.id).learned / progress(v.id).total) * 100 + '%' }" /></div>
      </router-link>
    </div>

    <router-link to="/words?group=verb" class="card card-link row-between">
      <div><div style="font-weight: 600">全部 {{ stats.verbs }} 个高频动词</div><div class="tiny faint">在词汇库中按动词浏览</div></div>
      <Icon name="right" class="faint" />
    </router-link>
  </main>
</template>

<style scoped>
.search { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 14px; border-radius: 12px; background: var(--bg-elev); border: 1px solid var(--border); }
.search input { border: none; outline: none; background: transparent; height: 100%; }
.vgrid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
@media (min-width: 560px) { .vgrid { grid-template-columns: repeat(3, 1fr); } }
.vcard { padding: 12px 14px; border-radius: var(--radius); background: var(--bg-elev); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.vword { font-size: 18px; font-weight: 750; letter-spacing: 0.02em; color: var(--accent-text); }
.vmean, .vex { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
