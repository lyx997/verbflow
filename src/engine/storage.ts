// 本地持久化：IndexedDB（主存储）+ localStorage（降级与快速恢复）
// 所有用户数据只保存在本机
import type { Settings, UserData } from '../types'

const DB_NAME = 'verbflow'
const STORE = 'kv'
const KEY = 'userdata'
const LS_KEY = 'verbflow:userdata'
export const DATA_VERSION = 1

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  stageMinutes: { vocab: 10, verbs: 8, scene: 7, express: 5 },
  newNouns: 5,
  newVerbs: 5,
  coreVerbsPerDay: 2,
  voiceURI: '',
  slowRate: 0.7,
  autoPlay: false,
  aiEndpoint: '',
  voiceEngine: 'auto',
}

export function emptyUserData(): UserData {
  return {
    version: DATA_VERSION,
    records: {},
    favorites: [],
    errors: [],
    sessions: {},
    settings: structuredCloneSafe(DEFAULT_SETTINGS),
    createdAt: Date.now(),
  }
}

function structuredCloneSafe<T>(v: T): T {
  return JSON.parse(JSON.stringify(v))
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no indexedDB'))
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get(key)
    req.onsuccess = () => resolve(req.result as T | undefined)
    req.onerror = () => reject(req.error)
  })
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(value, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

/** 合并缺省字段，兼容旧版本数据 */
export function migrate(raw: any): UserData {
  const base = emptyUserData()
  if (!raw || typeof raw !== 'object') return base
  return {
    ...base,
    ...raw,
    version: DATA_VERSION,
    records: raw.records || {},
    favorites: Array.isArray(raw.favorites) ? raw.favorites : [],
    errors: Array.isArray(raw.errors) ? raw.errors : [],
    sessions: raw.sessions || {},
    settings: { ...base.settings, ...(raw.settings || {}), stageMinutes: { ...base.settings.stageMinutes, ...(raw.settings?.stageMinutes || {}) } },
  }
}

export async function loadUserData(): Promise<UserData> {
  let fromIdb: any
  try {
    fromIdb = await idbGet(KEY)
  } catch {
    /* 隐私模式等情况下 IndexedDB 不可用 */
  }
  let fromLs: any
  try {
    const s = localStorage.getItem(LS_KEY)
    fromLs = s ? JSON.parse(s) : undefined
  } catch {
    /* ignore */
  }
  // 取更新时间较新的一份（防止 IndexedDB 写入未完成时页面被关闭）
  const pick = [fromIdb, fromLs].filter(Boolean).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))[0]
  return migrate(pick)
}

export async function saveUserData(data: UserData): Promise<void> {
  const payload = { ...JSON.parse(JSON.stringify(data)), savedAt: Date.now() }
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(payload))
  } catch {
    /* 超出配额时仅依赖 IndexedDB */
  }
  try {
    await idbSet(KEY, payload)
  } catch {
    /* ignore */
  }
}

// ---------- 备份 ----------

export function exportBackup(data: UserData): string {
  return JSON.stringify({ app: 'VerbFlow', exportedAt: new Date().toISOString(), data }, null, 2)
}

export function parseBackup(text: string): UserData {
  const obj = JSON.parse(text)
  const data = obj?.app === 'VerbFlow' ? obj.data : obj
  if (!data || typeof data !== 'object' || !('records' in data) || !('sessions' in data)) {
    throw new Error('不是有效的 VerbFlow 备份文件')
  }
  return migrate(data)
}
