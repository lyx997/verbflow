<script setup lang="ts">
// 第二阶段：动词搭配。① 学习卡片（先看核心动词语义与搭配网络，再逐个记忆搭配）② 小测验 ③ 看结果
import { computed, ref } from 'vue'
import type { Grade } from '../../types'
import { useApp } from '../../stores/app'
import { phraseMap, verbMap } from '../../data'
import FlashCard from '../../components/FlashCard.vue'
import SpeakButton from '../../components/SpeakButton.vue'
import StageQuiz from '../../components/StageQuiz.vue'
import StageSteps from '../../components/StageSteps.vue'

const emit = defineEmits<{ (e: 'finish'): void }>()
const app = useApp()
const st = computed(() => app.session.stages.verbs)
const plan = computed(() => app.session.plan)
const requeue = ref<string[]>([])
const queue = computed(() => [
  ...plan.value.phraseIds.map((id) => ({ id, badge: app.session.learnedPhrases.includes(id) || !app.getRecord('phrase', id) ? '新搭配' : '巩固' })),
  ...plan.value.reviewPhraseIds.map((id) => ({ id, badge: '复习' })),
  ...requeue.value.map((id) => ({ id, badge: '再记一次' })),
])
const current = computed(() => queue.value[st.value.index])
const verb = computed(() => (current.value ? verbMap.get(phraseMap.get(current.value.id)!.verbId) : undefined))

const quizIds = computed(() => [...new Set([...plan.value.phraseIds, ...plan.value.reviewPhraseIds])].filter((id) => app.getRecord('phrase', id)))
const step = computed<1 | 2 | 3>(() => (current.value ? 1 : st.value.quizDone ? 3 : 2))
function relearn() {
  st.value.index = 0
  requeue.value = []
}

function onRated(g: Grade) {
  const cur = current.value
  if (g === 'again' && cur && cur.badge !== '再记一次') requeue.value.push(cur.id)
  st.value.index++
}
</script>

<template>
  <div class="stack">
    <StageSteps :step="step" />

    <template v-if="current && verb">
      <div class="tiny faint tabular">卡片 {{ st.index + 1 }} / {{ queue.length }}</div>
      <div class="bar"><i :style="{ width: (st.index / Math.max(1, queue.length)) * 100 + '%' }" /></div>
      <router-link :to="`/verb/${verb.id}`" class="card tight verb-head">
        <div class="row-between">
          <div class="row" style="gap: 6px">
            <span class="vh-verb en">{{ verb.verb.toUpperCase() }}</span>
            <span class="ipa">/{{ verb.phonetic }}/</span>
          </div>
          <SpeakButton :text="verb.verb" :slow="false" />
        </div>
        <div class="small"><b>{{ verb.meaning }}</b> <span class="faint">· {{ verb.forms }}</span></div>
        <div class="tiny muted">{{ verb.note }}</div>
        <div class="chips" style="margin-top: 6px">
          <span v-for="pid in verb.phraseIds.slice(0, 10)" :key="pid" class="chip en" :class="{ active: pid === current.id, good: !!app.getRecord('phrase', pid) && pid !== current.id }">{{ phraseMap.get(pid)?.phrase }}</span>
        </div>
      </router-link>
      <FlashCard :key="current.id + st.index" type="phrase" :id="current.id" :badge="current.badge" @rated="onRated" />
      <p class="tiny faint" style="text-align: center">自评之后会有小测验，检验是否真的记住</p>
      <button class="btn ghost sm faint" style="align-self: center" @click="emit('finish')">提前完成本阶段</button>
    </template>

    <template v-else-if="quizIds.length">
      <StageQuiz stage="verbs" :item-ids="quizIds" @finish="emit('finish')" @relearn="relearn" />
      <div v-if="st.quizDone" class="chips" style="justify-content: center">
        <router-link v-for="v in plan.verbIds" :key="v" :to="`/network?center=verb:${v}`" class="chip active">查看 {{ v.toUpperCase() }} 关系网络</router-link>
      </div>
    </template>

    <div v-else class="card raised stack" style="text-align: center; padding: 28px 18px">
      <h3>今天没有需要学习的搭配</h3>
      <button class="btn primary lg block" @click="emit('finish')">完成本阶段</button>
    </div>
  </div>
</template>

<style scoped>
.verb-head { display: flex; flex-direction: column; gap: 4px; }
.vh-verb { font-size: 22px; font-weight: 750; letter-spacing: 0.02em; color: var(--accent-text); }
</style>
