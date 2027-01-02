<script setup lang="ts">
/** Yolun haritası: başlangıçtan torii kapısına kıvrılan patika. Yürünen kısım kırmızı, duraklar konunun renginde. */
import { t } from '@/alan/dil'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { haritaKur, yay, yukselti } from '@/alan/harita'
import { amblem, konuAcisi } from '@/alan/kimlik'
import { muhurSvg } from '@/alan/simgeler'
import { soru } from '@/alan/sorular'
import { durakAdi, type Durak } from '@/alan/yollar'
import Svg from './Svg.vue'
const p = defineProps<{
  duraklar: Durak[]
  bitti: ReadonlySet<string>
  /** sıradaki durak, yol bittiyse -1 */ sira: number
  yuruyor: boolean
  ad: string
}>()
defineEmits<{ ac: [number] }>()
const kok = ref<HTMLElement>()
const en = ref(0)
let goz: ResizeObserver | undefined
onMounted(() => {
  en.value = kok.value!.clientWidth
  goz = new ResizeObserver(([e]) => (en.value = Math.round(e!.contentRect.width)))
  goz.observe(kok.value!)
})
onBeforeUnmount(() => goz?.disconnect())
const h = computed(() => (en.value ? haritaKur(en.value, p.duraklar.length) : null))
const biten = (d: Durak) => d.ids.filter((i) => p.bitti.has(i)).length
/** Yürünen parça sayısı: sıradaki durağa kadar olan yol boyanır */
const yurunen = computed(() => (p.sira < 0 ? p.duraklar.length + 1 : biten(p.duraklar[p.sira]!) || p.sira ? p.sira + 1 : 0))
const tepeler = computed(() =>
  (h.value?.noktalar ?? [])
    .map((m, i) => ({ m, i }))
    .filter(({ i }) => i % 4 === 2)
    .flatMap(({ m, i }) => [74, 112, 152].map((r) => ({ d: yukselti(m, r, i), aci: konuAcisi(p.duraklar[i - 1]?.konu ?? '') }))),
)
/** Patikanın boşluklarına serpilen küçük çizimler */
const SUS = [
  'M0 0l11-20 7 11 5-7 10 16z',
  'M6 0V-5M0-5l6-9 6 9zM1.500-11L6-18l4.500 7z',
  'M0-4c4-5 8-5 12 0s8 5 12 0M4 3c4-5 8-5 12 0s8 5 12 0',
]
const susler = computed(() => {
  const k = h.value
  if (!k) return []
  return k.noktalar.slice(0, -1).flatMap((a, i) => {
    const b = k.noktalar[i + 1]!
    if (i % 2 || Math.abs(a.y - b.y) > 90) return []
    return [{ x: (a.x + b.x) / 2 - 12, y: Math.max(a.y, b.y) + (k.sutun === 2 ? 66 : 84), d: SUS[(i / 2) % 3]! }]
  })
})
</script>
<template>
  <div ref="kok" class="harita" role="group" :aria-label="t('{0} haritası', ad)" :style="{ height: `${h?.boy ?? 600}px` }">
    <template v-if="h">
      <svg class="h-zemin" :viewBox="`0 0 ${h.en} ${h.boy}`" :width="h.en" :height="h.boy" aria-hidden="true">
        <path v-for="(t, i) in tepeler" :key="`t${i}`" class="kn h-tepe" :style="{ '--h': t.aci }" :d="t.d" />
        <path v-for="(s, i) in susler" :key="`s${i}`" class="h-sus" :transform="`translate(${s.x} ${s.y})`" :d="s.d" />
        <path v-for="(d, i) in h.parcalar" :key="`z${i}`" class="h-yol" :d="d" />
        <path v-for="(d, i) in h.parcalar.slice(0, yurunen)" :key="`y${i}`" class="h-yurunen" pathLength="1" :style="{ '--i': i }" :d="d" />
        <g class="h-pusula" :transform="`translate(34 ${h.boy - 34})`">
          <circle r="20" />
          <path d="M0-16L5 0H-5z" class="kuzey" />
          <path d="M0 16L5 0H-5z" />
        </g>
      </svg>
      <span class="h-uc" :style="{ left: `${h.noktalar[0]!.x}px`, top: `${h.noktalar[0]!.y}px` }">
        <svg viewBox="0 0 48 40" aria-hidden="true">
          <path class="cati" d="M3 20L24 4l21 16z" />
          <path class="duvari" d="M9 20h30v17H9z" />
          <path class="kapi" d="M20 37V26h8v11z" /></svg
        >{{ t('Başlangıç') }}
      </span>
      <div
        v-for="(d, i) in duraklar"
        :key="i"
        class="kn durak"
        :class="{ bitti: biten(d) === d.ids.length, simdi: i === sira && yuruyor }"
        :style="{ '--h': konuAcisi(d.konu), left: `${h.noktalar[i + 1]!.x}px`, top: `${h.noktalar[i + 1]!.y}px`, '--i': i }"
      >
        <button
          type="button"
          :aria-label="t('{0}. durak, {1}, {2} / {3}', i + 1, durakAdi(d), biten(d), d.ids.length)"
          :title="`${durakAdi(d)}\n${t('{0} sorudan {1} tanesi bitti', d.ids.length, biten(d))}`"
          @click="$emit('ac', i)"
        >
          <i
            v-for="(id, n) in d.ids"
            :key="id"
            :class="[`z-${soru(id)!.zorluk}`, { dolu: bitti.has(id) }]"
            :style="{ translate: `${yay(n, d.ids.length, 47).x}px ${yay(n, d.ids.length, 47).y}px` }"
          />
          <span class="tas"><Svg :kod="amblem(d.konu)" /></span>
          <Svg v-if="biten(d) === d.ids.length" class="d-muhur" :kod="muhurSvg(40, 12)" />
          <em v-if="i === sira && yuruyor">{{ t('Buradasın') }}</em>
          <b>{{ durakAdi(d) }}</b><small>{{ biten(d) ? `${biten(d)} / ${d.ids.length}` : t('{0} soru', d.ids.length) }}</small>
        </button>
      </div>
      <span
        class="h-uc varis"
        :class="{ vardi: sira < 0 }"
        :style="{ left: `${h.noktalar.at(-1)!.x}px`, top: `${h.noktalar.at(-1)!.y}px` }"
      >
        <svg viewBox="0 0 48 44" aria-hidden="true">
          <path d="M2 5c15 4.500 29 4.500 44 0l-1.500 7c-14 3-27 3-41 0zM8 18h32v4H8zM11 12h5v31h-5zM32 12h5v31h-5z" /></svg
        >{{ t('Mülakat') }}
      </span>
    </template>
  </div>
</template>
