import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import StudyView from './views/StudyView.vue'
import StageView from './views/StageView.vue'
import WordsView from './views/WordsView.vue'
import WordDetail from './views/WordDetail.vue'
import VerbsView from './views/VerbsView.vue'
import VerbDetail from './views/VerbDetail.vue'
import PhraseDetail from './views/PhraseDetail.vue'
import ScenesView from './views/ScenesView.vue'
import SceneDetail from './views/SceneDetail.vue'
import NetworkView from './views/NetworkView.vue'
import MeView from './views/MeView.vue'
import ReviewView from './views/ReviewView.vue'
import ReportView from './views/ReportView.vue'
import StatsView from './views/StatsView.vue'
import PracticeView from './views/PracticeView.vue'
import SettingsView from './views/SettingsView.vue'

// 使用 hash 路由：部署到 GitHub Pages 等静态托管无需服务端重写
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: HomeView, meta: { tab: 'home' } },
    { path: '/study', component: StudyView, meta: { tab: 'home' } },
    { path: '/study/:stage', component: StageView, meta: { tab: 'home', hideNav: true } },
    { path: '/words', component: WordsView, meta: { tab: 'words' } },
    { path: '/word/:id', component: WordDetail, meta: { tab: 'words' } },
    { path: '/verbs', component: VerbsView, meta: { tab: 'verbs' } },
    { path: '/verb/:id', component: VerbDetail, meta: { tab: 'verbs' } },
    { path: '/phrase/:id', component: PhraseDetail, meta: { tab: 'verbs' } },
    { path: '/scenes', component: ScenesView, meta: { tab: 'scenes' } },
    { path: '/scene/:id', component: SceneDetail, meta: { tab: 'scenes' } },
    { path: '/network', component: NetworkView, meta: { tab: 'verbs' } },
    { path: '/me', component: MeView, meta: { tab: 'me' } },
    { path: '/review', component: ReviewView, meta: { tab: 'home', hideNav: true } },
    { path: '/report/:date?', component: ReportView, meta: { tab: 'me' } },
    { path: '/stats', component: StatsView, meta: { tab: 'me' } },
    { path: '/practice', component: PracticeView, meta: { tab: 'me', hideNav: true } },
    { path: '/settings', component: SettingsView, meta: { tab: 'me' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, _from, saved) {
    if (to.hash) return { el: to.hash, top: 12 }
    return saved || { top: 0 }
  },
})
