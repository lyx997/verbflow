// VerbFlow Service Worker：离线缓存
// 页面 HTML：网络优先（保证更新），离线时回退缓存；向服务器重新验证，不用浏览器的 HTTP 缓存
// （GitHub Pages 会让浏览器缓存页面 10 分钟，否则刷新也可能拿到旧版本）
// 静态资源：缓存优先（文件名带哈希，内容不可变）
const CACHE = 'verbflow-v3'
const CORE = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

// 页面加载完成后会把已加载的资源列表发过来，确保首次访问后即可离线使用
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CACHE_URLS') {
    const urls = event.data.urls.filter((u) => new URL(u).origin === self.location.origin)
    const current = new Set(urls.map((u) => new URL(u).pathname))
    event.waitUntil(
      caches.open(CACHE).then(async (c) => {
        await Promise.all(urls.map((u) => c.match(u, { ignoreVary: true }).then((hit) => hit || c.add(u).catch(() => {}))))
        // 清理旧版本构建产物（文件名带哈希，新版本发布后不再被引用）
        for (const req of await c.keys()) {
          const p = new URL(req.url).pathname
          if (p.includes('/assets/') && !current.has(p)) await c.delete(req)
        }
      }),
    )
  }
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // 版本文件：永远走网络，用于检查更新
  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(fetch(req.url, { cache: 'no-store' }))
    return
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put('./index.html', copy))
          return res
        })
        .catch(() => caches.match('./index.html', { ignoreVary: true }).then((r) => r || caches.match('./', { ignoreVary: true }))),
    )
    return
  }

  event.respondWith(
    caches.match(req, { ignoreVary: true, ignoreSearch: false }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
          }
          return res
        }),
    ),
  )
})
