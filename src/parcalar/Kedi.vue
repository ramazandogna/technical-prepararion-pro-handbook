<script setup lang="ts">
/** Kartların üstünde oturan kedi. Üstüne gelince şehrinin oyuncağıyla oynar, dokununca oyuncağa vurur. */
import { onBeforeUnmount, ref } from 'vue'
import type { Tercih } from '@/alan/kayit'
import { t } from '@/alan/dil'
defineProps<{ duvar: Tercih['duvar'] }>()
const OYUNCAK: Record<Tercih['duvar'], string> = {
  // küçük balon, simit, tiftik yumağı, kelebek, nota, balık
  dag: '<path fill="#d9483b" d="M0-9c-6 0-8 4-8 8 0 5 5 8 6 10h4C3 7 8 4 8-1c0-4-2-8-8-8z"/><path fill="#ffe9c7" d="M0-9c-3 3-3 14-1 18h2C3 5 3-6 0-9z"/><path fill="#8a5a34" d="M-2 11h4v3h-4z"/>',
  sehir:
    '<circle r="6.500" fill="none" stroke="#b56a2c" stroke-width="4.600"/><g fill="#ffe6b8"><circle cx="-6" cy="-2" r=".9"/><circle cx="-2" cy="-6.500" r=".9"/><circle cx="4" cy="-5" r=".9"/><circle cx="6.500" cy="1" r=".9"/><circle cx="2" cy="6.500" r=".9"/><circle cx="-4" cy="5" r=".9"/></g>',
  deniz:
    '<g class="kanat"><path fill="#f0a63c" d="M0 0C-3-9-11-9-10-3c0 3 4 4 10 3zM0 0c-7 0-9 5-6 7s6-2 6-7zM0 0C3-9 11-9 10-3 10 0 6 1 0 0zM0 0c7 0 9 5 6 7S0 5 0 0z"/></g><path stroke="#3a2a20" stroke-width="1.600" stroke-linecap="round" d="M0-4v9"/>',
  dalga:
    '<path fill="#fff6ec" d="M-10 0c4-6 12-6 16-1l5-4v10L6 1C2 6-6 6-10 0z"/><path fill="#d9483b" d="M-4-3.800c3-1.200 6-.8 7.500.3-1.500 3-5 3-7.500-.3z"/><circle cx="-7" cy="-.6" r=".9" fill="#20262b"/>',
  ankara:
    '<circle r="8" fill="#c65a7c"/><path fill="none" stroke="#f3c1d0" stroke-width="1.300" d="M-7-3c5-2 10 0 13 5M-6 4C-3-1 2-5 6-5M-2 7.500C1 3 4 0 7.600-1"/><path fill="none" stroke="#c65a7c" stroke-width="1.400" stroke-linecap="round" d="M6 5c5 3 7 0 11 3"/>',
  kirsehir: '<path fill="#8a4b2a" d="M-4-9L9-12V5.500a4.200 3.400 0 11-2.400-3V-6.500L-1.600-4.500V9a4.200 3.400 0 11-2.400-3z"/>',
}
const oyun = ref(false)
const oyuncak = ref<SVGGElement>()
let z: ReturnType<typeof setTimeout> | undefined
function basla(e: PointerEvent) {
  if (e.pointerType === 'mouse') oyun.value = true
}
const bitir = (e: PointerEvent) => e.pointerType === 'mouse' && (oyun.value = false)
/** Dokununca oyuncak havalanır. Parmakla oynayan için oyun kendi kendine biter. */
function vur() {
  clearTimeout(z)
  const fareyle = oyun.value && !z
  oyun.value = true
  if (!fareyle) z = setTimeout(() => ((oyun.value = false), (z = undefined)), 4200)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  oyuncak.value?.animate(
    [
      { translate: '0 0', rotate: '0deg' },
      { translate: '-9px -26px', rotate: '-200deg', offset: 0.4, easing: 'ease-in' },
      { translate: '0 0', rotate: '-360deg', offset: 0.8 },
      { translate: '0 -5px', rotate: '-360deg', offset: 0.9 },
      { translate: '0 0', rotate: '-360deg' },
    ],
    { duration: 950, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
  )
}
onBeforeUnmount(() => clearTimeout(z))
</script>
<template>
  <button
    type="button"
    class="kedi"
    :title="t('Kediyle oyna')"
    :class="{ oyun }"
    :data-duvar="duvar"
    :aria-label="t('Kediyle oyna')"
    @pointerenter="basla"
    @pointerleave="bitir"
    @click="vur"
  >
    <svg viewBox="0 0 96 74" aria-hidden="true">
      <path class="ke-kuyruk" d="M66 68c14 2 22-6 18-16-2-5-8-5-8 0" />
      <path class="ke-k1" d="M40 72c-4-18 2-34 14-36 14 1 20 20 17 36z" />
      <path class="ke-k2" d="M41 72c-2-12 1-22 7-27 5 8 5 18 3 27z" />
      <g class="ke-desen"><path d="M70 50c-6 0-9 2-11 5M71.500 58c-6 0-9 1-12 4" /></g>
      <path class="ke-k1 ke-arka" d="M54 72c-1-8 4-13 10-12 6 0 8 6 7.500 12z" />
      <g class="ke-pati"><path d="M44 50c-3 6-4 12-4 19" /></g>
      <path class="ke-pati-2" d="M50 52c-1 6-1 11-1 17" />
      <g class="ke-bas">
        <path class="ke-k1" d="M33 22l-1-14 10 7zM57 22l2-14-11 7z" />
        <path class="ke-ic" d="M35 17l-.600-5.500 4.600 3.500zM55.500 17l1-5.500-5 3.500z" />
        <ellipse class="ke-k1" cx="45" cy="26" rx="14.500" ry="12.500" />
        <path class="ke-yama" d="M45 13.500c9 0 14.500 6 14.500 12.500 0 3-1 5-2 6.500-7-3-12-9-12.500-19z" />
        <path class="ke-k2" d="M45 38.500c-6 0-9-3-9-6s4-4.500 9-4.500 9 1.500 9 4.500-3 6-9 6z" />
        <g class="ke-desen"><path d="M41 14.500v4M45 14v5M49 14.500v4" /></g>
        <g class="ke-goz">
          <ellipse class="sol" cx="39" cy="25.500" rx="3.300" ry="3.600" />
          <ellipse class="sag" cx="51" cy="25.500" rx="3.300" ry="3.600" />
          <g class="ke-bebek">
            <ellipse cx="39" cy="25.500" rx="1.400" ry="2.900" />
            <ellipse cx="51" cy="25.500" rx="1.400" ry="2.900" />
          </g>
        </g>
        <path class="ke-burun" d="M43.500 30.500h3L45 32.200z" />
        <path
          class="ke-biyik"
          d="M45 32.200v1.600m0 0c-1 1.400-2.600 1.400-3.400.5m3.400-.5c1 1.400 2.600 1.400 3.400.5M35 31l-8-1.500M35 33.500l-7.500 1.200M55 31l8-1.500M55 33.500l7.500 1.200"
        />
      </g>
      <g class="ke-oyuncak"><g ref="oyuncak" v-html="OYUNCAK[duvar]" /></g>
    </svg>
  </button>
</template>
