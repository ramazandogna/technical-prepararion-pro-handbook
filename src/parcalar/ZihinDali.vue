<script setup lang="ts">
/** Zihin haritası: ortada konu, çevresinde soruları. Dallar zorluğun renginde çizilir, öğrenilenin dalı kalınlaşır. */
import { t } from '@/alan/dil'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { amblem, konuAcisi } from '@/alan/kimlik'
import { soru } from '@/alan/sorular'
import SoruSatiri from './SoruSatiri.vue'
import Svg from './Svg.vue'
const p = defineProps<{ konu: string; ad: string; ids: string[]; bitti: ReadonlySet<string>; konulu?: boolean }>()
const kok = ref<HTMLElement>()
const dallar = ref<{ d: string; z: string; dolu: boolean }[]>([])
const boyut = ref({ en: 0, boy: 0 })
const yari = (n: number) => Math.ceil(n / 2)
/** Kartların gerçek yeri ölçülür, başlık kaç satır olursa olsun dal kartın ortasına bağlanır */
function ciz() {
  const k = kok.value
  const o = k?.querySelector<HTMLElement>('.zihin-oz')
  if (!k || !o) return
  boyut.value = { en: k.clientWidth, boy: k.clientHeight }
  const tek = getComputedStyle(k).getPropertyValue('--tek-sutun').trim() === '1'
  const mx = o.offsetLeft + o.offsetWidth / 2
  const my = o.offsetTop + o.offsetHeight / 2
  dallar.value = [...k.querySelectorAll<HTMLElement>('.z-yaprak')].map((y) => {
    const id = y.dataset.id!
    const cy = y.offsetTop + y.offsetHeight / 2
    const sol = y.offsetLeft
    const sag = sol + y.offsetWidth
    let d: string
    if (tek)
      d = `M${mx} ${my}C${mx} ${my + 70} 13 ${o.offsetTop + o.offsetHeight} 13 ${o.offsetTop + o.offsetHeight + 34}V${cy - 16}Q13 ${cy} ${sol} ${cy}`
    else {
      const x = sag < mx ? sag : sol
      d = `M${mx} ${my}C${(mx + x) / 2} ${my} ${(mx + x) / 2} ${cy} ${x} ${cy}`
    }
    return { d, z: soru(id)!.zorluk, dolu: p.bitti.has(id) }
  })
}
let goz: ResizeObserver | undefined
onMounted(() => {
  ciz()
  goz = new ResizeObserver(ciz)
  goz.observe(kok.value!)
})
onBeforeUnmount(() => goz?.disconnect())
watch(
  () => [p.ids, p.bitti],
  () => nextTick(ciz),
)
</script>
<template>
  <div ref="kok" class="kn zihin" :style="{ '--h': konuAcisi(konu) }">
    <svg :viewBox="`0 0 ${boyut.en} ${boyut.boy}`" :width="boyut.en" :height="boyut.boy" aria-hidden="true">
      <path v-for="(b, i) in dallar" :key="i" :d="b.d" :class="[`z-${b.z}`, { dolu: b.dolu }]" pathLength="1" :style="{ '--i': i }" />
    </svg>
    <div class="zihin-oz">
      <Svg :kod="amblem(konu)" /><b>{{ ad }}</b
      ><small>{{ t('{0} / {1} öğrenildi', ids.filter((i) => bitti.has(i)).length, ids.length) }}</small>
    </div>
    <ul v-for="(l, t) in [ids.slice(0, yari(ids.length)), ids.slice(yari(ids.length))]" :key="t" :class="['z-kol', t ? 'sag' : 'sol']">
      <li v-for="id in l" :key="id" class="z-yaprak" :data-id="id">
        <SoruSatiri :id="id" :konusuz="!konulu" :cikar="konulu" dar :bitti="bitti.has(id)" />
      </li>
    </ul>
  </div>
</template>
