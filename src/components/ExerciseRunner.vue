<script setup lang="ts">
// 主动表达练习：翻译 / 排序 / 填空 / 场景补全 / 中文回忆，提交后给出判题反馈
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Exercise, QuizStage } from '../types'
import type { JudgeResult } from '../engine/judge'
import { CATEGORY_LABELS } from '../engine/judge'
import { useApp } from '../stores/app'
import Icon from './Icon.vue'
import SpeakButton from './SpeakButton.vue'
import MicButton from './MicButton.vue'

const props = defineProps<{ exercise: Exercise; practice?: boolean; quiz?: QuizStage }>()
const emit = defineEmits<{ (e: 'next', verdict: JudgeResult['verdict']): void }>()
const app = useApp()

const input = ref('')
const picked = ref<number[]>([]) // 排序题：已选择的词块下标
const result = ref<JudgeResult | null>(null)
const submitting = ref(false)
let resultAt = 0
const showHint = ref(false)
const inputEl = ref<HTMLTextAreaElement | HTMLInputElement | null>(null)

const KIND_LABEL: Record<Exercise['kind'], string> = {
  translate: '中译英', order: '单词排序', fill: '选择正确的词', complete: '场景补全', recall: '中文回忆英文', dictation: '听写',
}
const isDict = computed(() => props.exercise.kind === 'dictation')
// ---- 语音输入：说英文实时转成文字，填进输入框（接在已输入内容后面），确认后再点“检查” ----
// 单词拼写题不提供（语音识别会直接给出正确拼写）
const voiceAllowed = computed(() => !(props.exercise.kind === 'recall' && props.exercise.itemType === 'word'))
let voiceBase = ''
const voiceMsg = ref('')
const micState = ref<'idle' | 'starting' | 'loading' | 'listening' | 'hearing' | 'transcribing'>('idle')
const micProgress = ref(0)
const liveFinal = ref('')
const liveInterim = ref('')
const liveWords = computed(() => [
  ...liveFinal.value.split(' ').filter(Boolean).map((w) => ({ w, done: true })),
  ...liveInterim.value.split(' ').filter(Boolean).map((w) => ({ w, done: false })),
])
function onVoiceStart() {
  voiceBase = input.value.trim()
  voiceMsg.value = ''
  liveFinal.value = ''
  liveInterim.value = ''
}
function onVoiceText(fin: string, interim: string) {
  liveFinal.value = fin
  liveInterim.value = interim
  const spoken = [fin, interim].filter(Boolean).join(' ')
  input.value = [voiceBase, spoken].filter(Boolean).join(' ')
}
function onVoiceEnd(got: boolean) {
  liveInterim.value = ''
  if (got) nextTick(() => inputEl.value?.focus({ preventScroll: true }))
}
function onVoiceError(m: string) {
  voiceMsg.value = m
}
/** 听写：播放次数；提示分两步：先给中文意思，再给首字母 */
const plays = ref(0)
const hintStep = ref(0)
const ttsOk = typeof window !== 'undefined' && 'speechSynthesis' in window
function play(slow = false) {
  plays.value++
  app.speak(ex.value.speak || ex.value.answers[0], slow)
}
const ex = computed(() => props.exercise)

watch(() => props.exercise.id, reset)
function reset() {
  input.value = ''
  picked.value = []
  result.value = null
  showHint.value = false
  plays.value = 0
  hintStep.value = 0
  voiceMsg.value = ''
  micState.value = 'idle'
  nextTick(() => {
    inputEl.value?.focus({ preventScroll: true })
    // 听写题自动播放一次（部分手机浏览器需要先点一下播放按钮）
    if (props.exercise.kind === 'dictation' && ttsOk) setTimeout(() => play(), 250)
  })
}

const orderText = computed(() => picked.value.map((i) => ex.value.tokens![i]).join(' '))
const canSubmit = computed(() => {
  if (result.value) return false
  if (ex.value.kind === 'order') return picked.value.length === ex.value.tokens!.length
  return input.value.trim().length > 0
})

async function submit(value?: string) {
  if (result.value || submitting.value) return
  const v = value ?? (ex.value.kind === 'order' ? orderText.value : input.value)
  if (!v.trim()) return
  submitting.value = true
  if (ex.value.kind === 'fill') input.value = v
  result.value = await app.submitAnswer(ex.value, v, { practice: props.practice, quiz: props.quiz })
  resultAt = Date.now()
  submitting.value = false
}
function giveUp() {
  submit(ex.value.kind === 'order' ? orderText.value || '—' : input.value || '—')
}
function pick(i: number) {
  if (result.value || picked.value.includes(i)) return
  picked.value.push(i)
}
function unpick(pos: number) {
  if (result.value) return
  picked.value.splice(pos, 1)
}
function onEnter(e: KeyboardEvent) {
  if (e.isComposing) return
  e.preventDefault()
  e.stopPropagation()
  if (result.value) emit('next', result.value.verdict)
  else submit()
}
/** 提示：给出每个词的首字母和长度，不直接泄露答案 */
const hint = computed(() =>
  ex.value.answers[0]
    .split(/\s+/)
    .map((w) => w[0] + '_'.repeat(Math.max(1, w.replace(/[^A-Za-z]/g, '').length - 1)))
    .join(' '),
)
const optionsEn = computed(() => (ex.value.options || []).every((o) => /^[\x00-\x7f]*$/.test(o)))
/** 参考答案的完整句子（填空/补全题把空缺补回原句） */
const fullAnswer = computed(() => {
  const e = ex.value
  if ((e.kind === 'fill' || e.kind === 'complete') && e.cloze) return e.cloze.replace(/[A-Za-z]?_{2,}/, e.answers[0])
  if (e.kind === 'dictation') return e.answers[0]
  if (e.speak && e.speak !== e.answers[0]) return `${e.speak} = ${e.answers[0]}`
  return result.value?.best ?? e.answers[0]
})
const speakText = computed(() => {
  const e = ex.value
  if ((e.kind === 'fill' || e.kind === 'complete') && e.cloze) return fullAnswer.value
  return e.speak || result.value?.best || e.answers[0]
})
const verdictText = computed(() =>
  isDict.value
    ? ({ correct: '全部听对', acceptable: '基本听对（有拼写小错）', wrong: '有地方没听出来' })[result.value?.verdict ?? 'wrong']
    : ({ correct: '正确', acceptable: '基本正确', wrong: '再想想' })[result.value?.verdict ?? 'wrong'],
)
reset()

// 出结果后输入框被禁用、失去焦点，用全局回车进入下一题
function onWindowKey(e: KeyboardEvent) {
  if (e.key !== 'Enter' || e.isComposing || !result.value || Date.now() - resultAt < 400) return
  const tag = (e.target as HTMLElement)?.tagName
  if (tag === 'BUTTON' || tag === 'A') return
  e.preventDefault()
  emit('next', result.value.verdict)
}
onMounted(() => window.addEventListener('keydown', onWindowKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onWindowKey))
</script>

<template>
  <div class="er card raised">
    <div class="row-between">
      <span class="chip active">{{ ex.label || KIND_LABEL[ex.kind] }}</span>
      <span v-if="ex.context" class="tiny faint">{{ ex.context }}</span>
    </div>

    <!-- 听写：只给声音，不显示英文 -->
    <template v-if="isDict">
      <div class="dict">
        <button class="dict-play" :aria-label="'播放'" @click="play()"><Icon name="volume" :size="30" /></button>
        <div class="stack" style="gap: 6px">
          <div class="dict-title">听一听，写下你听到的句子</div>
          <div class="row" style="gap: 8px">
            <button class="btn sm soft" @click="play()"><Icon name="play" :size="14" /> 再听一遍</button>
            <button class="btn sm" @click="play(true)"><Icon name="slow" :size="15" /> 慢速</button>
          </div>
          <div class="tiny faint">已播放 {{ plays }} 次</div>
        </div>
      </div>
      <p v-if="!ttsOk" class="small" style="color: var(--bad)">当前浏览器不支持英语朗读，无法听写，可以点“不会”跳过。</p>
      <div v-if="hintStep >= 1 && !result" class="small muted">中文意思：{{ ex.prompt }}</div>
      <div v-if="hintStep >= 2 && !result" class="small muted en">{{ hint }}</div>
    </template>
    <div v-else-if="ex.promptEn" class="row" style="gap: 4px">
      <div class="er-prompt en er-prompt-en">{{ ex.prompt }}</div>
      <SpeakButton :text="ex.speak || ex.prompt" />
    </div>
    <div v-else class="er-prompt">{{ ex.prompt }}</div>

    <!-- 填空 / 补全：展示挖空句 -->
    <div v-if="ex.cloze" class="er-cloze en">
      <template v-if="result && ex.kind === 'fill'">{{ ex.cloze.replace('___', `[${ex.answers[0]}]`) }}</template>
      <template v-else>{{ ex.cloze }}</template>
    </div>

    <!-- 选择 -->
    <div v-if="ex.kind === 'fill'" :class="optionsEn ? 'grid-2' : 'stack opt-col'">
      <button v-for="o in ex.options" :key="o" class="btn lg" :disabled="!!result"
        :class="{ en: optionsEn, 'opt-zh': !optionsEn, good: result && o === ex.answers[0], bad: result && o === input && o !== ex.answers[0] }"
        @click="submit(o)">{{ o }}</button>
    </div>

    <!-- 排序 -->
    <template v-else-if="ex.kind === 'order'">
      <div class="er-slot" :class="{ empty: !picked.length }">
        <span v-if="!picked.length" class="faint small">依次点击下方词块组成句子</span>
        <button v-for="(i, pos) in picked" :key="pos" class="tok en on" @click="unpick(pos)">{{ ex.tokens![i] }}</button>
      </div>
      <div class="er-pool">
        <button v-for="(t, i) in ex.tokens" :key="i" class="tok en" :class="{ used: picked.includes(i) }" :disabled="picked.includes(i) || !!result" @click="pick(i)">{{ t }}</button>
      </div>
    </template>

    <!-- 输入 -->
    <template v-else>
      <div class="row er-inrow">
        <input v-if="ex.kind === 'complete' || ex.kind === 'recall'" ref="inputEl" v-model="input" class="input en grow" :disabled="!!result"
          :placeholder="ex.kind === 'complete' ? '输入空缺的单词' : '输入英文'" autocapitalize="off" autocomplete="off" spellcheck="false" @keydown.enter="onEnter" />
        <textarea v-else ref="inputEl" v-model="input" class="input en grow" rows="2" :disabled="!!result" :placeholder="isDict ? '听到什么就写什么…' : '用英文表达这句话…'"
          autocapitalize="sentences" autocomplete="off" spellcheck="false" @keydown.enter="onEnter" />
        <MicButton v-if="voiceAllowed && !result" @start="onVoiceStart" @text="onVoiceText" @state="micState = $event" @progress="micProgress = $event" @error="onVoiceError" @end="onVoiceEnd" />
      </div>
      <!-- 语音识别实时显示 -->
      <div v-if="micState !== 'idle' && !result" class="live">
        <div class="live-status tiny">
          <i class="live-dot" :class="micState" />
          {{
            micState === 'starting' ? '正在打开麦克风…'
            : micState === 'loading' ? `首次使用，正在下载识别模型 ${micProgress}%（可以先说，录音已开始）`
            : micState === 'listening' ? '麦克风已开启，请说英文'
            : micState === 'transcribing' ? '正在识别最后一句…'
            : '正在识别…说完停顿一下会自动结束'
          }}
        </div>
        <div class="live-words en">
          <span v-for="(x, i) in liveWords" :key="i + x.w" :class="{ pending: !x.done }">{{ x.w }}</span>
          <span v-if="!liveWords.length" class="faint">…</span>
        </div>
      </div>
      <div v-if="voiceMsg && !result" class="small" style="color: var(--bad)">{{ voiceMsg }}</div>
      <div v-if="!result" class="row-between">
        <button v-if="isDict" class="btn ghost sm faint" :disabled="hintStep >= 2" @click="hintStep++">{{ hintStep === 0 ? '提示：看中文意思' : hintStep === 1 ? '再提示：首字母' : '已给出全部提示' }}</button>
        <button v-else class="btn ghost sm faint" @click="showHint = !showHint">{{ showHint ? hint : '提示' }}</button>
      </div>
    </template>

    <!-- 反馈 -->
    <div v-if="result" class="fb" :class="result.verdict">
      <div class="row-between">
        <div class="row fb-title">
          <Icon :name="result.verdict === 'wrong' ? 'x' : 'check'" :size="18" />
          {{ verdictText }}
        </div>
        <div class="chips">
          <span v-for="c in result.categories" :key="c" class="chip">{{ CATEGORY_LABELS[c] }}</span>
        </div>
      </div>
      <div v-if="result.diff.length && result.verdict !== 'correct'" class="diff en">
        <span v-for="(d, i) in result.diff" :key="i" :class="'d-' + d.status" :title="d.expected ? '应为 ' + d.expected : ''">{{ d.text }}<sup v-if="d.expected && d.status !== 'synonym'">{{ d.expected }}</sup></span>
      </div>
      <ul v-if="result.notes.length" class="fb-notes small">
        <li v-for="n in result.notes" :key="n">{{ n }}</li>
      </ul>
      <div class="fb-ans">
        <div class="tiny faint">参考答案</div>
        <div class="row" style="gap: 2px"><span class="en grow" style="font-weight: 560">{{ fullAnswer }}</span><SpeakButton :text="speakText" :size="17" /></div>
        <div v-if="isDict" class="small muted" style="margin-top: 4px">{{ ex.prompt }}</div>
        <div v-if="result.alternatives.length && ex.kind === 'translate'" class="small muted" style="margin-top: 6px">
          其他正确说法：<span v-for="(a, i) in result.alternatives" :key="a" class="en">{{ a }}<span v-if="i < result.alternatives.length - 1"> / </span></span>
        </div>
      </div>
    </div>

    <div class="row" style="gap: 8px">
      <template v-if="!result">
        <button v-if="ex.kind !== 'fill'" class="btn ghost" @click="giveUp">不会</button>
        <button v-if="ex.kind === 'order' && picked.length" class="btn ghost" @click="picked = []">清空</button>
        <button v-if="ex.kind !== 'fill'" class="btn primary grow" :disabled="!canSubmit || submitting" @click="submit()">检查</button>
      </template>
      <button v-else class="btn primary block lg" @click="emit('next', result.verdict)">继续</button>
    </div>
  </div>
</template>

<style scoped>
.er { display: flex; flex-direction: column; gap: 14px; }
.er-prompt { font-size: 19px; font-weight: 600; line-height: 1.45; }
.er-prompt-en { font-size: 26px; letter-spacing: -0.015em; }
.opt-col { gap: 8px; }
.opt-zh { justify-content: flex-start; white-space: normal; height: auto; min-height: 50px; padding: 10px 16px; text-align: left; font-weight: 520; }
.er-cloze { font-size: 17px; padding: 12px 14px; background: var(--bg-sunken); border-radius: 10px; letter-spacing: .01em; }
.er-slot { min-height: 56px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 10px; border: 1.5px dashed var(--border-strong); border-radius: 12px; }
.er-pool { display: flex; flex-wrap: wrap; gap: 8px; }
.tok { height: 38px; padding: 0 12px; border-radius: 9px; border: 1px solid var(--border); background: var(--bg-elev); font-size: 15px; box-shadow: 0 1px 0 var(--border); }
.tok.on { background: var(--accent-soft); border-color: transparent; color: var(--accent-text); box-shadow: none; }
.tok.used { opacity: .25; }
.fb { border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
.fb.correct { background: var(--good-soft); }
.fb.acceptable { background: var(--warn-soft); }
.fb.wrong { background: var(--bad-soft); }
.fb-title { font-weight: 650; gap: 6px; }
.fb.correct .fb-title { color: var(--good); }
.fb.acceptable .fb-title { color: var(--warn); }
.fb.wrong .fb-title { color: var(--bad); }
.fb-notes { margin: 0; padding-left: 18px; color: var(--text-2); display: flex; flex-direction: column; gap: 2px; }
.fb-ans { background: var(--bg-elev); border-radius: 10px; padding: 10px 12px; }
.diff { display: flex; flex-wrap: wrap; gap: 4px 6px; font-size: 15px; }
.diff span { padding: 1px 4px; border-radius: 4px; }
.diff sup { font-size: 10px; margin-left: 2px; color: var(--good); }
.d-typo, .d-wrong { background: var(--bad-soft); text-decoration: underline wavy var(--bad); text-underline-offset: 3px; }
.d-typo { text-decoration-color: var(--warn); }
.d-extra { text-decoration: line-through; color: var(--text-3); }
.d-missing { border: 1px dashed var(--good); color: var(--good); }
.d-synonym { background: var(--accent-soft); }
.er-inrow { gap: 8px; align-items: flex-start; }
.live { background: var(--accent-soft); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
.live-status { display: flex; align-items: center; gap: 6px; color: var(--accent-text); }
.live-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--text-3); }
.live-dot.listening, .live-dot.hearing { background: var(--bad); animation: blink 1s ease-in-out infinite; }
.live-words { font-size: 20px; line-height: 1.4; display: flex; flex-wrap: wrap; gap: 2px 6px; min-height: 28px; }
.live-words span { animation: pop .18s ease-out; }
.live-words .pending { color: var(--text-3); }
@keyframes pop { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
@keyframes blink { 50% { opacity: .3; } }
.er-inrow .input { min-width: 0; }
.dict { display: flex; align-items: center; gap: 16px; padding: 14px; background: var(--bg-sunken); border-radius: 14px; }
.dict-play { width: 68px; height: 68px; border-radius: 50%; border: none; background: var(--accent); color: #fff; display: grid; place-items: center; flex-shrink: 0; box-shadow: 0 4px 14px rgba(0,0,0,.15); }
.dict-play:active { transform: scale(.96); }
.dict-title { font-weight: 620; font-size: 16px; }
</style>
