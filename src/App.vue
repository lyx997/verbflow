<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useApp } from './stores/app'
import BottomNav from './components/BottomNav.vue'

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
    <router-view v-slot="{ Component }">
      <component :is="Component" :key="$route.path" />
    </router-view>
    <BottomNav v-if="!hideNav" />
  </template>
</template>

<style>
.boot { min-height: 100vh; display: grid; place-items: center; opacity: .8; }
</style>
