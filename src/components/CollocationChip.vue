<script setup lang="ts">
// 单词的常见搭配：
//   收录在动词搭配库中 → 链接到搭配详情页
//   有释义 → 标签上直接显示中文，点开底部面板看例句、听发音
//   都没有（理论上不会出现，数据测试保证全覆盖）→ 点一下朗读
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { collocationGloss, phraseIdFor } from '../data'
import { useApp } from '../stores/app'
import Icon from './Icon.vue'
import SpeakButton from './SpeakButton.vue'

const props = defineProps<{ text: string }>()
const app = useApp()
const pid = computed(() => phraseIdFor(props.text))
const gloss = computed(() => collocationGloss(props.text))
const short = computed(() => gloss.value?.meaning.split('；')[0] ?? '')
const open = ref(false)

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
}
watch(open, (v) => (v ? window.addEventListener('keydown', onKey) : window.removeEventListener('keydown', onKey)))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <router-link v-if="pid" :to="`/phrase/${pid}`" class="chip active en" :title="'查看搭配详情：' + text" @click.stop>
    {{ text }} <Icon name="right" :size="12" />
  </router-link>

  <button v-else-if="gloss" type="button" class="chip outline cc" :aria-label="`${text}：${gloss.meaning}，查看例句`" @click.stop="open = true">
    <span class="en">{{ text }}</span><span class="cc-zh">{{ short }}</span>
  </button>

  <button v-else type="button" class="chip outline en" :aria-label="'朗读 ' + text" @click.stop="app.speak(text)">
    {{ text }} <Icon name="volume" :size="13" class="faint" />
  </button>

  <Teleport to="body">
    <transition name="fade">
      <div v-if="open && gloss" class="cc-backdrop" @click="open = false">
        <div class="cc-sheet card raised pop" role="dialog" :aria-label="text" @click.stop>
          <div class="row-between">
            <div class="row" style="gap: 4px">
              <span class="en cc-title">{{ gloss.text }}</span>
              <SpeakButton :text="gloss.text" />
            </div>
            <button class="icon-btn" aria-label="关闭" @click="open = false"><Icon name="x" :size="18" /></button>
          </div>
          <div class="cc-meaning">{{ gloss.meaning }}</div>
          <div class="cc-ex">
            <div class="row" style="gap: 2px; align-items: flex-start">
              <span class="en grow" style="font-size: 16px">{{ gloss.example.en }}</span>
              <SpeakButton :text="gloss.example.en" :size="17" />
            </div>
            <div class="small muted">{{ gloss.example.zh }}</div>
          </div>
          <button class="btn block" @click="open = false">知道了</button>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<style scoped>
.cc { gap: 6px; height: auto; min-height: 28px; padding: 3px 10px; }
.cc-zh { color: var(--text-3); font-size: 12px; }
.cc-backdrop { position: fixed; inset: 0; z-index: 200; background: rgba(0, 0, 0, 0.35); display: flex; align-items: flex-end; justify-content: center; padding: 12px; padding-bottom: calc(12px + env(safe-area-inset-bottom)); }
.cc-sheet { width: 100%; max-width: 560px; display: flex; flex-direction: column; gap: 10px; }
.cc-title { font-size: 22px; font-weight: 650; letter-spacing: -0.01em; }
.cc-meaning { font-size: 17px; font-weight: 600; }
.cc-ex { background: var(--bg-sunken); border-radius: 10px; padding: 10px 12px; }
</style>
