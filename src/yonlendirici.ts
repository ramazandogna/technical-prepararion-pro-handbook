import { t } from '@/alan/dil'
import { defineAsyncComponent, h, type Component } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import type { UygulamaId } from '@/alan/simgeler'
import { KONU, konuBasligi, soru } from '@/alan/sorular'
import { uygulama } from '@/alan/uygulamalar'
import { soruYeri } from '@/durum/iz'
import { devamYolu } from '@/durum/komutlar'
import { konum, os } from '@/durum/os'
import Iskelet from '@/parcalar/Iskelet.vue'

declare module 'vue-router' {
  interface RouteMeta {
    uygulama?: UygulamaId
  }
}

/** Bırakılan ekranların kaydırma yeri */
const yerler = new Map<string, number>()
const govde = () => document.querySelector('.pencere:not(.pencere-leave-active) .govde')
const Bos = { render: () => null }
const EKRANLAR = {
  calis: () => import('@/ekranlar/Calisma.vue'),
  yol: () => import('@/ekranlar/Yollar.vue'),
  kitap: () => import('@/ekranlar/Kitaplik.vue'),
  not: () => import('@/ekranlar/Notlar.vue'),
  gecmis: () => import('@/ekranlar/Gecmis.vue'),
  haber: () => import('@/ekranlar/Haberler.vue'),
  ayar: () => import('@/ekranlar/Ayarlar.vue'),
}
/** Pencere hemen açılır. Ekranın dosyası gecikirse içinde iskeleti durur, inince yerine geçer. */
function ekran(ad: keyof typeof EKRANLAR): Component {
  const C = defineAsyncComponent({
    loader: EKRANLAR[ad] as () => Promise<Component>,
    loadingComponent: Iskelet,
    errorComponent: Iskelet,
    delay: 80,
    onError: (_, yeniden, vazgec, n) => (n < 3 ? setTimeout(yeniden, 600 * n) : vazgec()),
  })
  return { render: () => h(C) }
}
/** Masaüstü açıldıktan sonra boş anda bütün ekranlar iner, pencereler beklemeden açılır */
export const ekranlariIndir = () => Object.values(EKRANLAR).forEach((y) => void y().catch(() => null))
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
    { path: '/soru/:id', component: ekran('calis'), meta: { uygulama: 'calis' } },
    {
      path: '/yollar/:yol(ffs|fs|fe|be|sp|liste)?/:durak(\\d+)?',
      component: ekran('yol'),
      meta: { uygulama: 'yol' },
    },
    { path: '/kitaplik/:konu?', component: ekran('kitap'), meta: { uygulama: 'kitap' } },
    { path: '/notlar/:id?', component: ekran('not'), meta: { uygulama: 'not' } },
    { path: '/gecmis/:gun(\\d{4}-\\d{2}-\\d{2})?', component: ekran('gecmis'), meta: { uygulama: 'gecmis' } },
    { path: '/haberler', component: ekran('haber'), meta: { uygulama: 'haber' } },
    { path: '/ayarlar/:bolum?', component: ekran('ayar'), meta: { uygulama: 'ayar' } },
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
