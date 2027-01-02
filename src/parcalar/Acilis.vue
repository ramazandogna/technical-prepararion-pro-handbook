<script setup lang="ts">
/** Günün ilk açılışı: masaüstü mozaikten ve bulanıktan gelir, yalnızca seri kartı nettir. Dokununca biter. */
import { onBeforeUnmount, onMounted } from 'vue'
import { os } from '@/durum/os'
import SeriKart from './SeriKart.vue'
const EN = 14
const BOY = 8
// Kartın durduğu alttan başlayıp yukarı doğru çözülür, sıra biraz dağınıktır
const TAS = Array.from({ length: EN * BOY }, (_, i) => {
  const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1
  return { o: 0.25 + r * 0.6, g: Math.round((BOY - Math.floor(i / EN)) * 45 + r * 260) }
})
const bitir = () => (os.acilis = false)
let z: ReturnType<typeof setTimeout>
onMounted(() => {
  z = setTimeout(bitir, 2300)
  addEventListener('pointerdown', bitir, { once: true })
  addEventListener('keydown', bitir, { once: true })
})
onBeforeUnmount(() => {
  clearTimeout(z)
  removeEventListener('pointerdown', bitir)
  removeEventListener('keydown', bitir)
})
</script>
<template>
  <div class="acilis-mozaik" aria-hidden="true" inert>
    <!-- Telefonda kart ilk ekranın altında kalır, açılışta ortada görünür -->
    <section v-if="os.dar" class="kart acilis-kart"><SeriKart mozaik /></section>
    <i v-for="(k, i) in TAS" :key="i" :style="{ '--o': k.o, '--g': `${k.g}ms` }" />
  </div>
</template>
