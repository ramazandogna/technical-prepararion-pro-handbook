<script setup lang="ts">
/** Şehrin küçük ögelerini manzaraya dizer. Işıklı pencereler gece kararmasın diye üstte ayrı durur. */
import type { Oge } from '@/alan/kultur'
defineProps<{ ogeler: readonly Oge[] }>()
const ISIK = /<g[^>]*class="isikli"[^>]*>.*?<\/g>|<path class="isikli"[^>]*\/>/g
const yeri = (o: Oge, [x, taban, s]: readonly [number, number, number]) => {
  const b = Math.abs(s)
  return `translate(${s < 0 ? x + o.en * b : x} ${taban - o.boy * b}) scale(${s} ${b})`
}
</script>
<template>
  <g v-for="(o, i) in ogeler" :key="i">
    <g v-for="(y, j) in o.yer" :key="j" :transform="yeri(o, y)">
      <g class="kultur" v-html="o.c.replace(ISIK, '')" />
      <g v-html="(o.c.match(ISIK) ?? []).join('')" />
    </g>
  </g>
</template>
