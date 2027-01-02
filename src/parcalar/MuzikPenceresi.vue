<script setup lang="ts">
/** Oynatıcının küçük penceresi. Başlığından tutulup taşınır, ekran değişince yerinde kalır. */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { t } from '@/alan/dil'
import { muzik, muzikKapat, oynaticiBirak, oynaticiKur, parcaAdi } from '@/durum/muzik'
import Simge from './Simge.vue'
const kok = ref<HTMLElement>()
const yuva = ref<HTMLElement>()
const yer = ref({ x: 0, y: 0 })
const tasiniyor = ref(false)
function tasi(e: PointerEvent) {
  if ((e.target as Element).closest('button')) return
  const h = e.currentTarget as HTMLElement
  const r = kok.value!.getBoundingClientRect()
  const bas = { x: e.clientX, y: e.clientY, kx: yer.value.x, ky: yer.value.y }
  h.setPointerCapture(e.pointerId)
  tasiniyor.value = true
  const git = (m: PointerEvent) => {
    const dx = Math.max(4 - r.left, Math.min(innerWidth - 4 - r.right, m.clientX - bas.x))
    const dy = Math.max(36 - r.top, Math.min(innerHeight - 4 - r.bottom, m.clientY - bas.y))
    yer.value = { x: bas.kx + dx, y: bas.ky + dy }
  }
  const bit = () => {
    tasiniyor.value = false
    h.removeEventListener('pointermove', git)
  }
  h.addEventListener('pointermove', git)
  h.addEventListener('pointerup', bit, { once: true })
  h.addEventListener('pointercancel', bit, { once: true })
}
const sigdir = () => (yer.value = { x: 0, y: 0 })
onMounted(() => {
  // YouTube bu elemanın yerine iframe koyar, Vue ona dokunmaz
  const e = document.createElement('div')
  yuva.value!.append(e)
  void oynaticiKur(e)
  addEventListener('resize', sigdir)
})
onBeforeUnmount(() => {
  oynaticiBirak()
  removeEventListener('resize', sigdir)
})
</script>
<template>
  <section
    ref="kok"
    class="muzik-pencere"
    :class="{ tasiniyor }"
    :aria-label="t('Müzik penceresi')"
    :style="{ translate: `${yer.x}px ${yer.y}px` }"
  >
    <header @pointerdown="tasi">
      <b>{{ muzik.simdi || parcaAdi(muzik.sira[muzik.no]) }}</b>
      <button type="button" :aria-label="t('Müziği kapat')" :title="t('Müziği kapat')" @click="muzikKapat"><Simge ad="kapat" /></button>
    </header>
    <div ref="yuva" class="mp-video" />
  </section>
</template>
