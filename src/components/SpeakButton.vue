<script setup lang="ts">
import { ref } from 'vue'
import { useApp } from '../stores/app'
import Icon from './Icon.vue'
const props = defineProps<{ text: string; slow?: boolean; size?: number; label?: boolean }>()
const app = useApp()
const playing = ref(false)
async function play(slow: boolean) {
  playing.value = true
  await app.speak(props.text, slow)
  playing.value = false
}
</script>

<template>
  <span class="speak" @click.stop>
    <button class="icon-btn" :class="{ on: playing }" :aria-label="'朗读 ' + text" title="正常语速" @click="play(false)">
      <Icon name="volume" :size="size || 19" />
    </button>
    <button v-if="slow !== false" class="icon-btn slow" aria-label="慢速朗读" title="慢速" @click="play(true)">
      <span class="slow-tag">慢</span>
    </button>
  </span>
</template>

<style scoped>
.speak { display: inline-flex; align-items: center; gap: 0; flex-shrink: 0; }
.slow-tag { font-size: 11px; font-weight: 650; border: 1.5px solid currentColor; border-radius: 5px; padding: 0 3px; line-height: 15px; }
</style>
