// 本地语音识别 Worker：在浏览器里运行 Whisper 模型（不依赖手机系统的语音服务）
// 首次使用下载模型（约 40MB），之后缓存在本机
import { env, pipeline } from '@huggingface/transformers'

env.allowLocalModels = false

const MODEL = 'onnx-community/whisper-tiny.en'
let asr: any = null
let loading: Promise<any> | null = null

// 按文件汇总下载进度
const files = new Map<string, { loaded: number; total: number }>()
function progress(p: any) {
  if (p?.status === 'progress' && p.file) {
    files.set(p.file, { loaded: p.loaded || 0, total: p.total || 0 })
    let loaded = 0
    let total = 0
    for (const f of files.values()) {
      loaded += f.loaded
      total += f.total
    }
    if (total) postMessage({ type: 'progress', value: Math.min(99, Math.round((loaded / total) * 100)) })
  }
}

function load() {
  if (asr) return Promise.resolve(asr)
  if (!loading) {
    loading = pipeline('automatic-speech-recognition', MODEL, { dtype: 'q8', device: 'wasm', progress_callback: progress })
      .then((p: any) => {
        asr = p
        postMessage({ type: 'progress', value: 100 })
        return p
      })
      .catch((e: any) => {
        loading = null
        throw e
      })
  }
  return loading
}

/** 去掉 Whisper 在静音/杂音时常见的占位输出 */
function clean(text: string) {
  return text
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

self.onmessage = async (e: MessageEvent) => {
  const { id, type, audio } = e.data || {}
  try {
    if (type === 'load') {
      await load()
      postMessage({ id, type: 'ready' })
    } else if (type === 'transcribe') {
      const p = await load()
      const out = await p(audio)
      const text = Array.isArray(out) ? out.map((x: any) => x.text).join(' ') : out?.text || ''
      postMessage({ id, type: 'result', text: clean(text) })
    }
  } catch (err: any) {
    postMessage({ id, type: 'error', message: String(err?.message || err) })
  }
}
