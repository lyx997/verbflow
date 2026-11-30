// 未来 AI 扩展接口（第一版不启用，所有基础功能不依赖它，离线可用）
//
// 可扩展方向：
// 1. 根据用户水平生成个性化例句            → generateExamples
// 2. 根据用户错误生成专项练习              → generateDrills
// 3. 用户输入英文后进行语义判分            → evaluate
// 4. 模拟酒店、机场、餐厅等真实对话        → roleplay
// 5. 根据兴趣生成学习内容                  → generateExamples（topic）
// 6. 口语发音和流利度评估                  → assessSpeech
//
// 接入方式：实现 AIProvider 并调用 setAIProvider()；判题流程会在规则判题为 wrong 时
// 询问 AI 是否语义等价（见 stores/app.ts 中 submitAnswer），AI 失败时自动回退到规则结果。
import type { ErrorCategory, Exercise } from '../types'

export interface AIEvaluation {
  equivalent: boolean // 语义是否与参考答案一致
  natural: boolean // 是否地道
  suggestion?: string // 更自然的说法
  categories?: ErrorCategory[]
  explanation?: string
}

export interface AIProvider {
  name: string
  evaluate(input: string, exercise: Exercise): Promise<AIEvaluation>
  generateExamples?(target: string, level: number, topic?: string): Promise<{ en: string; zh: string }[]>
  generateDrills?(weakness: ErrorCategory[], count: number): Promise<Exercise[]>
  roleplay?(sceneId: string, history: { role: 'user' | 'ai'; text: string }[]): Promise<string>
  assessSpeech?(audio: Blob, reference: string): Promise<{ accuracy: number; fluency: number; feedback: string }>
}

let provider: AIProvider | null = null

export function setAIProvider(p: AIProvider | null) {
  provider = p
}

export function getAIProvider() {
  return provider
}

/**
 * 示例：基于 HTTP 端点的实现（POST {input, answers, prompt} → AIEvaluation）
 * 用户可在设置中填写自建服务地址；未填写时不会发出任何请求。
 */
export function httpAIProvider(endpoint: string): AIProvider {
  return {
    name: 'http',
    async evaluate(input, exercise) {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 6000)
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input, answers: exercise.answers, prompt: exercise.prompt, kind: exercise.kind }),
          signal: ctrl.signal,
        })
        if (!res.ok) throw new Error('AI service error ' + res.status)
        return (await res.json()) as AIEvaluation
      } finally {
        clearTimeout(timer)
      }
    },
  }
}
