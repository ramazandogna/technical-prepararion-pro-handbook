<script setup lang="ts">
/** Her dilin ilk alıştırması: kod yazılır, çalışır, çıktısı basılır, üstüne mühür vurulur. */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { muhurSvg } from '@/alan/simgeler'
import Svg from './Svg.vue'
const METIN = 'hello world'
const DILLER: [string, string, string][] = [
  ['JavaScript', "console.log('", "')"],
  ['Java', 'System.out.println("', '");'],
  ['Python', 'print("', '")'],
  ['SQL', "SELECT '", "';"],
  ['Go', 'fmt.Println("', '")'],
]
const no = ref(0)
/** koddan kaç harf yazıldı */
const yazilan = ref(0)
const cikti = ref(0)
const muhur = ref(false)
const boy = (n: number) => DILLER[n]![1].length + METIN.length + DILLER[n]![2].length
const dilim = (bas: number, m: string) => m.slice(0, Math.max(0, yazilan.value - bas))
let bitti = false
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms))
onMounted(async () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    yazilan.value = boy(0)
    cikti.value = METIN.length
    muhur.value = true
    return
  }
  for (let n = 0; !bitti; n = (n + 1) % DILLER.length) {
    no.value = n
    yazilan.value = 0
    await bekle(450)
    while (!bitti && yazilan.value < boy(n)) {
      yazilan.value++
      await bekle(28 + Math.random() * 46)
    }
    await bekle(380)
    muhur.value = false
    cikti.value = 0
    while (!bitti && cikti.value < METIN.length) {
      cikti.value++
      await bekle(42)
    }
    await bekle(320)
    muhur.value = true
    await bekle(3000)
  }
})
onBeforeUnmount(() => (bitti = true))
</script>
<template>
  <div class="hello">
    <div class="h-kod" aria-hidden="true">
      <small>{{ DILLER[no]![0] }}</small>
      <code
        >{{ dilim(0, DILLER[no]![1]) }}<b>{{ dilim(DILLER[no]![1].length, METIN) }}</b
        >{{ dilim(DILLER[no]![1].length + METIN.length, DILLER[no]![2]) }}<i
      /></code>
    </div>
    <h1 :aria-label="METIN">
      <span v-for="(h, i) in METIN" :key="i" aria-hidden="true" :class="{ var: i < cikti }">{{ h === ' ' ? '\u00a0' : h }}</span>
      <span class="h-muhur" :class="{ var: muhur }" aria-hidden="true"><Svg :kod="muhurSvg(120, -12)" /></span>
    </h1>
  </div>
</template>
