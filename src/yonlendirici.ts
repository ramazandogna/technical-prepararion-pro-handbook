import { createRouter, createWebHistory } from 'vue-router'
import type { UygulamaId } from '@/alan/simgeler'
import { soru } from '@/alan/sorular'
import { uygulama } from '@/alan/uygulamalar'
import { devamYolu } from '@/durum/komutlar'
import { konum } from '@/durum/os'

declare module 'vue-router' {
  interface RouteMeta {
    uygulama?: UygulamaId
  }
}

const Bos = { render: () => null }
export const yonlendirici = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: Bos, meta: { uygulama: 'masa' } },
    { path: '/calis', redirect: () => devamYolu() },
    { path: '/soru/:id', component: () => import('@/ekranlar/Calisma.vue'), meta: { uygulama: 'calis' } },
    { path: '/yollar', component: () => import('@/ekranlar/Yollar.vue'), meta: { uygulama: 'yol' } },
    { path: '/kitaplik', component: () => import('@/ekranlar/Kitaplik.vue'), meta: { uygulama: 'kitap' } },
    { path: '/notlar/:id?', component: () => import('@/ekranlar/Notlar.vue'), meta: { uygulama: 'not' } },
    { path: '/gecmis/:gun(\\d{4}-\\d{2}-\\d{2})?', component: () => import('@/ekranlar/Gecmis.vue'), meta: { uygulama: 'gecmis' } },
    { path: '/ayarlar/:bolum?', component: () => import('@/ekranlar/Ayarlar.vue'), meta: { uygulama: 'ayar' } },
    { path: '/:kalan(.*)*', redirect: '/' },
  ],
})
yonlendirici.beforeEach((h) => (h.path.startsWith('/soru/') && !soru(String(h.params.id)) ? '/kitaplik' : true))
yonlendirici.afterEach((h) => {
  const id = h.meta.uygulama ?? 'masa'
  const q = id === 'calis' ? soru(String(h.params.id)) : undefined
  document.title = id === 'masa' ? 'Temrin' : `${q?.baslik ?? uygulama(id).ad} · Temrin`
  konum.sonYol = h.fullPath
})
