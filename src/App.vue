<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { GRADYAN, isaret } from '@/alan/simgeler'
import { icerikAl, soru } from '@/alan/sorular'
import { gorunumuBaslat } from '@/durum/gorunum'
import { useKayit } from '@/durum/kayit'
import { bildir, os, sonEkran } from '@/durum/os'
import Arama from '@/parcalar/Arama.vue'
import Dock from '@/parcalar/Dock.vue'
import CanliDuvar from '@/parcalar/CanliDuvar.vue'
import Duvar from '@/parcalar/Duvar.vue'
import Iletisim from '@/parcalar/Iletisim.vue'
import Kurulum from '@/parcalar/Kurulum.vue'
import Masaustu from '@/parcalar/Masaustu.vue'
import MenuCubugu from '@/parcalar/MenuCubugu.vue'
import Pencere from '@/parcalar/Pencere.vue'
import Rehber from '@/parcalar/Rehber.vue'
import Svg from '@/parcalar/Svg.vue'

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
  const r = document.querySelector(`.os > .dock [data-id="${h.dataset.uyg}"]`)?.getBoundingClientRect()
  const n =
    !kapanis && os.basilan
      ? os.basilan
      : r?.width
        ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
        : { x: innerWidth / 2, y: innerHeight }
  h.style.transformOrigin = `${n.x - h.offsetLeft}px ${n.y - h.offsetTop}px`
}
async function ac() {
  const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const sade = matchMedia('(prefers-reduced-motion: reduce)').matches
  const [tasinan] = await Promise.all([s.ac(), yon.isReady(), bekle(sade ? 150 : 1100)])
  // Masaüstünden girildiyse son açık pencere geri gelir
  if (rota.path === '/' && s.kurulu && sonEkran !== '/') await yon.replace(sonEkran)
  const q = soru(String(rota.params.id ?? ''))
  if (q) await Promise.race([icerikAl(q.id).catch(() => null), bekle(2500)])
  os.hazir = true
  setTimeout(() => (perde.value = false), 450)
  if (tasinan) bildir('Eski ilerlemen taşındı', `${tasinan} mühür ve not yeni masanda.`)
}
function bildirimDugmesi() {
  const d = os.bildirim?.dugme
  os.bildirim = null
  d?.is()
}
async function yenidenAc() {
  os.hazir = false
  os.kapali = false
  perde.value = true
  await new Promise((r) => setTimeout(r, 1100))
  os.hazir = true
  setTimeout(() => (perde.value = false), 450)
}
gorunumuBaslat()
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
    if (s.k.tercih.kapanistaSor && s.kurulu && !os.kapali) e.preventDefault()
  })
})
</script>
<template>
  <div class="gizli" aria-hidden="true" v-html="GRADYAN" />
  <div
    class="os"
    :class="{ hazir: os.hazir, tam: os.tamEkran && uyg !== 'masa', kuruluyor: kurulsun }"
    :data-uyg="uyg"
    :inert="!os.hazir || os.kapali"
  >
    <Duvar :tur="s.k.tercih.duvar" :canli="s.k.tercih.canli" />
    <CanliDuvar v-if="s.k.tercih.canli" :duvar="s.k.tercih.duvar" :palet="s.k.tercih.palet" />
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
    <MenuCubugu /><Dock />
    <Transition name="bildirim"
      ><div v-if="os.bildirim" :key="os.bildirim.id" class="bildirim" role="status">
        <Svg :kod="isaret(28)" />
        <p>
          <b>{{ os.bildirim.baslik }}</b>{{ os.bildirim.alt }}
        </p>
        <button v-if="os.bildirim.dugme" type="button" class="dugme" @click="bildirimDugmesi">
          {{ os.bildirim.dugme.ad }}
        </button>
      </div></Transition
    >
  </div>
  <Rehber v-if="os.rehber !== null && !kurulsun && os.hazir" />
  <Arama v-if="os.arama" />
  <Iletisim v-if="os.iletisim" :key="os.iletisim.baslik" :i="os.iletisim" />
  <div v-if="perde || os.kapali" class="perde" :class="{ gidiyor: os.hazir && !os.kapali }">
    <div v-if="os.kapali">
      <Svg :kod="isaret(64)" />
      <p>Görüşürüz, {{ s.k.tercih.ad }}.</p>
      <button type="button" class="dugme" @click="yenidenAc">Temrin’i aç</button>
    </div>
    <div v-else>
      <Svg :kod="isaret(88, 'canli')" /><span class="yukleme"><i /></span>
    </div>
  </div>
</template>
