<script setup lang="ts">
// 语音识别输入：用浏览器自带的语音识别（Web Speech API）把说的英文转成文字。
// iPhone Safari（需开启 Siri 与听写）、安卓 Chrome、电脑 Chrome/Edge 支持；识别需要联网。
import { onBeforeUnmount, ref } from 'vue'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{ lang?: string; disabled?: boolean }>(), { lang: 'en-US', disabled: false })
const emit = defineEmits<{
  /** 识别中的临时结果（final=false）与最终结果（final=true） */
  (e: 'text', text: string, final: boolean): void
  (e: 'error', message: string): void
  (e: 'start'): void
  (e: 'end'): void
}>()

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
}
const Ctor: (new () => Rec) | undefined =
  typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : undefined
const supported = !!Ctor
const listening = ref(false)
let rec: Rec | null = null

const ERRORS: Record<string, string> = {
  'not-allowed': '没有麦克风权限，请在浏览器设置里允许使用麦克风',
  'service-not-allowed': '当前浏览器不允许语音识别（iPhone 需在设置中开启 Siri 与听写）',
  'no-speech': '没有听到声音，请再试一次',
  'audio-capture': '找不到麦克风',
  network: '语音识别需要联网，请检查网络',
}

function toggle() {
  if (listening.value) {
    rec?.stop()
    return
  }
  if (!Ctor || props.disabled) return
  rec = new Ctor()
  rec.lang = props.lang
  rec.interimResults = true
  rec.continuous = false
  rec.maxAlternatives = 1
  rec.onresult = (e: any) => {
    let text = ''
    let final = false
    for (let i = 0; i < e.results.length; i++) {
      text += e.results[i][0].transcript
      if (e.results[i].isFinal) final = true
    }
    emit('text', text.trim(), final)
  }
  rec.onerror = (e: any) => {
    if (e.error !== 'aborted') emit('error', ERRORS[e.error] || '语音识别出错：' + e.error)
  }
  rec.onend = () => {
    listening.value = false
    emit('end')
  }
  try {
    rec.start()
    listening.value = true
    emit('start')
  } catch {
    listening.value = false
  }
}

onBeforeUnmount(() => rec?.abort())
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
