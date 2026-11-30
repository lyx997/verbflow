<script setup lang="ts">
// 第一阶段：高频词汇。① 学习卡片（新词 → 到期复习，答“忘记”的词本阶段末尾再出现一次）
// ② 小测验：检验刚学的词是否真的记住  ③ 看结果
import { computed, ref } from 'vue'
import type { Grade } from '../../types'
import { useApp } from '../../stores/app'
import { wordMap, POS_LABELS } from '../../data'
import FlashCard from '../../components/FlashCard.vue'
import StageQuiz from '../../components/StageQuiz.vue'
import StageSteps from '../../components/StageSteps.vue'
import Icon from '../../components/Icon.vue'

const emit = defineEmits<{ (e: 'finish'): void }>()
const app = useApp()
const st = computed(() => app.session.stages.vocab)
const plan = computed(() => app.session.plan)
const requeue = ref<string[]>([])
const queue = computed(() => [
  ...plan.value.newWordIds.map((id) => ({ id, badge: '新词' })),
  ...plan.value.reviewWordIds.map((id) => ({ id, badge: '复习' })),
  ...requeue.value.map((id) => ({ id, badge: '再记一次' })),
])
const current = computed(() => queue.value[st.value.index])
const showList = ref(false)
/** 测验范围：今天卡片里学过/复习过的词 */
const quizIds = computed(() => [...new Set([...plan.value.newWordIds, ...plan.value.reviewWordIds])].filter((id) => app.getRecord('word', id)))
const step = computed<1 | 2 | 3>(() => (current.value ? 1 : st.value.quizDone ? 3 : 2))

function onRated(g: Grade) {
  const cur = current.value
  if (g === 'again' && cur && cur.badge !== '再记一次') requeue.value.push(cur.id)
  st.value.index++
}
function relearn() {
  st.value.index = 0
  requeue.value = []
}
</script>

<template>
  <div class="stack">
    <StageSteps :step="step" />

    <template v-if="current">
      <div class="row-between">
        <div class="tiny faint tabular">卡片 {{ st.index + 1 }} / {{ queue.length }}</div>
        <button class="btn ghost sm" @click="showList = !showList"><Icon name="list" :size="15" /> {{ showList ? '收起' : '今日词表' }}</button>
      </div>
      <div class="bar"><i :style="{ width: (st.index / Math.max(1, queue.length)) * 100 + '%' }" /></div>

      <div v-if="showList" class="list">
        <router-link v-for="(q, i) in queue" :key="q.id + i" :to="`/word/${q.id}`" class="list-item">
          <div class="grow">
            <div class="title en">{{ wordMap.get(q.id)?.word }} <span class="tiny faint">{{ POS_LABELS[wordMap.get(q.id)!.partOfSpeech] }}</span></div>
            <div class="sub">{{ wordMap.get(q.id)?.meanings.join('；') }}</div>
          </div>
          <span class="chip" :class="{ active: q.badge === '新词', good: i < st.index }">{{ i < st.index ? '已学' : q.badge }}</span>
        </router-link>
      </div>

      <FlashCard :key="current.id + st.index" type="word" :id="current.id" :badge="current.badge" @rated="onRated" />
      <p class="tiny faint" style="text-align: center">自评之后会有小测验，检验是否真的记住</p>
      <button class="btn ghost sm faint" style="align-self: center" @click="emit('finish')">提前完成本阶段</button>
    </template>

    <StageQuiz v-else-if="quizIds.length" stage="vocab" :item-ids="quizIds" @finish="emit('finish')" @relearn="relearn" />

    <div v-else class="card raised stack" style="text-align: center; padding: 28px 18px">
      <h3>今天没有需要学习的单词</h3>
      <button class="btn primary lg block" @click="emit('finish')">完成本阶段</button>
    </div>
  </div>
</template>
