// 注册 Service Worker，并把首屏已加载的资源交给它缓存，实现首次访问后离线可用
export function registerSW() {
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
