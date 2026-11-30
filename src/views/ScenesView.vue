<script setup lang="ts">
import { scenes } from '../data'
import { useApp } from '../stores/app'
import Icon from '../components/Icon.vue'

const app = useApp()
function progress(id: string) {
  const sc = scenes.find((s) => s.id === id)!
  const done = sc.sentenceIds.filter((sid) => (app.getRecord('sentence', sid)?.masteryLevel ?? 0) >= 2).length
  return done / sc.sentenceIds.length
}
</script>

<template>
  <main class="page stack">
    <header><h1 style="font-size: 24px">场景</h1></header>
    <p class="small muted">{{ scenes.length }} 个真实生活场景，每个场景都把高频名词、动词搭配、实用句子和情景对话连在一起。</p>
    <router-link v-for="s in scenes" :key="s.id" :to="`/scene/${s.id}`" class="card card-link scard">
      <div class="sicon">{{ s.icon }}</div>
      <div class="grow" style="min-width: 0">
        <div class="row-between">
          <span style="font-weight: 650">{{ s.name }}</span>
          <span v-if="app.session.plan.sceneId === s.id" class="chip active">今日场景</span>
        </div>
        <div class="tiny faint en">{{ s.nameEn }}</div>
        <div class="tiny muted desc">{{ s.description }}</div>
        <div class="row" style="gap: 8px; margin-top: 6px">
          <div class="bar grow" style="height: 4px"><i :style="{ width: progress(s.id) * 100 + '%' }" /></div>
          <span class="tiny faint tabular">{{ s.sentenceIds.length }} 句 · {{ s.wordIds.length }} 词</span>
        </div>
      </div>
      <Icon name="right" :size="16" class="faint" />
    </router-link>
  </main>
</template>

<style scoped>
.scard { display: flex; align-items: center; gap: 14px; }
.sicon { font-size: 26px; width: 48px; height: 48px; flex-shrink: 0; display: grid; place-items: center; background: var(--bg-sunken); border-radius: 13px; }
.desc { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
