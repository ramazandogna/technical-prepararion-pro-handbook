import { t } from '@/alan/dil'
import { createRouter, createWebHistory } from 'vue-router'
import type { UygulamaId } from '@/alan/simgeler'
import { KONU, konuBasligi, soru } from '@/alan/sorular'
import { uygulama } from '@/alan/uygulamalar'
import { soruYeri } from '@/durum/iz'
import { devamYolu } from '@/durum/komutlar'
import { konum, os } from '@/durum/os'

declare module 'vue-router' {
  interface RouteMeta {
    uygulama?: UygulamaId
  }
}

/** Bırakılan ekranların kaydırma yeri */
const yerler = new Map<string, number>()
const govde = () => document.querySelector('.pencere:not(.pencere-leave-active) .govde')
const Bos = { render: () => null }
export const yonlendirici = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // Kaydırılan sayfa değil penceredir. Geri dönünce bırakılan yer, ileri gidince baş gösterilir.
  scrollBehavior(h, k, kayitli) {
    const y = kayitli || os.geri ? (yerler.get(h.fullPath) ?? 0) : 0
    os.geri = false
    if (h.path === k.path) return false
    if (h.meta.uygulama === k.meta.uygulama) govde()?.scrollTo(0, y)
    else os.kaydir = y
    return false
  },
  routes: [
    { path: '/', component: Bos, meta: { uygulama: 'masa' } },
    // Paylaşılabilen İngilizce giriş, dili alan/dil.ts okur
    { path: '/en', component: Bos, meta: { uygulama: 'masa' } },
    { path: '/calis', redirect: () => devamYolu() },
    { path: '/soru/:id', component: () => import('@/ekranlar/Calisma.vue'), meta: { uygulama: 'calis' } },
    {
      path: '/yollar/:yol(ffs|fs|fe|be|sp|liste)?/:durak(\\d+)?',
      component: () => import('@/ekranlar/Yollar.vue'),
      meta: { uygulama: 'yol' },
    },
    { path: '/kitaplik/:konu?', component: () => import('@/ekranlar/Kitaplik.vue'), meta: { uygulama: 'kitap' } },
    { path: '/notlar/:id?', component: () => import('@/ekranlar/Notlar.vue'), meta: { uygulama: 'not' } },
    { path: '/gecmis/:gun(\\d{4}-\\d{2}-\\d{2})?', component: () => import('@/ekranlar/Gecmis.vue'), meta: { uygulama: 'gecmis' } },
    { path: '/ayarlar/:bolum?', component: () => import('@/ekranlar/Ayarlar.vue'), meta: { uygulama: 'ayar' } },
    { path: '/:kalan(.*)*', redirect: '/' },
  ],
})
yonlendirici.beforeEach((_, k) => {
  const g = govde()
  if (g) yerler.set(k.fullPath, g.scrollTop)
})
yonlendirici.beforeEach((h) => (h.path.startsWith('/soru/') && !soru(String(h.params.id)) ? '/kitaplik' : true))
yonlendirici.afterEach((h, k) => {
  const id = h.meta.uygulama ?? 'masa'
  const q = id === 'calis' ? soru(String(h.params.id)) : undefined
  const konu = id === 'kitap' ? String(h.params.konu) : ''
  document.title =
    id === 'masa'
      ? t('Temrin: yazılım mülakatlarına çalış')
      : t('{0} · Temrin', q?.baslik ?? (konu in KONU ? konuBasligi(konu) : uygulama(id).ad))
  // /en giriştir, kalınan yer değildir: geri dönülse dil yeniden değişirdi
  konum.sonYol = id === 'masa' ? '/' : h.fullPath
  if (id !== 'calis') return
  const soruId = String(h.params.id)
  const onceki = k.meta.uygulama
  // Sıradaki soruya geçince yoldaki durak da ilerler. Kitaplıktan açılan soru Kitaplıkta kalır.
  if (onceki === 'calis') konum.nereden = konum.nereden?.startsWith('/kitaplik') ? konum.nereden : soruYeri(soruId)
  else if (onceki && onceki !== 'masa') konum.nereden = k.fullPath
  else if (onceki || konum.soru !== soruId || !konum.nereden) konum.nereden = soruYeri(soruId)
})
