// 注册 Service Worker，并把首屏已加载的资源交给它缓存，实现首次访问后离线可用
import { ref } from 'vue'

/** 线上有新版本时为新版本号，供页面顶部显示“有新版本”提示 */
export const updateAvailable = ref('')
export const APP_VERSION = __APP_VERSION__

/** 检查线上是否有新版本（打开时、回到前台时、每 10 分钟） */
export async function checkForUpdate() {
  if (import.meta.env.DEV || !navigator.onLine) return
  try {
    const res = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' })
    if (!res.ok) return
    const { version } = await res.json()
    if (version && version !== APP_VERSION) updateAvailable.value = version
  } catch {
    /* 离线或网络错误时忽略 */
  }
}

/** 立即更新：让 Service Worker 更新并重新加载页面（学习数据保存在本地，不受影响） */
export async function applyUpdate() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    await reg?.update()
  } catch {
    /* 忽略 */
  }
  location.reload()
}

export function registerSW() {
  checkForUpdate()
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && checkForUpdate())
  setInterval(checkForUpdate, 10 * 60_000)
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js')
      await navigator.serviceWorker.ready
      const urls = [location.href.split('#')[0], ...performance.getEntriesByType('resource').map((e) => e.name)]
      ;(reg.active || navigator.serviceWorker.controller)?.postMessage({ type: 'CACHE_URLS', urls })
    } catch (e) {
      console.warn('Service worker 注册失败', e)
    }
  })
}
