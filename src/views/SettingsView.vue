<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import type { StageId } from '../types'
import { useApp } from '../stores/app'
import { STAGES } from '../engine/planner'
import { DEFAULT_SETTINGS } from '../engine/storage'
import { browserTTS, bestVoice } from '../engine/tts'
import { stats } from '../data'
import PageHeader from '../components/PageHeader.vue'
import Icon from '../components/Icon.vue'
import { APP_VERSION, checkForUpdate, updateAvailable } from '../pwa'

const app = useApp()
const s = computed(() => app.data.settings)
const voices = ref(browserTTS.voices())
const msg = ref('')
const fileEl = ref<HTMLInputElement | null>(null)
const started = computed(() => Object.values(app.session.stages).some((x) => x.elapsedMs > 0 || x.done || x.index > 0))
const total = computed(() => STAGES.reduce((a, st) => a + s.value.stageMinutes[st.id], 0))

onMounted(() => {
  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.addEventListener?.('voiceschanged', () => (voices.value = browserTTS.voices()))
    setTimeout(() => (voices.value = browserTTS.voices()), 500)
  }
})

function setMinutes(id: StageId, v: string) {
  const n = Math.max(1, Math.min(60, Math.round(Number(v) || 1)))
  app.updateSettings({ stageMinutes: { ...s.value.stageMinutes, [id]: n } })
}
function resetMinutes() {
  app.updateSettings({ stageMinutes: { ...DEFAULT_SETTINGS.stageMinutes } })
}
function setNum(key: 'newNouns' | 'newVerbs' | 'coreVerbsPerDay', v: string, min: number, max: number) {
  app.updateSettings({ [key]: Math.max(min, Math.min(max, Math.round(Number(v) || min))) } as any)
  flash(started.value ? '已保存，将从明天的计划开始生效' : '已保存，可点击“按新设置重新生成今日计划”')
}
function regenerate() {
  app.regeneratePlan()
  flash('今日计划已按新设置重新生成')
}
function flash(t: string) {
  msg.value = t
  setTimeout(() => (msg.value = ''), 2600)
}
function testVoice() {
  app.speak('Could you confirm my reservation, please?')
}
const currentVoice = computed(() => bestVoice(s.value.voiceURI || undefined)?.name || '系统默认')

function doExport() {
  const blob = new Blob([app.exportJSON()], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `verbflow-backup-${app.today}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  flash('备份文件已导出')
}
async function doImport(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  try {
    const text = await f.text()
    if (!confirm('导入会用备份文件覆盖当前所有学习数据，确定继续吗？')) return
    app.importJSON(text)
    flash('数据已恢复')
  } catch (err: any) {
    alert('导入失败：' + (err?.message || '文件格式不正确'))
  } finally {
    if (fileEl.value) fileEl.value.value = ''
  }
}
// ---- 复制 / 粘贴备份文本：手机上换网址、换浏览器时比文件更方便 ----
const copyText = ref('')
const pasteText = ref('')
const showPaste = ref(false)
const copyBox = ref<HTMLTextAreaElement>()
async function doCopy() {
  copyText.value = app.exportJSON()
  await nextTick()
  const el = copyBox.value
  if (!el) return
  el.focus()
  el.select()
  el.setSelectionRange(0, copyText.value.length)
  let ok = false
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(copyText.value)
      ok = true
    } else ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  flash(ok ? '备份文本已复制，到新网址粘贴即可' : '请长按下方文本框，全选后复制')
}
function doPaste() {
  const text = pasteText.value.trim()
  if (!text) return
  try {
    JSON.parse(text)
  } catch {
    alert('粘贴的内容不完整或格式不对，请重新复制全部备份文本')
    return
  }
  if (!confirm('恢复会用这份备份覆盖当前所有学习数据，确定继续吗？')) return
  try {
    app.importJSON(text)
    pasteText.value = ''
    showPaste.value = false
    flash('数据已恢复')
  } catch (err: any) {
    alert('恢复失败：' + (err?.message || '格式不正确'))
  }
}

function doReset() {
  if (!confirm('确定清空全部学习记录吗？此操作无法撤销。建议先导出备份。')) return
  app.resetAll()
  flash('已清空全部数据')
}
</script>

<template>
  <main class="page stack-lg">
    <PageHeader title="设置" back="/me" />

    <section class="stack">
      <h3 class="section-title">外观</h3>
      <div class="seg">
        <button :class="{ on: s.theme === 'system' }" @click="app.updateSettings({ theme: 'system' })">跟随系统</button>
        <button :class="{ on: s.theme === 'light' }" @click="app.updateSettings({ theme: 'light' })"><Icon name="sun" :size="15" /> 浅色</button>
        <button :class="{ on: s.theme === 'dark' }" @click="app.updateSettings({ theme: 'dark' })"><Icon name="moon" :size="15" /> 深色</button>
      </div>
    </section>

    <section class="stack">
      <div class="row-between"><h3 class="section-title">每日学习时长 · 共 {{ total }} 分钟</h3><button class="btn ghost sm" @click="resetMinutes">恢复 30 分钟</button></div>
      <div class="list">
        <label v-for="st in STAGES" :key="st.id" class="list-item">
          <span class="grow">{{ st.name }}</span>
          <input class="input num" type="number" min="1" max="60" :value="s.stageMinutes[st.id]" @change="setMinutes(st.id, ($event.target as HTMLInputElement).value)" />
          <span class="tiny faint">分钟</span>
        </label>
      </div>
      <p class="tiny faint">计时只作为节奏参考，不会强制结束学习。</p>
    </section>

    <section class="stack">
      <h3 class="section-title">每日学习量</h3>
      <div class="list">
        <label class="list-item"><span class="grow">每日新名词</span><input class="input num" type="number" min="0" max="20" :value="s.newNouns" @change="setNum('newNouns', ($event.target as HTMLInputElement).value, 0, 20)" /></label>
        <label class="list-item"><span class="grow">每日新动词</span><input class="input num" type="number" min="0" max="20" :value="s.newVerbs" @change="setNum('newVerbs', ($event.target as HTMLInputElement).value, 0, 20)" /></label>
        <label class="list-item"><span class="grow">每日核心动词</span><input class="input num" type="number" min="1" max="3" :value="s.coreVerbsPerDay" @change="setNum('coreVerbsPerDay', ($event.target as HTMLInputElement).value, 1, 3)" /></label>
      </div>
      <button class="btn block" :disabled="started" @click="regenerate">{{ started ? '今日已开始学习，新设置将从明天生效' : '按新设置重新生成今日计划' }}</button>
    </section>

    <section class="stack">
      <h3 class="section-title">发音</h3>
      <div class="list">
        <label class="list-item">
          <span class="grow">英语语音</span>
          <select class="input select" style="width: 60%" :value="s.voiceURI" @change="app.updateSettings({ voiceURI: ($event.target as HTMLSelectElement).value })">
            <option value="">自动选择（{{ currentVoice }}）</option>
            <option v-for="v in voices" :key="v.uri" :value="v.uri">{{ v.name }} · {{ v.lang }}</option>
          </select>
        </label>
        <label class="list-item">
          <span class="grow">慢速语速</span>
          <input type="range" min="0.4" max="0.9" step="0.05" :value="s.slowRate" @input="app.updateSettings({ slowRate: Number(($event.target as HTMLInputElement).value) })" />
          <span class="tiny faint tabular" style="width: 36px">{{ s.slowRate.toFixed(2) }}</span>
        </label>
        <div class="list-item"><span class="grow">试听</span><button class="btn sm soft" @click="testVoice"><Icon name="volume" :size="15" /> 播放</button><button class="btn sm" @click="app.speak('Could you confirm my reservation, please?', true)">慢速</button></div>
      </div>
      <p v-if="!voices.length" class="tiny faint">当前浏览器没有提供英语语音。iOS / macOS Safari、Chrome、Edge 通常自带较自然的语音。</p>
    </section>

    <section class="stack">
      <h3 class="section-title">语音输入</h3>
      <div class="seg">
        <button :class="{ on: (s.voiceEngine || 'auto') === 'auto' }" @click="app.updateSettings({ voiceEngine: 'auto' })">自动</button>
        <button :class="{ on: s.voiceEngine === 'browser' }" @click="app.updateSettings({ voiceEngine: 'browser' })">浏览器自带</button>
        <button :class="{ on: s.voiceEngine === 'local' }" @click="app.updateSettings({ voiceEngine: 'local' })">本地识别</button>
      </div>
      <p class="tiny faint">
        浏览器自带：识别快、逐词实时显示，但安卓需要 Google 语音服务、iPhone 需要 Siri，部分手机用不了。本地识别：在网页里运行识别模型，只需要麦克风权限；首次下载约 40MB，说话时每一两秒更新一次文字。“自动”会优先用浏览器自带，安卓上用不了时自动改用本地识别。
      </p>
    </section>

    <section class="stack">
      <h3 class="section-title">AI 语义判分（预留，可选）</h3>
      <div class="card tight stack" style="gap: 8px">
        <input class="input" placeholder="https://your-ai-service/evaluate（留空则不启用）" :value="s.aiEndpoint" @change="app.updateSettings({ aiEndpoint: ($event.target as HTMLInputElement).value })" />
        <p class="tiny faint">第一版完全使用本地规则判题，离线可用。填写自建服务地址后，规则判为“错误”的翻译题会额外请求该服务做语义判断，失败时自动回退。</p>
      </div>
    </section>

    <section id="backup" class="stack">
      <h3 class="section-title">数据备份</h3>
      <div class="grid-2">
        <button class="btn" @click="doExport"><Icon name="download" :size="16" /> 导出 JSON</button>
        <button class="btn" @click="fileEl?.click()"><Icon name="upload" :size="16" /> 导入 JSON</button>
      </div>
      <input ref="fileEl" type="file" accept="application/json,.json" hidden @change="doImport" />
      <div class="grid-2">
        <button class="btn soft" @click="doCopy"><Icon name="flip" :size="16" /> 复制备份文本</button>
        <button class="btn soft" @click="showPaste = !showPaste"><Icon name="pencil" :size="16" /> 粘贴备份恢复</button>
      </div>
      <textarea v-if="copyText" ref="copyBox" class="input mono" style="height: auto; font-size: 12px" rows="3" readonly :value="copyText" @focus="($event.target as HTMLTextAreaElement).select()" />
      <div v-if="showPaste" class="stack" style="gap: 8px">
        <textarea v-model="pasteText" class="input mono" style="height: auto" rows="4" placeholder="在这里粘贴从另一个网址或浏览器复制的备份文本" />
        <button class="btn primary block" :disabled="!pasteText.trim()" @click="doPaste">恢复这份数据</button>
      </div>
      <p class="tiny faint">换网址或换浏览器：在旧的地方点“复制备份文本”，到新的地方点“粘贴备份恢复”，粘贴后恢复即可。</p>
      <button class="btn danger block" @click="doReset"><Icon name="trash" :size="16" /> 清空全部学习数据</button>
      <p class="tiny faint">数据保存在本机浏览器（IndexedDB + localStorage 双备份）。更换设备或清理浏览器前请先导出备份。</p>
    </section>

    <section class="card tight tiny muted">
      <div class="row-between" style="margin-bottom: 6px">
        <span>当前版本 <b class="tabular">{{ APP_VERSION }}</b></span>
        <button class="btn sm ghost" @click="checkForUpdate().then(() => flash(updateAvailable ? '发现新版本，点页面顶部“立即更新”' : '已是最新版本'))">检查更新</button>
      </div>
      VerbFlow · 知识库：{{ stats.words }} 个词汇（名词 {{ stats.nouns }} / 动词 {{ stats.verbs }} / 形容词副词 {{ stats.adjadv }} / 功能词 {{ stats.functionWords }}）· {{ stats.coreVerbs }} 个核心动词 · {{ stats.phrases }} 个搭配 · {{ stats.scenes }} 个场景 · {{ stats.sentences }} 个场景句
    </section>

    <transition name="fade"><div v-if="msg" class="toast">{{ msg }}</div></transition>
  </main>
</template>

<style scoped>
.seg { display: grid; grid-template-columns: repeat(3, 1fr); background: var(--bg-sunken); border-radius: 11px; padding: 3px; gap: 3px; }
.seg button { border: none; background: transparent; height: 36px; border-radius: 8px; font-size: 13px; font-weight: 550; color: var(--text-2); display: flex; align-items: center; justify-content: center; gap: 4px; }
.seg button.on { background: var(--bg-elev); color: var(--text); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
.num { width: 72px; height: 36px; text-align: center; padding: 0 6px; }
.toast { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(var(--nav-h) + 24px + env(safe-area-inset-bottom)); background: var(--text); color: var(--bg); padding: 10px 16px; border-radius: 10px; font-size: 14px; z-index: 100; box-shadow: var(--shadow); max-width: 90vw; }
</style>
