<script setup lang="ts">
import { t } from '@/alan/dil'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { DURGUN, hedef, it, yaylan, type Hal } from '@/alan/dock'
import { SIMGE, type UygulamaId } from '@/alan/simgeler'
import { UYGULAMALAR } from '@/alan/uygulamalar'
import { useKayit } from '@/durum/kayit'
import { git } from '@/durum/komutlar'
import { os } from '@/durum/os'
import Svg from './Svg.vue'

/** deneme: kurulum ve ayarlardaki örnek. Basınca uygulama açmaz, efekt değişince kendini gösterir. */
const p = defineProps<{ deneme?: boolean }>()
const s = useKayit()
const rota = useRoute()
const simdiki = computed(() => (p.deneme ? 'masa' : (rota.meta.uygulama ?? 'masa')))
const efekt = computed(() => s.k.tercih.dock)
const kok = ref<HTMLElement>()
const uzerinde = ref<number | null>(null)
const ziplayan = ref<UygulamaId | null>(null)

// ---- hareket: ölçüler girişte bir kez alınır, her karede yalnızca transform yazılır ----
const ANAHTAR = ['s', 'y', 'r', 'p'] as const
let yerler: { x: number; en: number }[] = []
let dugmeler: HTMLElement[] = []
let haller: Hal[] = []
let hizlar: Hal[] = []
let imlec: number | null = null
let sonImlec = 0
let dokunma = false
let kare = 0
let onceki = 0
const sade = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function olc() {
  dugmeler = [...(kok.value?.querySelectorAll<HTMLElement>('button') ?? [])]
  // offsetLeft transform'dan etkilenmez, yani hep asıl yeri verir
  yerler = dugmeler.map((b) => ({ x: b.offsetLeft + b.offsetWidth / 2, en: b.offsetWidth }))
  if (haller.length !== dugmeler.length) {
    haller = dugmeler.map(() => ({ ...DURGUN }))
    hizlar = dugmeler.map(() => ({ s: 0, y: 0, r: 0, p: 0 }))
  }
}
function yaz() {
  const k = kok.value
  if (!k) return
  // Telefonda dock ekranı doldurur, komşuları itecek yer yoktur: simge üstlerine büyür
  const { kay, sol, sag } = efekt.value === 'buyutec' && !dokunma ? it(yerler, haller, sonImlec) : { kay: [], sol: 0, sag: 0 }
  k.style.setProperty('--sol', `${sol.toFixed(2)}px`)
  k.style.setProperty('--sag', `${sag.toFixed(2)}px`)
  k.style.setProperty('--mx', `${sonImlec.toFixed(1)}px`)
  k.style.setProperty('--guc', Math.max(...haller.map((h) => h.p)).toFixed(3))
  dugmeler.forEach((b, i) => {
    const h = haller[i]!
    b.style.setProperty('--x', `${(kay[i] ?? 0).toFixed(2)}px`)
    b.style.setProperty('--s', h.s.toFixed(4))
    b.style.setProperty('--y', `${(-h.y).toFixed(2)}px`)
    b.style.setProperty('--r', `${h.r.toFixed(2)}deg`)
    b.style.setProperty('--p', h.p.toFixed(3))
  })
}
function ilerle(t: number) {
  const dt = Math.min(0.05, (t - onceki) / 1000 || 0.016)
  onceki = t
  if (imlec !== null) sonImlec = imlec
  const [sertlik, sonum] = efekt.value === 'yay' ? [420, 0.42] : [620, 1]
  let durdu = true
  haller.forEach((h, i) => {
    const y = yerler[i]!
    const v = imlec === null || sade() ? DURGUN : hedef(efekt.value, imlec - y.x, y.en, dokunma)
    for (const a of ANAHTAR) {
      ;[h[a], hizlar[i]![a]] = yaylan(h[a], hizlar[i]![a], v[a], dt, sertlik, sonum)
      if (Math.abs(h[a] - v[a]) > 0.002 || Math.abs(hizlar[i]![a]) > 0.02) durdu = false
      else h[a] = v[a]
    }
  })
  yaz()
  kare = durdu ? 0 : requestAnimationFrame(ilerle)
}
function uyan() {
  if (kare) return
  onceki = performance.now()
  kare = requestAnimationFrame(ilerle)
}
function gel(x: number, parmak: boolean) {
  if (imlec === null) olc()
  // Dar ekranda fare de dokunma gibi davranır: dock ekranı doldurur, simgelerin yana açılacağı yer yoktur
  dokunma = parmak || matchMedia('(max-width: 860px)').matches
  imlec = x
  const n = yerler.findIndex((y) => Math.abs(x - y.x) <= y.en / 2)
  uzerinde.value = n < 0 ? null : n
  uyan()
}
function ayril() {
  imlec = null
  uzerinde.value = null
  uyan()
}
onBeforeUnmount(() => {
  cancelAnimationFrame(kare)
  clearInterval(gosteri)
})

// ---- fare, parmak, klavye ----
const yerel = (e: PointerEvent) => e.clientX - kok.value!.getBoundingClientRect().left
let parmakta = false
let birakildi = -Infinity
function bas(e: PointerEvent) {
  clearInterval(gosteri)
  if (e.pointerType === 'mouse') return
  parmakta = true
  gel(yerel(e), true)
}
function surdur(e: PointerEvent) {
  if (e.pointerType === 'mouse') {
    clearInterval(gosteri)
    return gel(yerel(e), false)
  }
  if (parmakta) gel(yerel(e), true)
}
/** Parmak nerede kalkarsa oradaki uygulama açılır, dock'tan uzaklaşıp bırakmak vazgeçmektir. */
function birak(e: PointerEvent) {
  if (e.pointerType === 'mouse' || !parmakta) return
  parmakta = false
  birakildi = e.timeStamp
  const r = kok.value!.getBoundingClientRect()
  const u = uzerinde.value === null ? undefined : UYGULAMALAR[uzerinde.value]
  ayril()
  if (u && e.type === 'pointerup' && e.clientY > r.top - 70) ac(u.id, u.yol)
}
function tikla(id: UygulamaId, yol: string, e: MouseEvent) {
  // Dokunuşu birak() açar. Tıklama beklenmez, hızlı kaydırmanın ardından hiç gelmeyebilir; gelirse ikinci kez sayılmaz. Klavyede detail 0'dır.
  if (!e.detail || e.timeStamp - birakildi > 700) ac(id, yol)
}
function odak(e: FocusEvent) {
  const b = e.target as HTMLElement
  if (b.matches(':focus-visible')) gel(b.offsetLeft + b.offsetWidth / 2, false)
}
function ac(id: UygulamaId, yol: string) {
  if (p.deneme) return
  os.kucultulen = null
  if (id === simdiki.value) return
  if (id !== 'masa') ziplayan.value = id
  git(yol)
}

// ---- örnek: seçilen efekti imleç geçiyormuş gibi bir kez oynatır ----
let gosteri: ReturnType<typeof setInterval> | undefined
watch(
  [efekt, kok],
  () => {
    clearInterval(gosteri)
    if (!p.deneme || !kok.value || sade()) return
    const en = kok.value.offsetWidth
    const bas = performance.now()
    gosteri = setInterval(() => {
      const t = (performance.now() - bas - 250) / 1900
      if (t > 1) {
        clearInterval(gosteri)
        ayril()
      } else if (t > 0) gel(en * (0.06 + 0.88 * (1 - Math.cos(t * Math.PI)) * 0.5), false)
    }, 16)
  },
  { flush: 'post' },
)
</script>
<template>
  <nav
    ref="kok"
    class="dock"
    :class="{ deneme }"
    :data-efekt="efekt"
    :aria-label="deneme ? t('Dock örneği') : t('Uygulamalar')"
    @pointerdown="bas"
    @pointermove="surdur"
    @pointerup="birak"
    @pointercancel="birak"
    @pointerleave="$event.pointerType === 'mouse' && ayril()"
    @focusin="odak"
    @focusout="ayril"
    @contextmenu.prevent
  >
    <template v-for="(u, i) in UYGULAMALAR" :key="u.id">
      <button
        type="button"
        :data-id="deneme ? undefined : u.id"
        :tabindex="deneme ? -1 : undefined"
        :class="{ kucuk: !deneme && os.kucultulen === u.id, zipla: ziplayan === u.id, uzerinde: uzerinde === i }"
        :aria-current="u.id === simdiki ? 'page' : undefined"
        @click="tikla(u.id, u.yol, $event)"
        @animationend="ziplayan = null"
      >
        <Svg :kod="SIMGE[u.id]()" /><span class="d-ad">{{ u.ad }}</span>
      </button>
      <hr v-if="u.id === 'masa'" />
    </template>
  </nav>
</template>
