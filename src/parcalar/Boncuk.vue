<script setup lang="ts">
/**
 * Çentiğe asılı minik nazar boncuğu, aynı adlı uygulamamın tanıtımı.
 * Fareyle üstüne gelince ya da dokununca küçük kart açılır. Siteye yalnızca karttaki bağlantı götürür.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { t } from '@/alan/dil'
import Simge from './Simge.vue'
const kok = ref<HTMLElement>()
const dugme = ref<HTMLButtonElement>()
const acik = ref(false)
let z: ReturnType<typeof setTimeout> | undefined
function fare(e: PointerEvent, ac: boolean) {
  if (e.pointerType !== 'mouse') return
  clearTimeout(z)
  // Boncuktan karta geçerken kapanmasın
  z = setTimeout(() => (acik.value = ac), ac ? 120 : 260)
}
function bas() {
  clearTimeout(z)
  // Fareyle gelen kartı zaten açık bulur, basınca kapanması şaşırtır
  acik.value = matchMedia('(hover: hover)').matches || !acik.value
}
const disari = (e: PointerEvent) => !kok.value?.contains(e.target as Node) && (acik.value = false)
function esc(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !acik.value) return
  acik.value = false
  dugme.value?.focus()
}
onMounted(() => {
  addEventListener('pointerdown', disari)
  addEventListener('keydown', esc)
})
onBeforeUnmount(() => {
  clearTimeout(z)
  removeEventListener('pointerdown', disari)
  removeEventListener('keydown', esc)
})
</script>
<template>
  <div ref="kok" class="boncuk" @pointerenter="fare($event, true)" @pointerleave="fare($event, false)">
    <button ref="dugme" type="button" :aria-label="t('Boncuk’u tanı')" :aria-expanded="acik" @click="bas">
      <svg viewBox="0 0 20 40" aria-hidden="true">
        <path class="bo-ip" d="M10 0v21" />
        <circle class="bo-cam" cx="10" cy="29" r="9" />
        <circle class="bo-ak" cx="10" cy="29.400" r="5.600" />
        <circle class="bo-goz" cx="10" cy="29.600" r="3.500" />
        <circle class="bo-bebek" cx="10" cy="29.700" r="1.600" />
        <path class="bo-isik" d="M3.800 25.500a8 8 0 014.700-4" />
      </svg>
    </button>
    <Transition name="bo-kart">
      <div v-if="acik" class="bo-kart">
        <b>Boncuk</b>
        <p>{{ t('Geliştirdiğim uygulama: ekran ve ses kaydı, düzenleme, video ve resim oynatıcı') }}</p>
        <a href="https://boncuk.ramazandogna.com" target="_blank" rel="noopener" :title="t('{0} sitesini yeni sekmede aç', 'Boncuk')"
          >{{ t('Ürünü incele') }}<Simge ad="disari"
        /></a>
      </div>
    </Transition>
  </div>
</template>
