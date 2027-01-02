<script setup lang="ts">
/** Öğreticinin ışığı ve kartı. Altındaki ekran çalışmayı sürdürür, kullanıcı gerçekten dokunur. */
import { t } from '@/alan/dil'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { git } from '@/durum/komutlar'
import { os } from '@/durum/os'
import { rehberAdimlari, rehberIleri, rehberIzle, rehberKapat } from '@/durum/rehber'
import Dugme from './Dugme.vue'
const rota = useRoute()
const kart = ref<HTMLElement>()
const adimlar = rehberAdimlari()
const no = computed(() => os.rehber ?? 0)
const a = computed(() => adimlar[no.value]!)
const yerinde = computed(() => !a.value.yer || rota.path === a.value.yer)
const isik = ref<{ x: number; y: number; w: number; h: number } | null>(null)
const ust = ref<number | null>(null)
let kare = 0
let kaydirildi = ''
/** Hedef pencere açılırken, yazı inerken ve kaydırırken yer değiştirir. Kart ışığın altına, sığmazsa üstüne konur. */
function izle() {
  kare = requestAnimationFrame(izle)
  // Pencere açılıp kapanırken ölçü yanıltır, yerine oturması beklenir
  const oturdu = yerinde.value && !document.querySelector('.pencere-enter-active, .pencere-leave-active')
  const e = oturdu ? a.value.hedef?.map((h) => document.querySelector<HTMLElement>(h)).find((x) => x?.getClientRects().length) : null
  if (!e) {
    isik.value = null
    ust.value = null
    return
  }
  if (kaydirildi !== `${no.value}`) {
    kaydirildi = `${no.value}`
    e.scrollIntoView({ block: 'center' })
  }
  const r = e.getBoundingClientRect()
  const p = 8
  const x = Math.max(4, r.left - p)
  const y = Math.max(4, r.top - p)
  const yeni = { x, y, w: Math.min(innerWidth - 4, r.right + p) - x, h: Math.min(innerHeight - 4, r.bottom + p) - y }
  const k = isik.value
  if (!k || Math.abs(k.x - yeni.x) + Math.abs(k.y - yeni.y) + Math.abs(k.w - yeni.w) + Math.abs(k.h - yeni.h) > 0.5) isik.value = yeni
  const boy = kart.value?.offsetHeight ?? 180
  const alt = yeni.y + yeni.h + 14
  const ustte = yeni.y - boy - 14
  ust.value = alt + boy < innerHeight - 12 ? alt : ustte > 12 ? ustte : innerHeight - boy - 16
}
const sol = computed(() => {
  const k = isik.value
  if (!k) return undefined
  const en = Math.min(360, innerWidth - 24)
  return `${Math.max(12, Math.min(innerWidth - en - 12, k.x + k.w / 2 - en / 2))}px`
})
watch(no, () => kart.value?.focus({ preventScroll: true }))
let birak: (() => void) | undefined
/** Esc nerede olursa olsun atlar, üstte açık başka bir şey yoksa */
const esc = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && !os.arama && !os.iletisim && !os.menu && !os.sayfa) rehberKapat()
}
onMounted(() => {
  izle()
  birak = rehberIzle()
  addEventListener('keydown', esc)
  kart.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => {
  cancelAnimationFrame(kare)
  birak?.()
  removeEventListener('keydown', esc)
})
</script>
<template>
  <div class="rehber" :class="{ ortada: !isik }">
    <i v-if="isik" class="r-isik" :style="{ left: `${isik.x}px`, top: `${isik.y}px`, width: `${isik.w}px`, height: `${isik.h}px` }" />
    <section
      ref="kart"
      class="r-kart"
      role="dialog"
      :aria-label="t('Öğretici')"
      tabindex="-1"
      :style="isik ? { left: sol, top: `${ust}px` } : undefined"
    >
      <small>{{ no + 1 }} / {{ adimlar.length }}</small>
      <h2>{{ a.baslik }}</h2>
      <p aria-live="polite">{{ a.metin }}</p>
      <footer>
        <Dugme tur="sade" @click="rehberKapat()">{{ t('Öğreticiyi atla') }}</Dugme>
        <Dugme v-if="!yerinde" tur="ana" @click="git(a.yer!)">{{ t('Öğreticiye dön') }}</Dugme>
        <Dugme v-else-if="!a.oldu || a.dugme" tur="ana" @click="rehberIleri">{{ a.dugme ?? t('Devam') }}</Dugme>
        <span v-else class="soluk">{{ t('Sen yapınca geçer') }}</span>
      </footer>
      <span class="r-iz" aria-hidden="true"><i v-for="n in adimlar.length" :key="n" :class="{ gecti: n <= no + 1 }" /></span>
    </section>
  </div>
</template>
