<script setup lang="ts">
/** Atlastaki küçük harita: büyüğüyle aynı hesaptan çizilir */
import { computed } from 'vue'
import { haritaKur, yukselti } from '@/alan/harita'
import { konuAcisi } from '@/alan/kimlik'
const p = defineProps<{ duraklar: { konu: string; oran: number }[]; yuzde: number }>()
const OLCEK = 0.3
const h = computed(() => haritaKur(1140, Math.max(1, p.duraklar.length)))
const yurunen = computed(() => p.duraklar.filter((d) => d.oran === 1).length)
</script>
<template>
  <svg
    class="mini-harita"
    :viewBox="`0 0 ${1140 * OLCEK} ${Math.max(190, h.boy * OLCEK)}`"
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
  >
    <g v-if="duraklar.length" :transform="`scale(${OLCEK})`">
      <path v-for="i in [2, 7, 12]" :key="i" class="h-tepe" :d="h.noktalar[i] ? yukselti(h.noktalar[i]!, 150, i) : ''" />
      <path v-for="(d, i) in h.parcalar" :key="i" class="h-yol" :class="{ gecti: i <= yurunen && yurunen }" :d="d" />
      <circle
        v-for="(d, i) in duraklar"
        :key="`d${i}`"
        class="kn"
        :class="{ dolu: d.oran === 1 }"
        :style="{ '--h': konuAcisi(d.konu) }"
        :cx="h.noktalar[i + 1]!.x"
        :cy="h.noktalar[i + 1]!.y"
        r="30"
      />
    </g>
    <!-- Kendi listesi: kullanıcının dizdiği kartlar -->
    <g v-else class="mh-kartlar">
      <rect
        v-for="i in 3"
        :key="i"
        :class="`z-${['zor', 'orta', 'kolay'][i - 1]}`"
        :x="96 + i * 16"
        :y="26 + i * 22"
        width="130"
        height="46"
        rx="9"
      />
      <path d="M160 124l7 7 13-14" />
    </g>
  </svg>
</template>
