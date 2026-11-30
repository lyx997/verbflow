<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useApp } from '../stores/app'
import { sentenceOfDay, STAGES } from '../engine/planner'
import { history } from '../engine/report'
import { itemLabel, sceneMap, verbMap } from '../data'
import ProgressRing from '../components/ProgressRing.vue'
import SpeakButton from '../components/SpeakButton.vue'
import Icon from '../components/Icon.vue'
import ExtraRoundCard from '../components/ExtraRoundCard.vue'

const app = useApp()
const router = useRouter()
const s = computed(() => app.session)
const plan = computed(() => s.value.plan)
const scene = computed(() => sceneMap.get(plan.value.sceneId)!)
const daily = computed(() => sentenceOfDay(app.today))
const allDone = computed(() => s.value.completedStages.length === 4)
const started = computed(() => Object.values(s.value.stages).some((x) => x.elapsedMs > 0 || x.done))
const nextStage = computed(() => STAGES.find((x) => !s.value.stages[x.id].done))
const remainingMin = computed(() => Math.ceil(app.remainingMs / 60000))

const dateText = computed(() => {
  const d = new Date(app.today + 'T00:00:00')
  const w = '日一二三四五六'[d.getDay()]
  return `${d.getMonth() + 1}月${d.getDate()}日 · 周${w}`
})
const recent = computed(() => history(app.data, 7, app.now).slice().reverse().filter((d) => d.minutes > 0 || d.completed).slice(0, 4))

function start() {
  if (allDone.value) router.push(`/report/${app.today}`)
  else router.push(nextStage.value ? `/study/${nextStage.value.id}` : '/study')
}
const logoUrl = import.meta.env.BASE_URL + 'icon.svg'
</script>

<template>
  <main class="page stack-lg">
    <header class="row-between">
      <div class="row" style="gap: 10px">
        <img :src="logoUrl" width="30" height="30" alt="" class="logo" />
        <div>
          <div class="brand">VerbFlow</div>
          <div class="tiny faint">{{ dateText }}</div>
        </div>
      </div>
      <div class="streak" :title="`连续学习 ${app.streak} 天`">
        <Icon name="flame" :size="17" />
        <span class="tabular">{{ app.streak }}</span><span class="tiny">天</span>
      </div>
    </header>

    <!-- 今日 30 分钟任务 -->
    <section class="card raised today">
      <div class="row" style="gap: 18px; align-items: center">
        <ProgressRing :value="app.dayProgress" :size="118" :stroke="9">
          <div class="big-num">{{ Math.round(app.dayProgress * 100) }}<span style="font-size: 14px">%</span></div>
          <div class="tiny faint">{{ allDone ? '今日完成' : `剩余 ${remainingMin} 分` }}</div>
        </ProgressRing>
        <div class="grow stack" style="gap: 8px">
          <div>
            <div class="tiny faint">{{ app.round > 1 ? `加学 · 第 ${app.round} 轮` : '今日' }} {{ Math.round(app.totalPlannedMs / 60000) }} 分钟学习</div>
            <div class="today-title">{{ allDone ? (app.round > 1 ? `第 ${app.round} 轮也完成了` : '今天的任务完成了') : started ? '继续学习' : app.round > 1 ? '开始加学的一天' : '开始今天的学习' }}</div>
          </div>
          <div class="stage-dots">
            <router-link v-for="st in STAGES" :key="st.id" :to="`/study/${st.id}`" class="sd" :class="{ done: s.stages[st.id].done, active: nextStage?.id === st.id && !allDone }">
              <i />{{ st.name }}
            </router-link>
          </div>
        </div>
      </div>
      <button class="btn primary lg block" style="margin-top: 16px" @click="start">
        <Icon :name="allDone ? 'chart' : 'play'" :size="18" />
        {{ allDone ? '查看今日学习报告' : started ? `继续：${nextStage?.name}` : '开始学习' }}
      </button>
      <div class="today-meta tiny faint">
        <span>{{ plan.newWordIds.length }} 个新词</span>
        <span>{{ plan.verbIds.map((v) => v.toUpperCase()).join(' · ') }}</span>
        <span>{{ scene.icon }} {{ scene.name }}</span>
      </div>
    </section>

    <ExtraRoundCard v-if="allDone" />

    <!-- 指标 -->
    <section class="grid-2">
      <router-link to="/review" class="card card-link metric">
        <div class="tiny faint">今日待复习</div>
        <div class="big-num" :class="{ hl: app.dueCount > 0 }">{{ app.dueCount }}</div>
        <div class="bar good" style="margin-top: 8px"><i :style="{ width: app.reviewCompletion * 100 + '%' }" /></div>
        <div class="tiny faint" style="margin-top: 4px">复习完成率 {{ Math.round(app.reviewCompletion * 100) }}%</div>
      </router-link>
      <router-link to="/study/vocab" class="card card-link metric">
        <div class="tiny faint">今日新词</div>
        <div class="big-num">{{ s.learnedWords.length }}<span class="faint" style="font-size: 15px"> / {{ plan.newWordIds.length }}</span></div>
        <div class="bar" style="margin-top: 8px"><i :style="{ width: (s.learnedWords.length / Math.max(1, plan.newWordIds.length)) * 100 + '%' }" /></div>
        <div class="tiny faint" style="margin-top: 4px">名词 · 动词 · 其他</div>
      </router-link>
      <router-link to="/words?filter=mastered" class="card card-link metric">
        <div class="tiny faint">已掌握词汇</div>
        <div class="big-num">{{ app.masteredWords }}</div>
        <div class="tiny faint" style="margin-top: 4px">已学习 {{ app.totals.wordsLearned }} 个</div>
      </router-link>
      <router-link to="/practice?focus=weak" class="card card-link metric">
        <div class="tiny faint">薄弱搭配</div>
        <div class="big-num">{{ app.weakPhrases.length }}</div>
        <div class="tiny faint ellipsis" style="margin-top: 4px">{{ app.weakPhrases.length ? itemLabel(app.weakPhrases[0].id).title : '暂无，保持住' }}</div>
      </router-link>
    </section>

    <!-- 最近学习的动词 -->
    <section v-if="app.recentVerbs.length" class="stack">
      <div class="row-between"><h3 class="section-title">最近学习的动词</h3><router-link to="/verbs" class="tiny faint">全部 →</router-link></div>
      <div class="scroll-x">
        <router-link v-for="v in app.recentVerbs" :key="v" :to="`/verb/${v}`" class="verb-pill">
          <span class="en">{{ v.toUpperCase() }}</span>
          <span class="tiny faint">{{ verbMap.get(v)?.meaning.split('；')[0] }}</span>
        </router-link>
      </div>
    </section>

    <!-- 每日一句 -->
    <section class="card daily">
      <div class="row-between"><span class="tiny faint">每日一句 · {{ sceneMap.get(daily.sceneId)?.name }}</span><SpeakButton :text="daily.english" /></div>
      <div class="daily-en en">{{ daily.english }}</div>
      <div class="muted small">{{ daily.chinese }}</div>
    </section>

    <!-- 最近学习记录 -->
    <section class="stack">
      <div class="row-between"><h3 class="section-title">最近学习记录</h3><router-link to="/stats" class="tiny faint">统计 →</router-link></div>
      <div v-if="recent.length" class="list">
        <router-link v-for="d in recent" :key="d.date" :to="`/report/${d.date}`" class="list-item">
          <div class="grow">
            <div class="title tabular">{{ d.date }}</div>
            <div class="sub">{{ d.minutes }} 分钟 · 新词 {{ d.newWords }} · 搭配 {{ d.newPhrases }}<template v-if="d.accuracy != null"> · 正确率 {{ Math.round(d.accuracy * 100) }}%</template></div>
          </div>
          <span v-if="d.completed" class="chip good">完成</span>
          <Icon name="right" :size="16" class="faint" />
        </router-link>
      </div>
      <div v-else class="card empty">还没有学习记录。完成第一个阶段后，这里会显示你的学习轨迹。</div>
    </section>
  </main>
</template>

<style scoped>
.logo { border-radius: 8px; }
.brand { font-weight: 700; font-size: 17px; letter-spacing: -0.02em; }
.streak { display: flex; align-items: center; gap: 3px; padding: 6px 12px; border-radius: 999px; background: var(--warn-soft); color: var(--warn); font-weight: 650; }
.today-title { font-size: 18px; font-weight: 650; }
.stage-dots { display: flex; flex-direction: column; gap: 4px; }
.sd { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-2); }
.sd i { width: 8px; height: 8px; border-radius: 50%; border: 1.5px solid var(--border-strong); }
.sd.done { color: var(--text-3); text-decoration: line-through; }
.sd.done i { background: var(--good); border-color: var(--good); }
.sd.active { color: var(--text); font-weight: 600; }
.sd.active i { border-color: var(--accent); background: var(--accent-soft); }
.today-meta { display: flex; justify-content: center; gap: 12px; margin-top: 10px; flex-wrap: wrap; }
.metric .big-num { margin-top: 4px; }
.big-num.hl { color: var(--accent); }
.ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.verb-pill { display: flex; flex-direction: column; min-width: 92px; padding: 10px 14px; border-radius: 12px; background: var(--bg-elev); border: 1px solid var(--border); font-weight: 650; flex-shrink: 0; }
.daily { display: flex; flex-direction: column; gap: 4px; background: linear-gradient(135deg, var(--accent-soft), var(--bg-elev) 70%); }
.daily-en { font-size: 18px; font-weight: 600; margin-top: 2px; }
</style>
