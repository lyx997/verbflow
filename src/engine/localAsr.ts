// 本地语音识别：网页自己录音（只需要浏览器的麦克风权限），交给 Worker 里的 Whisper 模型识别。
// 说话时每隔约 1.2 秒识别一次已说的内容（实时显示），停顿约 1.5 秒自动结束，结束时再完整识别一次。

let worker: Worker | null = null
let seq = 0
const pending = new Map<number, { resolve: (t: string) => void; reject: (e: Error) => void }>()
const progressListeners = new Set<(v: number) => void>()
let modelReady = false

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./asr.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent) => {
      const d = e.data || {}
      if (d.type === 'progress') {
        if (d.value >= 100) modelReady = true
        progressListeners.forEach((f) => f(d.value))
        return
      }
      const p = pending.get(d.id)
      if (!p) return
      pending.delete(d.id)
      if (d.type === 'error') p.reject(new Error(d.message))
      else {
        modelReady = true
        p.resolve(d.text || '')
      }
    }
  }
  return worker
}

function call(type: 'load' | 'transcribe', audio?: Float32Array): Promise<string> {
  const id = ++seq
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    getWorker().postMessage({ id, type, audio }, audio ? [audio.buffer] : [])
  })
}

export function localAsrSupported() {
  return typeof window !== 'undefined' && typeof WebAssembly !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof Worker !== 'undefined'
}

/** 预先下载模型（设置页切换为本地识别时调用） */
export function preloadModel(onProgress?: (v: number) => void) {
  if (onProgress) progressListeners.add(onProgress)
  return call('load').finally(() => onProgress && progressListeners.delete(onProgress))
}
export const isModelReady = () => modelReady

export type LocalState = 'loading' | 'listening' | 'hearing' | 'transcribing'

export interface LocalHandlers {
  onState(s: LocalState): void
  onProgress(v: number): void
  /** 实时：final 为完整识别结果；interim 为说话过程中的临时结果 */
  onText(finalText: string, interimText: string): void
  onError(message: string): void
  onEnd(gotText: boolean): void
}

const SAMPLE_RATE = 16000
const SILENCE_MS = 1500
const NO_SPEECH_MS = 6000
const MAX_MS = 20_000
const INTERIM_EVERY_MS = 1200

export class LocalRecognizer {
  private stream: MediaStream | null = null
  private ctx: AudioContext | null = null
  private node: ScriptProcessorNode | null = null
  private chunks: Float32Array[] = []
  private length = 0
  private startAt = 0
  private lastVoiceAt = 0
  private speech = false
  private noise = 0
  private busy = false
  private stopped = false
  private timer: ReturnType<typeof setInterval> | undefined
  private interimText = ''

  constructor(private h: LocalHandlers) {}

  async start() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    } catch (e: any) {
      const name = e?.name || 'Error'
      this.h.onError(
        '【本地识别】' +
          (name === 'NotAllowedError'
            ? '网页拿不到麦克风：请在 Chrome 的“网站设置 → 麦克风”里允许本网站，并确认 Chrome 应用本身的麦克风权限是“允许”。不要在 Google 应用或其他 App 内置的浏览器里打开，请用 Chrome 打开。'
            : name === 'NotFoundError'
              ? '找不到麦克风。'
              : name === 'NotReadableError'
                ? '麦克风正被其他应用占用（如通话、录音、Google 语音），请关闭后再试。'
                : '无法打开麦克风。') +
          `（错误：${name} ${e?.message || ''}）`,
      )
      this.h.onEnd(false)
      return
    }
    // 第一次使用：先下载模型（录音同时进行，不耽误说话）
    if (!modelReady) {
      this.h.onState('loading')
      const onP = (v: number) => this.h.onProgress(v)
      progressListeners.add(onP)
      call('load')
        .catch((e) => {
          this.h.onError('【本地识别】识别模型下载失败，请检查网络后重试：' + e.message)
          this.abort()
        })
        .finally(() => progressListeners.delete(onP))
    }
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext
    try {
      this.ctx = new Ctx({ sampleRate: SAMPLE_RATE })
    } catch {
      this.ctx = new Ctx()
    }
    const ctx = this.ctx!
    const src = ctx.createMediaStreamSource(this.stream)
    this.node = ctx.createScriptProcessor(4096, 1, 1)
    const ratio = ctx.sampleRate / SAMPLE_RATE
    this.node.onaudioprocess = (ev) => {
      if (this.stopped) return
      const input = ev.inputBuffer.getChannelData(0)
      const data = ratio === 1 ? new Float32Array(input) : downsample(input, ratio)
      this.chunks.push(data)
      this.length += data.length
      // 音量检测：前 300ms 估计环境噪声，之后高于噪声 3 倍算在说话
      let sum = 0
      for (let i = 0; i < input.length; i++) sum += input[i] * input[i]
      const rms = Math.sqrt(sum / input.length)
      const now = Date.now()
      if (now - this.startAt < 300) this.noise = Math.max(this.noise, rms)
      else if (rms > Math.max(0.012, this.noise * 3)) {
        if (!this.speech) {
          this.speech = true
          this.h.onState('hearing')
        }
        this.lastVoiceAt = now
      }
      if (this.speech && now - this.lastVoiceAt > SILENCE_MS) this.stop()
      else if (!this.speech && now - this.startAt > NO_SPEECH_MS) this.stop()
      else if (now - this.startAt > MAX_MS) this.stop()
    }
    src.connect(this.node)
    this.node.connect(ctx.destination)
    this.startAt = Date.now()
    if (modelReady) this.h.onState('listening')
    // 说话过程中定时识别已录内容，实现“边说边出词”
    this.timer = setInterval(() => this.interim(), INTERIM_EVERY_MS)
  }

  private audio() {
    const out = new Float32Array(this.length)
    let o = 0
    for (const c of this.chunks) {
      out.set(c, o)
      o += c.length
    }
    return out
  }

  private async interim() {
    if (!modelReady || this.busy || this.stopped || !this.speech || this.length < SAMPLE_RATE * 0.8) return
    this.busy = true
    try {
      const text = await call('transcribe', this.audio())
      if (!this.stopped && text) {
        this.interimText = text
        this.h.onText('', text)
      }
    } catch {
      /* 临时识别失败不影响最终结果 */
    }
    this.busy = false
  }

  private release() {
    clearInterval(this.timer)
    this.node?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    this.ctx?.close().catch(() => {})
  }

  /** 结束录音并给出最终结果 */
  async stop() {
    if (this.stopped) return
    this.stopped = true
    this.release()
    if (!this.speech || this.length < SAMPLE_RATE * 0.3) {
      this.h.onError('【本地识别】没有听到说话声，请靠近麦克风再试一次。')
      this.h.onEnd(false)
      return
    }
    this.h.onState('transcribing')
    try {
      const text = await call('transcribe', this.audio())
      if (text) this.h.onText(text, '')
      else if (this.interimText) this.h.onText(this.interimText, '')
      else this.h.onError('【本地识别】没有识别出内容，请说清楚一点再试一次。')
      this.h.onEnd(!!(text || this.interimText))
    } catch (e: any) {
      this.h.onError('【本地识别】识别失败：' + e.message)
      this.h.onEnd(false)
    }
  }

  abort() {
    if (this.stopped) return
    this.stopped = true
    this.release()
    this.h.onEnd(false)
  }
}

function downsample(input: Float32Array, ratio: number) {
  const n = Math.floor(input.length / ratio)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const start = Math.floor(i * ratio)
    const end = Math.min(input.length, Math.floor((i + 1) * ratio))
    let s = 0
    for (let j = start; j < end; j++) s += input[j]
    out[i] = s / Math.max(1, end - start)
  }
  return out
}
