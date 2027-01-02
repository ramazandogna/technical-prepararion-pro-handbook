<script setup lang="ts">
/**
 * Açıklama balonu. title yazan her öğede çalışır: fare üstünde durunca ya da klavyeyle gelince görünür.
 * İlk satır addır. Yeni satırdan sonrası varsa altına küçük açıklama olarak yazılır: kitap, soru, durak gibi içerik kartları.
 * Tarayıcının kendi balonu çıkmasın diye title, data-etiket'e taşınır.
 */
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
const metin = ref('')
const tus = ref('')
const alt = ref('')
const yer = ref({ x: 0, y: 0, ok: 0, alt: false })
const kutu = ref<HTMLElement>()
let hedef: HTMLElement | null = null
let z: ReturnType<typeof setTimeout> | undefined
let sonKapanis = 0
function bul(e: Event) {
  const h = (e.target as Element).closest?.<HTMLElement>('[title]:not(iframe), [data-etiket]') ?? null
  if (h?.title) {
    h.dataset.etiket = h.title
    h.removeAttribute('title')
  }
  return h
}
async function goster(h: HTMLElement) {
  // "Ara (⌘K)" yazılırsa parantezdeki kısayol ayrı bir tuş gibi görünür
  const [bas = '', ...kalan] = (h.dataset.etiket ?? '').split('\n')
  const m = /^(.*?)(?: \((.+)\))?$/.exec(bas)
  if (!h.isConnected || !m?.[1]) return
  metin.value = m[1]
  tus.value = m[2] ?? ''
  alt.value = kalan.join(' ')
  await nextTick()
  const r = h.getBoundingClientRect()
  const k = kutu.value
  if (!k) return
  const orta = r.left + r.width / 2
  const x = Math.max(8, Math.min(innerWidth - k.offsetWidth - 8, orta - k.offsetWidth / 2))
  const altta = r.top < k.offsetHeight + 16
  yer.value = { x, y: altta ? r.bottom + 9 : r.top - k.offsetHeight - 9, ok: orta - x, alt: altta }
}
function gel(h: HTMLElement | null, bekle: number) {
  if (h === hedef) return
  kapat()
  hedef = h
  // Az önce bir balon açıktıysa yenisi beklemeden gelir
  if (h) z = setTimeout(() => void goster(h), performance.now() - sonKapanis < 300 ? 60 : bekle)
}
function kapat() {
  clearTimeout(z)
  if (metin.value) sonKapanis = performance.now()
  metin.value = ''
  hedef = null
}
const ustune = (e: PointerEvent) => {
  const h = bul(e)
  if (e.pointerType === 'mouse') gel(h, 420)
}
const odak = (e: FocusEvent) => {
  const h = bul(e)
  if (h?.matches(':focus-visible')) gel(h, 500)
}
onMounted(() => {
  addEventListener('pointerover', ustune)
  addEventListener('focusin', odak)
  for (const o of ['pointerdown', 'keydown', 'wheel', 'blur'] as const) addEventListener(o, kapat, { passive: true })
})
onBeforeUnmount(() => {
  clearTimeout(z)
  removeEventListener('pointerover', ustune)
  removeEventListener('focusin', odak)
  for (const o of ['pointerdown', 'keydown', 'wheel', 'blur'] as const) removeEventListener(o, kapat)
})
</script>
<template>
  <div
    v-if="metin"
    ref="kutu"
    class="etiket"
    :class="{ alt: yer.alt, zengin: alt }"
    role="tooltip"
    :style="{ left: `${yer.x}px`, top: `${yer.y}px`, '--ok': `${yer.ok}px` }"
  >
    <b>{{ metin }}</b><small v-if="alt">{{ alt }}</small
    ><kbd v-if="tus">{{ tus }}</kbd>
  </div>
</template>
