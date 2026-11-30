import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// base 使用相对路径，便于部署到 GitHub Pages 子路径（/repo-name/）
export default defineConfig({
  base: './',
  plugins: [vue()],
  build: {
    target: 'es2019',
    chunkSizeWarningLimit: 1500,
  },
  test: {
    environment: 'node',
  },
} as any)
