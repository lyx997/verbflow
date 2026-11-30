<script setup lang="ts">
import { computed } from 'vue'
import { useApp } from '../stores/app'
import { CATEGORY_LABELS } from '../engine/judge'
import { categoryCounts, openErrors, recentErrors } from '../engine/weakness'
import { itemLabel } from '../data'
import Icon from '../components/Icon.vue'

const app = useApp()
// 只统计还没改正的错误：之后连续答对 2 次的错误不再计入
const open = computed(() => openErrors(app.data, app.now, 30))
const cats = computed(() => categoryCounts(open.value).slice(0, 4))
const fixed = computed(() => recentErrors(app.data.errors, app.now, 30).length - open.value.length)
const favs = computed(() => app.data.favorites.slice(-6).reverse())
const drills = ['listening', 'preposition', 'collocation', 'spelling', 'order'] as const
</script>

<template>
  <main class="page stack-lg">
    <header class="row-between">
      <h1 style="font-size: 24px">我的</h1>
      <router-link to="/settings" class="icon-btn" aria-label="设置"><Icon name="settings" :size="22" /></router-link>
    </header>

    <section class="card raised profile">
      <div class="grid-3">
        <div><div class="big-num">{{ app.streak }}</div><div class="tiny faint">连续天数</div></div>
        <div><div class="big-num">{{ app.totals.totalMinutes }}</div><div class="tiny faint">累计分钟</div></div>
        <div><div class="big-num">{{ app.totals.days }}</div><div class="tiny faint">学习天数</div></div>
      </div>
      <div class="grid-3" style="margin-top: 14px">
        <div><div class="big-num">{{ app.totals.wordsLearned }}</div><div class="tiny faint">已学单词</div></div>
        <div><div class="big-num">{{ app.masteredWords }}</div><div class="tiny faint">已掌握</div></div>
        <div><div class="big-num">{{ app.totals.phrasesLearned }}</div><div class="tiny faint">已学搭配</div></div>
      </div>
    </section>

    <section class="list">
      <router-link :to="`/report/${app.today}`" class="list-item"><Icon name="chart" class="faint" /><span class="grow">今日学习报告</span><Icon name="right" :size="16" class="faint" /></router-link>
      <router-link to="/stats" class="list-item"><Icon name="clock" class="faint" /><span class="grow">学习统计（7 天 / 30 天 / 累计）</span><Icon name="right" :size="16" class="faint" /></router-link>
      <router-link to="/review" class="list-item"><Icon name="refresh" class="faint" /><span class="grow">复习到期内容</span><span class="chip" :class="{ active: app.dueCount }">{{ app.dueCount }}</span></router-link>
      <router-link to="/network" class="list-item"><Icon name="network" class="faint" /><span class="grow">词汇关系网络</span><Icon name="right" :size="16" class="faint" /></router-link>
    </section>

    <section class="stack">
      <h3 class="section-title">薄弱点追踪 · 最近 30 天</h3>
      <div v-if="cats.length" class="list">
        <router-link v-for="c in cats" :key="c.category" :to="`/practice?focus=${c.category}`" class="list-item">
          <span class="grow">{{ c.label }}</span><span class="chip bad">待改正 {{ c.count }}</span><span class="tiny" style="color: var(--accent-text)">专项练习</span>
        </router-link>
      </div>
      <div v-else class="card empty">{{ fixed ? '最近的错误都已改正，保持住！' : '还没有错误记录。完成“主动表达”练习后，这里会显示你的薄弱点。' }}</div>
      <div v-if="fixed" class="tiny faint">已改正 {{ fixed }} 处错误（之后连续答对 2 次即算改正，不再计入）</div>
      <div v-if="app.weakPhrases.length" class="chips">
        <router-link v-for="r in app.weakPhrases" :key="r.id" :to="itemLabel(r.id).route" class="chip warn en">{{ itemLabel(r.id).title }}</router-link>
      </div>
      <div class="grid-2">
        <router-link to="/practice?focus=weak" class="btn soft">薄弱点综合练习</router-link>
        <router-link v-for="d in drills.slice(0, 1)" :key="d" :to="`/practice?focus=${d}`" class="btn">{{ CATEGORY_LABELS[d] }}专项</router-link>
      </div>
      <div class="chips">
        <router-link v-for="d in drills.slice(1)" :key="d" :to="`/practice?focus=${d}`" class="chip outline">{{ CATEGORY_LABELS[d] }}专项</router-link>
      </div>
    </section>

    <section class="stack">
      <div class="row-between"><h3 class="section-title">我的收藏</h3><router-link to="/words?filter=fav" class="tiny faint">收藏的单词 →</router-link></div>
      <div v-if="favs.length" class="list">
        <router-link v-for="k in favs" :key="k" :to="itemLabel(k).route" class="list-item">
          <div class="grow"><div class="title en">{{ itemLabel(k).title }}</div><div class="sub">{{ itemLabel(k).sub }}</div></div>
          <Icon name="star" :size="15" style="color: var(--warn); fill: currentColor" />
        </router-link>
      </div>
      <div v-else class="card empty">在单词或搭配卡片上点 ☆ 即可收藏</div>
    </section>

    <section class="list">
      <router-link to="/settings" class="list-item"><Icon name="settings" class="faint" /><span class="grow">设置、学习时长、语音</span><Icon name="right" :size="16" class="faint" /></router-link>
      <router-link to="/settings#backup" class="list-item"><Icon name="download" class="faint" /><span class="grow">备份与恢复（JSON）</span><Icon name="right" :size="16" class="faint" /></router-link>
    </section>
    <p class="tiny faint" style="text-align: center">所有学习数据只保存在这台设备的浏览器中。</p>
  </main>
</template>

<style scoped>
.profile { text-align: center; }
</style>
