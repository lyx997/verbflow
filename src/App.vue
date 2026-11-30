<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useApp } from './stores/app'
import BottomNav from './components/BottomNav.vue'
import { applyUpdate, updateAvailable } from './pwa'

const app = useApp()
const route = useRoute()
const hideNav = computed(() => !!route.meta.hideNav)
onMounted(() => app.init())
const logoUrl = import.meta.env.BASE_URL + 'icon.svg'
</script>

<template>
  <div v-if="!app.ready" class="boot">
    <img :src="logoUrl" width="44" height="44" alt="" />
  </div>
  <template v-else>
    <div v-if="updateAvailable" class="update-bar" role="status">
      <span>有新版本可用</span>
      <button class="btn sm primary" @click="app.flush(); applyUpdate()">立即更新</button>
    </div>
    <router-view v-slot="{ Component }">
      <component :is="Component" :key="$route.path" />
    </router-view>
    <BottomNav v-if="!hideNav" />
  </template>
</template>

<style>
.boot { min-height: 100vh; display: grid; place-items: center; opacity: .8; }
.update-bar { position: sticky; top: 0; z-index: 150; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px; padding-top: calc(10px + env(safe-area-inset-top)); background: var(--accent-soft); color: var(--accent-text); font-weight: 600; font-size: 14px; }
</style>
