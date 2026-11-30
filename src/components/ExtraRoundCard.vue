<script setup lang="ts">
// 今天的四个阶段都完成后出现：觉得压力不大，可以提前学下一天的内容
import { useRouter } from 'vue-router'
import { useApp } from '../stores/app'
import Icon from './Icon.vue'

const app = useApp()
const router = useRouter()

function go() {
  const ok = window.confirm('开始学习下一天的内容？\n\n会生成一份新的 30 分钟计划（新单词、新动词搭配、新场景）。今天已经学完的内容和报告都会保留。')
  if (ok && app.startExtraRound()) router.push('/study')
}
</script>

<template>
  <section class="card extra stack" style="gap: 8px">
    <div class="row" style="gap: 8px">
      <Icon name="plus" :size="18" style="color: var(--accent)" />
      <b>还有余力？再学一天</b>
    </div>
    <p class="small muted">
      提前学习下一天的内容：新单词、新动词搭配、新场景，约 {{ Math.round(app.totalPlannedMs / 60000) }} 分钟。今天学过的会照常安排复习；学得多，之后每天要复习的也会多一些。
    </p>
    <button class="btn block" @click="go"><Icon name="play" :size="16" /> 再学一天的内容</button>
  </section>
</template>

<style scoped>
.extra { border-style: dashed; }
</style>
