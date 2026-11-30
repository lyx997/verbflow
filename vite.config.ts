import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { execSync } from 'node:child_process'

// 版本号：构建时间 + git 提交号，用于检查更新和在设置页显示
const pad = (n: number) => String(n).padStart(2, '0')
const d = new Date()
let sha = ''
try {
  sha = execSync('git rev-parse --short HEAD').toString().trim()
} catch {
  sha = 'dev'
}
const APP_VERSION = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}.${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}-${sha}`

// base 使用相对路径，便于部署到 GitHub Pages 子路径（/repo-name/）
export default defineConfig({
  base: './',
  plugins: [
    vue(),
    {
      name: 'version-json',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: APP_VERSION }) })
      },
    },
  ],
  define: { __APP_VERSION__: JSON.stringify(APP_VERSION) },
  // 语音识别 Worker 使用 ES 模块（transformers.js 需要动态加载）
  worker: { format: 'es' },
  build: {
    target: 'es2019',
    chunkSizeWarningLimit: 1500,
  },
  test: {
    environment: 'node',
  },
} as any)
