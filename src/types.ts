// ============ 内容实体（只读知识库） ============

export type POS = 'n' | 'v' | 'adj' | 'adv' | 'prep' | 'conj' | 'pron' | 'det' | 'int' | 'num' | 'aux'
export type WordGroup = 'noun' | 'verb' | 'adjadv' | 'function'

export interface Example {
  en: string
  zh: string
}

export interface Word {
  id: string // 形如 n-hotel / v-book
  word: string
  meanings: string[] // 多个中文释义
  phonetic: string // IPA（美式）
  partOfSpeech: POS
  group: WordGroup
  frequency: 1 | 2 | 3 | 4 | 5 // 5 = 最高频
  level: 1 | 2 | 3 // 1 基础 2 进阶 3 提高
  examples: Example[]
  tags: string[] // 场景 id 与主题分类，可交叉
  collocations: string[] // 常见搭配（文本）
}

export interface Phrase {
  id: string // 形如 take-a-photo
  phrase: string
  meaning: string
  verbId: string // 核心动词 id，如 take
  examples: Example[]
  sceneIds: string[]
  related: string[] // 相关搭配 id（构建时计算）
  wordIds: string[] // 搭配中出现的知识库单词（构建时计算）
}

export interface CoreVerb {
  id: string // take
  verb: string
  meaning: string
  forms: string // take / took / taken
  phonetic: string
  note: string // 核心语义说明
  phraseIds: string[]
  wordId?: string
}

export interface Sentence {
  id: string
  english: string
  chinese: string
  accepted: string[] // 其他可接受的英文表达
  sceneId: string
  wordIds: string[]
  phraseIds: string[]
  difficulty: 1 | 2 | 3
}

export interface DialogueLine {
  speaker: 'A' | 'B'
  role: string
  en: string
  zh: string
}

export interface Scene {
  id: string
  name: string
  nameEn: string
  icon: string
  description: string
  wordIds: string[]
  phraseIds: string[]
  sentenceIds: string[]
  dialogue: DialogueLine[]
}

// ============ 用户数据（本地持久化） ============

export type ItemType = 'word' | 'phrase' | 'sentence'
export type Grade = 'again' | 'hard' | 'good' | 'easy'

export interface LearningRecord {
  id: string // `${itemType}:${itemId}`
  itemType: ItemType
  itemId: string
  correctCount: number
  wrongCount: number
  /** 主动输出（拼写/翻译/造句）答对次数：区分“认得”与“会用” */
  activeCorrect: number
  firstLearnedAt: number
  lastReviewedAt: number
  nextReviewAt: number
  masteryLevel: number // 0..7，对应复习间隔阶梯
  ease: number // 个人难度系数 1.3~2.8，动态调整间隔
  lapses: number // 遗忘次数
  /** 最近几次作答结果（最多 8 次），用来判断薄弱点是否已经改正 */
  recent?: { at: number; ok: boolean }[]
}

export type ErrorCategory =
  | 'noun' // 名词记忆错误
  | 'verb' // 动词使用错误
  | 'preposition' // 介词错误
  | 'tense' // 时态/词形错误
  | 'order' // 词序错误
  | 'collocation' // 固定搭配错误
  | 'spelling' // 拼写错误
  | 'article' // 冠词错误
  | 'missing' // 漏词/表达不完整
  | 'listening' // 听力（听写漏听、听错）

export interface ErrorLog {
  at: number
  category: ErrorCategory
  itemKey?: string // 关联 LearningRecord.id
  verbId?: string
  detail: string // 例如 "on → at"
}

export type StageId = 'vocab' | 'verbs' | 'scene' | 'express'

export interface StageState {
  elapsedMs: number
  running: boolean
  lastTick: number // 最近一次计时心跳
  done: boolean
  index: number // 当前进行到第几个条目
  quizIndex?: number // 阶段小测验进度
  quizDone?: boolean
}

export type ExerciseKind = 'translate' | 'order' | 'fill' | 'complete' | 'recall' | 'dictation'

export interface Exercise {
  id: string
  kind: ExerciseKind
  label?: string // 覆盖默认的题型名称
  promptEn?: boolean // 题干是英文（用英文字体显示并可朗读）
  speak?: string // 揭晓答案后朗读的英文
  prompt: string // 中文提示/题干
  context?: string // 场景提示
  /** fill / complete: 带 ___ 的句子 */
  cloze?: string
  options?: string[]
  tokens?: string[] // order: 打乱的词块
  answers: string[] // 标准答案 + 可接受答案（首个为标准答案）
  itemType: ItemType
  itemId: string
  verbId?: string
  focus?: ErrorCategory // 专项训练来源
}

export interface ExerciseResult {
  exerciseId: string
  kind: ExerciseKind
  itemKey: string
  input: string
  verdict: 'correct' | 'acceptable' | 'wrong'
  categories: ErrorCategory[]
  at: number
  stage?: QuizStage
}

export type QuizStage = 'vocab' | 'verbs'

export interface DailyPlan {
  newWordIds: string[]
  reviewWordIds: string[]
  verbIds: string[]
  phraseIds: string[]
  reviewPhraseIds: string[]
  sceneId: string
  exercises: Exercise[]
  focus: ErrorCategory[] // 今日根据薄弱点加强的方向
}

export interface DailyReport {
  date: string
  durationMs: number
  newWords: number
  newPhrases: number
  sentencesDone: number
  accuracy: number // 0..1
  masteredWordIds: string[]
  weakPoints: { label: string; count: number }[]
  tomorrowReview: number
  generatedAt: number
}

/** 当天已完成的一轮学习（归档） */
export type DailyRound = Omit<DailySession, 'date' | 'startedAt' | 'rounds'>

export interface DailySession {
  date: string // YYYY-MM-DD
  plan: DailyPlan
  stages: Record<StageId, StageState>
  completedStages: StageId[]
  learnedWords: string[]
  learnedPhrases: string[]
  reviewedItems: string[]
  exerciseResults: ExerciseResult[]
  /** 阶段小测验：题目在开始测验时生成并保存，刷新后保持一致 */
  quizzes?: Partial<Record<QuizStage, Exercise[]>>
  quizResults?: ExerciseResult[]
  report?: DailyReport
  startedAt: number
  /** 当天第几轮（"再学一天"后递增）；缺省为 1 */
  round?: number
  /** 当天已完成的前几轮（"再学一天"时归档） */
  rounds?: DailyRound[]
}

export interface Settings {
  theme: 'system' | 'light' | 'dark'
  stageMinutes: Record<StageId, number>
  newNouns: number
  newVerbs: number
  coreVerbsPerDay: number
  voiceURI: string
  slowRate: number
  autoPlay: boolean
  aiEndpoint: string // 预留：未来 AI 语义判分服务
  /** 语音输入方式：auto 自动（优先浏览器自带，安卓失败时自动改用本地模型）/ browser 浏览器自带 / local 本地模型 */
  voiceEngine: 'auto' | 'browser' | 'local'
}

export interface UserData {
  version: number
  records: Record<string, LearningRecord>
  favorites: string[] // item key
  errors: ErrorLog[]
  sessions: Record<string, DailySession>
  settings: Settings
  createdAt: number
}
