// 统一 TTS 接口：第一版使用浏览器 SpeechSynthesis，未来可替换为高质量语音服务
export interface TTSProvider {
  name: string
  available(): boolean
  speak(text: string, opts: { rate: number; voiceURI?: string }): Promise<void>
  stop(): void
  voices(): { uri: string; name: string; lang: string }[]
}

/** 优先选择更自然的英语语音（神经网络/在线语音通常名称中带这些关键词） */
const PREFERRED = [/natural/i, /neural/i, /premium/i, /enhanced/i, /google us english/i, /samantha/i, /aria/i, /jenny/i, /guy/i, /daniel/i]

function englishVoices(): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return []
  return speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang))
}

export function bestVoice(uri?: string): SpeechSynthesisVoice | undefined {
  const list = englishVoices()
  if (uri) {
    const v = list.find((x) => x.voiceURI === uri)
    if (v) return v
  }
  for (const re of PREFERRED) {
    const v = list.find((x) => re.test(x.name) && /en[-_]US/i.test(x.lang)) || list.find((x) => re.test(x.name))
    if (v) return v
  }
  return list.find((x) => /en[-_]US/i.test(x.lang)) || list[0]
}

export const browserTTS: TTSProvider = {
  name: 'browser',
  available: () => typeof speechSynthesis !== 'undefined',
  speak(text, { rate, voiceURI }) {
    return new Promise((resolve) => {
      if (typeof speechSynthesis === 'undefined') return resolve()
      speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      const v = bestVoice(voiceURI)
      if (v) u.voice = v
      u.lang = v?.lang || 'en-US'
      u.rate = rate
      u.onend = () => resolve()
      u.onerror = () => resolve()
      speechSynthesis.speak(u)
    })
  },
  stop() {
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
  },
  voices: () => englishVoices().map((v) => ({ uri: v.voiceURI, name: v.name, lang: v.lang })),
}

let provider: TTSProvider = browserTTS

export function setTTSProvider(p: TTSProvider) {
  provider = p
}

export const tts = {
  get provider() {
    return provider
  },
  speak: (text: string, opts: { rate: number; voiceURI?: string }) => provider.speak(text, opts),
  stop: () => provider.stop(),
}

// 部分浏览器语音列表异步加载
if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.getVoices()
  speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices()
}
