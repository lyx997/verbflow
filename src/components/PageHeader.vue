<script setup lang="ts">
import { useRouter } from 'vue-router'
import Icon from './Icon.vue'
// back：默认显示返回按钮；传字符串时返回到指定路由（注意 Vue 会把缺省的 Boolean 属性当作 false，所以显式给默认值）
const props = withDefaults(defineProps<{ title?: string; back?: string | boolean; sub?: string }>(), { back: true })
const router = useRouter()
function goBack() {
  if (typeof props.back === 'string') router.push(props.back)
  else if (window.history.state?.back) router.back()
  else router.push('/')
}
</script>

<template>
  <header class="ph">
    <button v-if="back !== false" class="icon-btn" aria-label="返回" @click="goBack"><Icon name="left" :size="22" /></button>
    <div class="grow">
      <h1 v-if="title" class="ph-title">{{ title }}</h1>
      <div v-if="sub" class="tiny faint">{{ sub }}</div>
    </div>
    <slot />
  </header>
</template>

<style scoped>
.ph { display: flex; align-items: center; gap: 4px; min-height: 44px; margin: -4px -6px 12px; }
.ph-title { font-size: 18px; font-weight: 650; padding-left: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
