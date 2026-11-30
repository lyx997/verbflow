<script setup lang="ts">
import { useRoute } from 'vue-router'
import Icon from './Icon.vue'
const route = useRoute()
const tabs = [
  { id: 'home', to: '/', label: '首页', icon: 'home' },
  { id: 'words', to: '/words', label: '词汇', icon: 'book' },
  { id: 'verbs', to: '/verbs', label: '动词', icon: 'verb' },
  { id: 'scenes', to: '/scenes', label: '场景', icon: 'map' },
  { id: 'me', to: '/me', label: '我的', icon: 'user' },
]
</script>

<template>
  <nav class="bnav">
    <router-link v-for="t in tabs" :key="t.id" :to="t.to" class="bnav-item" :class="{ on: route.meta.tab === t.id }">
      <Icon :name="t.icon" :size="22" />
      <span>{{ t.label }}</span>
    </router-link>
  </nav>
</template>

<style scoped>
.bnav {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 50;
  display: grid; grid-template-columns: repeat(5, 1fr);
  height: calc(var(--nav-h) + env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
  background: color-mix(in srgb, var(--bg-elev) 88%, transparent);
  backdrop-filter: saturate(1.6) blur(16px);
  -webkit-backdrop-filter: saturate(1.6) blur(16px);
  border-top: 1px solid var(--border);
}
.bnav-item { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-size: 11px; color: var(--text-3); font-weight: 500; }
.bnav-item.on { color: var(--accent); }
@media (min-width: 700px) {
  .bnav { left: 50%; transform: translateX(-50%); bottom: 14px; width: 440px; border: 1px solid var(--border); border-radius: 18px; height: var(--nav-h); padding-bottom: 0; box-shadow: var(--shadow); }
}
</style>
