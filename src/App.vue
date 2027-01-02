<script setup lang="ts">
import { dilDegisiyor, t } from '@/alan/dil'
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { GRADYAN, isaret } from '@/alan/simgeler'
import { gunAnahtari } from '@/alan/zaman'
import { gorunumuBaslat } from '@/durum/gorunum'
import { useKayit } from '@/durum/kayit'
import { agiIzle, cevrimdisiHazirla } from '@/durum/ag'
import { defteriIzle } from '@/durum/defter'
import { haberleriIzle } from '@/durum/haber'
import { bildir, os, sonEkran } from '@/durum/os'
import { muzik } from '@/durum/muzik'
import { sekmeBasliginiIzle } from '@/durum/sekme'
import Acilis from '@/parcalar/Acilis.vue'
import DefterKulp from '@/parcalar/DefterKulp.vue'
import Centik from '@/parcalar/Centik.vue'
import Dock from '@/parcalar/Dock.vue'
import CanliDuvar from '@/parcalar/CanliDuvar.vue'
import Duvar from '@/parcalar/Duvar.vue'
import Iletisim from '@/parcalar/Iletisim.vue'
import Masaustu from '@/parcalar/Masaustu.vue'
import MenuCubugu from '@/parcalar/MenuCubugu.vue'
import Etiket from '@/parcalar/Etiket.vue'
import Sekmeler from '@/parcalar/Sekmeler.vue'
import Pencere from '@/parcalar/Pencere.vue'
import Svg from '@/parcalar/Svg.vue'
import { ekranlariIndir } from '@/yonlendirici'

// Masaüstünün ilk görüntüsünde olmayanlar sonradan iner
const SONRA = {
  arama: () => import('@/parcalar/Arama.vue'),
  kurulum: () => import('@/parcalar/Kurulum.vue'),
  menu: () => import('@/parcalar/MenuSayfasi.vue'),
  muzik: () => import('@/parcalar/MuzikPenceresi.vue'),
  rehber: () => import('@/parcalar/Rehber.vue'),
  defter: () => import('@/parcalar/Defter.vue'),
}
const Arama = defineAsyncComponent(SONRA.arama)
const Kurulum = defineAsyncComponent(SONRA.kurulum)
const MenuSayfasi = defineAsyncComponent(SONRA.menu)
const MuzikPenceresi = defineAsyncComponent(SONRA.muzik)
const Defter = defineAsyncComponent(SONRA.defter)
const Rehber = defineAsyncComponent(SONRA.rehber)

const s = useKayit()
const rota = useRoute()
const yon = useRouter()
const uyg = computed(() => rota.meta.uygulama ?? 'masa')
const kurulsun = computed(() => uyg.value === 'masa' && os.kurulum)
// Soru bağlantıları kurulumsuz okunur, kurulum masaüstüne gelince başlar
watch([() => os.hazir, uyg, () => s.kurulu], ([hazir, u, kurulu]) => {
  if (hazir && u === 'masa' && !kurulu) os.kurulum = true
})
const perde = ref(true)

/** Pencere dock simgesinden büyür, oraya küçülür. Masaüstü hep arkada durur. */
function kaynak(e: Element, kapanis = false) {
  const h = e as HTMLElement
  const r = document.querySelector(`.os > :is(.dock, .sekmeler) [data-id="${h.dataset.uyg}"]`)?.getBoundingClientRect()
  const n =
    !kapanis && os.basilan
      ? os.basilan
      : r?.width
        ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
        : { x: innerWidth / 2, y: innerHeight }
  h.style.transformOrigin = `${n.x - h.offsetLeft}px ${n.y - h.offsetTop}px`
}
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms))
const sade = matchMedia('(prefers-reduced-motion: reduce)').matches
function perdeyiAc() {
  os.hazir = true
  setTimeout(() => (perde.value = false), 260)
}
async function ac() {
  const bas = performance.now()
  const [tasinan] = await Promise.all([s.ac(), yon.isReady()])
  // İşareti yalnızca ilk kez gelen seyreder, geri dönen beklemez
  if (!s.kurulu && !sade) {
    await SONRA.kurulum()
    await bekle(900 - (performance.now() - bas))
  }
  // Masaüstünden girildiyse son açık pencere geri gelir
  if (rota.path === '/' && s.kurulu && sonEkran !== '/') await yon.replace(sonEkran)
  if (!sade && uyg.value === 'masa' && s.kurulu && s.gecerli.length && gununIlki()) os.acilis = true
  perdeyiAc()
  agiIzle()
  haberleriIzle()
  defteriIzle()
  if (tasinan) bildir(t('Eski ilerlemen taşındı'), t('{0} mühür ve not yeni masanda.', tasinan))
  const bosta = window.requestIdleCallback ?? ((is: () => void) => setTimeout(is, 600))
  bosta(() => {
    ekranlariIndir()
    cevrimdisiHazirla()
    Object.values(SONRA).forEach((y) => void y().catch(() => null))
  })
}
function gununIlki() {
  const gun = gunAnahtari(s.bugun)
  try {
    if (localStorage.getItem('temrin-acilis') === gun) return false
    localStorage.setItem('temrin-acilis', gun)
    return true
  } catch {
    return false
  }
}
async function yenidenAc() {
  os.hazir = false
  os.kapali = false
  perde.value = true
  await bekle(500)
  perdeyiAc()
}
gorunumuBaslat()
sekmeBasliginiIzle()
onMounted(() => {
  void ac()
  addEventListener('pointerdown', (e) => (os.basilan = { x: e.clientX, y: e.clientY }), true)
  addEventListener(
    'keydown',
    (e) => {
      os.basilan = null
      if ((e.metaKey || e.ctrlKey) && e.key === 'k' && os.hazir && !kurulsun.value) {
        e.preventDefault()
        os.arama = !os.arama
      }
    },
    true,
  )
  addEventListener('beforeunload', (e) => {
    if (s.k.tercih.kapanistaSor && s.kurulu && !os.kapali && !dilDegisiyor()) e.preventDefault()
  })
})
</script>
<template>
  <div class="gizli" aria-hidden="true" v-html="GRADYAN" />
  <div
    class="os"
    :class="{ hazir: os.hazir, tam: os.tamEkran && uyg !== 'masa', kuruluyor: kurulsun, acilis: os.acilis }"
    :data-uyg="uyg"
    :inert="!os.hazir || os.kapali"
  >
    <Duvar :tur="s.k.tercih.duvar" :canli="s.k.tercih.canli" />
    <CanliDuvar v-if="s.k.tercih.canli" :duvar="s.k.tercih.duvar" :palet="s.k.tercih.palet" />
    <Transition name="acilis" :duration="450"><Acilis v-if="os.acilis" /></Transition>
    <main>
      <Masaustu v-if="!kurulsun" :class="{ arkada: uyg !== 'masa' }" :inert="uyg !== 'masa'" />
      <div class="pencereler">
        <RouterView v-slot="{ Component }">
          <Transition name="pencere" mode="out-in" appear @before-enter="kaynak($event)" @before-leave="kaynak($event, true)">
            <Pencere v-if="uyg !== 'masa'" :id="uyg" :key="uyg" :data-uyg="uyg"><component :is="Component" /></Pencere>
          </Transition>
        </RouterView>
      </div>
      <Transition name="kurulum"><Kurulum v-if="kurulsun && os.hazir" /></Transition>
    </main>
    <MenuCubugu /><Sekmeler v-if="os.dar && !kurulsun" /><Dock v-else-if="!os.dar" />
    <DefterKulp v-if="uyg === 'masa' && s.kurulu && !kurulsun" />
    <Centik />
    <Transition name="defter"><Defter v-if="os.defter && !os.kapali" /></Transition>
    <Transition name="mp"><MuzikPenceresi v-if="muzik.acik && !os.kapali" /></Transition>
  </div>
  <Rehber v-if="os.rehber !== null && !kurulsun && os.hazir" />
  <MenuSayfasi v-if="os.sayfa" />
  <Etiket />
  <Arama v-if="os.arama" />
  <Iletisim v-if="os.iletisim" :key="os.iletisim.baslik" :i="os.iletisim" />
  <div v-if="perde || os.kapali" class="perde" :class="{ gidiyor: os.hazir && !os.kapali }">
    <div v-if="os.kapali">
      <Svg :kod="isaret(64)" />
      <p>{{ t('Görüşürüz, {0}.', s.k.tercih.ad) }}</p>
      <button type="button" class="dugme" @click="yenidenAc">{{ t('Temrin’i aç') }}</button>
    </div>
    <div v-else>
      <Svg :kod="isaret(88, 'canli')" /><span class="yukleme"><i /></span>
    </div>
  </div>
</template>
