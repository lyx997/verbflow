<script setup lang="ts">
// 语音识别输入：两种方式——浏览器自带的语音识别（Web Speech API），或本地模型（Whisper，网页内运行）。
// 设置为“自动”时优先用浏览器自带；安卓上它用不了时自动改用本地模型。
// iPhone Safari（需开启 Siri 与听写）、安卓 Chrome、电脑 Chrome/Edge 支持；识别需要联网。
// 说话过程中持续识别，停顿约 2 秒自动结束，也可以再点一下手动结束。
import { computed, onBeforeUnmount, ref } from 'vue'
import Icon from './Icon.vue'
import { useApp } from '../stores/app'
import { LocalRecognizer, localAsrSupported } from '../engine/localAsr'

export type MicState = 'idle' | 'starting' | 'loading' | 'listening' | 'hearing' | 'transcribing'

const props = withDefaults(defineProps<{ lang?: string; disabled?: boolean }>(), { lang: 'en-US', disabled: false })
const emit = defineEmits<{
  /** 已确定的文字 + 正在识别中的文字（实时） */
  (e: 'text', finalText: string, interimText: string): void
  (e: 'state', state: MicState): void
  (e: 'error', message: string): void
  (e: 'start'): void
  /** gotText：这次是否识别到了内容 */
  (e: 'end', gotText: boolean): void
  /** 本地模型首次下载进度 0~100 */
  (e: 'progress', value: number): void
}>()
const app = useApp()

type Rec = {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: any) => void) | null
  onerror: ((e: any) => void) | null
  onend: (() => void) | null
  onaudiostart: (() => void) | null
  onspeechstart: (() => void) | null
  onstart?: (() => void) | null
  onsoundstart?: (() => void) | null
  onnomatch?: (() => void) | null
}
const Ctor: (new () => Rec) | undefined =
  typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : undefined
const localOk = localAsrSupported()
const supported = !!Ctor || localOk
/** 本次使用哪种识别：本地模型 / 浏览器自带 */
const useLocal = computed(() => {
  const e = app.data.settings.voiceEngine || 'auto'
  return localOk && (e === 'local' || (e === 'auto' && !Ctor))
})
let local: LocalRecognizer | null = null
const listening = ref(false)
let rec: Rec | null = null
let gotText = false
let hadError = false
let silenceTimer: ReturnType<typeof setTimeout> | undefined
let maxTimer: ReturnType<typeof setTimeout> | undefined
let forceTimer: ReturnType<typeof setTimeout> | undefined
let ended = true
let audioStarted = false
/** 安卓：识别服务启动了但麦克风一直没打开——通常是“Google”应用本身没有麦克风权限或被禁止后台启动 */
const MIC_BLOCKED =
  '语音服务已启动，但没能打开麦克风。安卓 Chrome 是交给手机里的“Google”应用来识别的，需要给 Google 应用单独开权限：设置 → 应用 → Google → 权限 → 麦克风，选“允许”；小米/Redmi/vivo/OPPO/realme 等手机还要在 Google 应用里开启“自启动”，并把耗电设为“无限制”。可以先打开 Google 应用点麦克风搜索试试，那里能用这里就能用。也可以直接用键盘（如 Gboard）上的🎤语音输入。'
/** 诊断：记录这次识别实际触发了哪些事件，失败时附在提示后面，便于排查 */
let log: string[] = []
let t0 = 0
function mark(ev: string) {
  log.push(`${ev}@${((Date.now() - t0) / 1000).toFixed(1)}s`)
}
const diag = () => `（浏览器自带识别 诊断：${log.join(' → ') || '无事件'}；${isAndroid ? '安卓' : isIOS ? 'iOS' : '电脑'}，${navigator.userAgent.match(/Chrome\/[\d]+/)?.[0] || ''}）`

const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
const isIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent)
/** 识别不到内容时的说明：按系统给出最可能的原因和替代办法 */
const NO_RESULT = isAndroid
  ? '没有识别到内容。安卓 Chrome 的语音识别依赖手机上的 Google 语音服务：请在 Play 商店安装或更新“Google”应用和“Speech Recognition & Synthesis from Google”，并在系统设置的“默认语音输入”中选择 Google。也可以直接用键盘（如 Gboard）上的🎤语音输入。'
  : isIOS
    ? '没有识别到内容。iPhone 请在 Safari 中打开本网站（从主屏幕图标打开时可能无法识别），并在设置中开启 Siri 与听写；也可以直接用键盘上的🎤听写输入。'
    : '没有识别到内容。请检查麦克风和网络，也可以改用输入法自带的语音输入。'

const SILENCE_MS = 2200 // 说完停顿多久自动结束
const FIRST_WORD_MS = 7000 // 开始后多久还没说话就结束
const MAX_MS = 30_000 // 单次最长

const ERRORS: Record<string, string> = {
  'not-allowed': isAndroid
    ? '没有麦克风权限。如果 Chrome 里已经允许本网站使用麦克风，那缺的是手机里“Google”应用的权限（安卓 Chrome 交给它来识别）：设置 → 应用 → Google → 权限 → 麦克风，选“允许”。可以打开 Google 应用点麦克风搜索验证。'
    : '没有麦克风权限。请在浏览器设置里允许本网站使用麦克风。',
  'service-not-allowed': '当前浏览器不允许语音识别。iPhone 请在 Safari 中打开本网站（不要从主屏幕图标打开），并在设置中开启 Siri 与听写。',
  'no-speech': '没有听到声音，请靠近麦克风再试一次。',
  'audio-capture': '找不到麦克风，或麦克风正被其他应用占用。',
  network: '语音识别需要联网，请检查网络。',
  'language-not-supported': '当前设备不支持英语语音识别。',
}

function clearTimers() {
  clearTimeout(silenceTimer)
  clearTimeout(maxTimer)
  clearTimeout(forceTimer)
}
/** 请求结束；有的浏览器（如连不上服务器时）调用 stop 后不再回调，1.5 秒后强制收尾 */
function requestStop() {
  rec?.stop()
  clearTimeout(forceTimer)
  forceTimer = setTimeout(() => {
    if (ended) return
    mark('无响应强制结束')
    try {
      rec?.abort()
    } catch {
      /* 忽略 */
    }
    finish()
  }, 1500)
}
function stopAfter(ms: number) {
  clearTimeout(silenceTimer)
  silenceTimer = setTimeout(requestStop, ms)
}
/** auto 模式下安卓浏览器自带识别不可用：自动改用本地模型 */
function switchToLocal(): boolean {
  if ((app.data.settings.voiceEngine || 'auto') !== 'auto' || !isAndroid || !localOk) return false
  app.updateSettings({ voiceEngine: 'local' })
  emit('error', '这台手机上 Chrome 自带的语音识别用不了，已自动改为“本地识别”（在网页里运行识别模型，不依赖 Google 应用；首次需下载约 40MB）。请再点一次🎤。' + diag())
  return true
}

function finish() {
  if (ended) return
  ended = true
  clearTimers()
  listening.value = false
  emit('state', 'idle')
  mark('结束')
  if (!gotText && !hadError && !(isAndroid && !audioStarted && switchToLocal())) emit('error', (isAndroid && !audioStarted ? MIC_BLOCKED : NO_RESULT) + diag())
  emit('end', gotText)
}

function startLocal() {
  ;(document.activeElement as HTMLElement | null)?.blur?.()
  listening.value = true
  emit('state', 'starting')
  emit('start')
  local = new LocalRecognizer({
    onState: (s) => emit('state', s),
    onProgress: (v) => emit('progress', v),
    onText: (f, i) => emit('text', f, i),
    onError: (m) => emit('error', m),
    onEnd: (got) => {
      listening.value = false
      local = null
      emit('state', 'idle')
      emit('end', got)
    },
  })
  local.start()
}

function toggle() {
  if (listening.value) {
    if (local) local.stop()
    else requestStop()
    return
  }
  if (props.disabled) return
  if (useLocal.value) {
    startLocal()
    return
  }
  if (!Ctor) return
  gotText = false
  hadError = false
  ended = false
  audioStarted = false
  log = []
  t0 = Date.now()
  // 先收起键盘，避免输入法占用麦克风
  ;(document.activeElement as HTMLElement | null)?.blur?.()
  rec = new Ctor()
  rec.lang = props.lang
  rec.interimResults = true
  // 安卓 Chrome 的连续识别模式在不少机型上不稳定，用单句模式（说完一句自动结束，词同样实时出现）
  rec.continuous = !isAndroid
  rec.maxAlternatives = 1
  rec.onstart = () => mark('开始')
  rec.onaudiostart = () => {
    audioStarted = true
    mark('麦克风打开')
    emit('state', 'listening')
  }
  rec.onsoundstart = () => mark('有声音')
  rec.onspeechstart = () => {
    mark('检测到说话')
    emit('state', 'hearing')
  }
  rec.onnomatch = () => mark('无匹配')
  rec.onresult = (e: any) => {
    if (!gotText) mark('出结果')
    let fin = ''
    let interim = ''
    for (let i = 0; i < e.results.length; i++) {
      const t = e.results[i][0]?.transcript || ''
      if (e.results[i].isFinal) fin += ' ' + t
      else interim += ' ' + t
    }
    fin = fin.replace(/\s+/g, ' ').trim()
    interim = interim.replace(/\s+/g, ' ').trim()
    if (fin || interim) gotText = true
    emit('state', 'hearing')
    emit('text', fin, interim)
    stopAfter(SILENCE_MS) // 每出一个词重新计时，停顿后自动结束
  }
  rec.onerror = (e: any) => {
    mark('错误:' + e.error)
    if (e.error === 'aborted') return
    hadError = true
    if ((e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'network') && switchToLocal()) return
    emit('error', '【浏览器自带识别】' + (ERRORS[e.error] || '语音识别出错：' + e.error) + diag())
  }
  rec.onend = finish
  try {
    rec.start()
    listening.value = true
    emit('state', 'starting')
    emit('start')
    stopAfter(FIRST_WORD_MS)
    maxTimer = setTimeout(requestStop, MAX_MS)
  } catch (err: any) {
    ended = true
    listening.value = false
    emit('error', '无法启动语音识别：' + (err?.message || err) + diag())
  }
}

onBeforeUnmount(() => {
  clearTimers()
  rec?.abort()
  local?.abort()
})
defineExpose({ supported })
</script>

<template>
  <button
    v-if="supported"
    type="button"
    class="mic"
    :class="{ on: listening }"
    :disabled="disabled"
    :aria-label="listening ? '停止语音输入' : '语音输入（说英文）'"
    :title="listening ? '点击停止' : '语音输入'"
    @click="toggle"
  >
    <Icon :name="listening ? 'stop' : 'mic'" :size="20" />
  </button>
</template>

<style scoped>
.mic { width: 46px; height: 46px; flex-shrink: 0; border-radius: 12px; border: 1px solid var(--border); background: var(--bg-elev); color: var(--text-2); display: grid; place-items: center; }
.mic.on { background: var(--bad); border-color: transparent; color: #fff; animation: pulse 1.2s ease-in-out infinite; }
.mic:disabled { opacity: .4; }
@keyframes pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(220, 60, 60, .45); } 50% { box-shadow: 0 0 0 8px rgba(220, 60, 60, 0); } }
</style>
