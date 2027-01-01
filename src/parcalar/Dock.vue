<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { SIMGE, type UygulamaId } from '@/alan/simgeler'
import { UYGULAMALAR } from '@/alan/uygulamalar'
import { git } from '@/durum/komutlar'
import { os } from '@/durum/os'
import Svg from './Svg.vue'

const rota = useRoute()
const simdiki = computed(() => rota.meta.uygulama ?? 'masa')
const kok = ref<HTMLElement>()
const boy = reactive<Record<string, number>>({})
const ziplayan = ref<UygulamaId | null>(null)
/** macOS dock eğrisi: imlece yakın simge büyür, komşular yumuşakça eşlik eder */
function yaklas(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  for (const b of kok.value?.querySelectorAll<HTMLElement>('button') ?? []) {
    const r = b.getBoundingClientRect()
    const u = Math.min(1, Math.abs(e.clientX - r.left - r.width / 2) / 150)
    boy[b.dataset.id!] = 1 + (0.5 * (Math.cos(u * Math.PI) + 1)) / 2
  }
}
const uzaklas = () => Object.keys(boy).forEach((k) => delete boy[k])
function bas(id: UygulamaId, yol: string) {
  os.kucultulen = null
  if (id === simdiki.value) return
  if (id !== 'masa') ziplayan.value = id
  git(yol)
}
</script>
<template>
  <nav ref="kok" class="dock" aria-label="Uygulamalar" @pointermove="yaklas" @pointerleave="uzaklas">
    <template v-for="u in UYGULAMALAR" :key="u.id">
      <button
        type="button"
        :data-id="u.id"
        :class="{ kucuk: os.kucultulen === u.id, zipla: ziplayan === u.id }"
        :style="{ '--s': boy[u.id] ?? 1 }"
        :aria-current="u.id === simdiki ? 'page' : undefined"
        @click="bas(u.id, u.yol)"
        @animationend="ziplayan = null"
      >
        <Svg :kod="SIMGE[u.id]()" /><span class="d-ad">{{ u.ad }}</span>
      </button>
      <hr v-if="u.id === 'masa'" />
    </template>
  </nav>
</template>
