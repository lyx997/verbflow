<script setup lang="ts">
// 第三阶段：场景英语。关键词汇 → 动词搭配 → 实用句子（自评会说/不熟）→ 情景对话
import { computed, ref } from 'vue'
import { useApp } from '../../stores/app'
import { phraseMap, sceneMap, sentenceMap, wordMap } from '../../data'
import SpeakButton from '../../components/SpeakButton.vue'
import Icon from '../../components/Icon.vue'
import DialogueView from '../../components/DialogueView.vue'

const emit = defineEmits<{ (e: 'finish'): void }>()
const app = useApp()
const scene = computed(() => sceneMap.get(app.session.plan.sceneId)!)
const tab = ref<'words' | 'sentences' | 'dialogue'>('words')
const sentences = computed(() => scene.value.sentenceIds.map((id) => sentenceMap.get(id)!))
const todayWords = computed(() => new Set([...app.session.plan.newWordIds, ...app.session.learnedWords]))
const todayPhrases = computed(() => new Set(app.session.plan.phraseIds))
const revealed = ref<string[]>([])
const rated = computed(() => sentences.value.filter((s) => app.session.reviewedItems.includes('sentence:' + s.id)).length)

function rateSentence(id: string, ok: boolean) {
  app.rate('sentence', id, ok ? 'good' : 'hard')
}
function toggle(id: string) {
  const i = revealed.value.indexOf(id)
  if (i >= 0) revealed.value.splice(i, 1)
  else revealed.value.push(id)
}
function status(id: string) {
  if (!app.session.reviewedItems.includes('sentence:' + id)) return null
  return (app.getRecord('sentence', id)?.masteryLevel ?? 0) >= 2 ? 'ok' : 'weak'
}
</script>

<template>
  <div class="stack">
    <div class="card scene-head">
      <div class="row" style="gap: 12px">
        <div class="scene-icon">{{ scene.icon }}</div>
        <div class="grow">
          <h2 style="font-size: 19px">{{ scene.name }}</h2>
          <div class="tiny faint en">{{ scene.nameEn }}</div>
        </div>
        <router-link :to="`/network?center=scene:${scene.id}`" class="icon-btn" aria-label="场景关系网络"><Icon name="network" /></router-link>
      </div>
      <div class="small muted" style="margin-top: 8px">{{ scene.description }}</div>
    </div>

    <div class="seg">
      <button :class="{ on: tab === 'words' }" @click="tab = 'words'">词汇与搭配</button>
      <button :class="{ on: tab === 'sentences' }" @click="tab = 'sentences'">实用句子 <span class="tiny faint">{{ rated }}/{{ sentences.length }}</span></button>
      <button :class="{ on: tab === 'dialogue' }" @click="tab = 'dialogue'">情景对话</button>
    </div>

    <template v-if="tab === 'words'">
      <h3 class="section-title">高频词汇 <span class="faint">· 高亮为今天学过的词</span></h3>
      <div class="chips">
        <router-link v-for="id in scene.wordIds" :key="id" :to="`/word/${id}`" class="chip en" :class="{ active: todayWords.has(id), good: !todayWords.has(id) && !!app.getRecord('word', id) }">
          {{ wordMap.get(id)?.word }} <span class="faint" style="font-weight: 400">{{ wordMap.get(id)?.meanings[0] }}</span>
        </router-link>
      </div>
      <h3 class="section-title">常用动词搭配</h3>
      <div class="list">
        <router-link v-for="pid in scene.phraseIds.slice(0, 14)" :key="pid" :to="`/phrase/${pid}`" class="list-item">
          <div class="grow">
            <div class="title en">{{ phraseMap.get(pid)?.phrase }} <span v-if="todayPhrases.has(pid)" class="chip active" style="height: 20px; font-size: 11px">今日</span></div>
            <div class="sub">{{ phraseMap.get(pid)?.meaning }}</div>
          </div>
          <SpeakButton :text="phraseMap.get(pid)!.phrase" :slow="false" />
        </router-link>
      </div>
      <button class="btn soft block" @click="tab = 'sentences'">下一步：实用句子</button>
    </template>

    <template v-else-if="tab === 'sentences'">
      <p class="tiny faint">先看中文，试着自己说出英文，再点开核对，并诚实地标记“会说 / 不熟”。</p>
      <div v-for="s in sentences" :key="s.id" class="card tight sent" :class="status(s.id)">
        <div class="row-between" style="align-items: flex-start">
          <div class="grow" role="button" @click="toggle(s.id)">
            <div class="sent-zh">{{ s.chinese }}</div>
            <div v-if="revealed.includes(s.id)" class="en sent-en">{{ s.english }}</div>
            <div v-else class="tiny faint">点击显示英文</div>
          </div>
          <SpeakButton :text="s.english" />
        </div>
        <div v-if="revealed.includes(s.id)" class="row" style="gap: 8px; margin-top: 8px">
          <div class="chips grow">
            <router-link v-for="pid in s.phraseIds.slice(0, 3)" :key="pid" :to="`/phrase/${pid}`" class="chip outline en">{{ phraseMap.get(pid)?.phrase }}</router-link>
          </div>
          <button class="btn sm warn" @click="rateSentence(s.id, false)">不熟</button>
          <button class="btn sm good" @click="rateSentence(s.id, true)">会说</button>
        </div>
      </div>
      <button class="btn soft block" @click="tab = 'dialogue'">下一步：情景对话</button>
    </template>

    <template v-else>
      <DialogueView :lines="scene.dialogue" />
      <button class="btn primary lg block" @click="emit('finish')">完成本阶段</button>
    </template>

    <button v-if="tab !== 'dialogue'" class="btn ghost sm faint" style="align-self: center" @click="emit('finish')">提前完成本阶段</button>
  </div>
</template>

<style scoped>
.scene-icon { font-size: 30px; width: 52px; height: 52px; display: grid; place-items: center; background: var(--bg-sunken); border-radius: 14px; }
.seg { display: grid; grid-template-columns: repeat(3, 1fr); background: var(--bg-sunken); border-radius: 11px; padding: 3px; gap: 3px; }
.seg button { border: none; background: transparent; height: 34px; border-radius: 8px; font-size: 13px; font-weight: 550; color: var(--text-2); }
.seg button.on { background: var(--bg-elev); color: var(--text); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
.sent { cursor: pointer; }
.sent.ok { border-left: 3px solid var(--good); }
.sent.weak { border-left: 3px solid var(--warn); }
.sent-zh { font-weight: 560; }
.sent-en { font-size: 16px; margin-top: 4px; color: var(--accent-text); }
</style>
