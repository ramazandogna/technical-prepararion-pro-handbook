<script setup lang="ts">
/**
 * Arka planın küçük olayları. Her duvarın kendi sahnesi, her paletin havada süzülen kendi parçası vardır.
 * Yalnızca transform ve opacity canlanır. Pencere açılınca durur, hareket istemeyen cihazda hiç oynamaz.
 */
import { computed } from 'vue'
import type { Tercih } from '@/alan/kayit'
const p = defineProps<{ duvar: Tercih['duvar']; palet: Tercih['palet'] }>()

type Hareket = 'dus' | 'yuksel' | 'gez' | 'yagmur'
/** Palet parçası: nasıl süzülür ve 20x20 çizimi */
const PARCA: Record<Tercih['palet'], [Hareket, string]> = {
  rei: [
    'yuksel',
    '<g fill="none" stroke="currentColor" stroke-width="1"><path d="M10 18V9M10 9L4 4M10 9l6-5M10 9L7 2M10 9l3-7M10 9L2.500 8M10 9l7.500-1"/></g><circle cx="10" cy="18" r="1.300"/>',
  ],
  nord: [
    'dus',
    '<path d="M10 2v16M3 6l14 8M17 6L3 14M10 5L8 3M10 5l2-2M10 15l-2 2M10 15l2 2" fill="none" stroke="currentColor" stroke-width="1.300" stroke-linecap="round"/>',
  ],
  dracula: [
    'gez',
    '<path d="M10 7l1.200-1.500.6 2C14 5.500 17 5.500 19.500 7c-2 .3-2.700 1.500-3 3-1.500-1-2.700-.7-3.500.5C12 9.700 10.800 10 10 12.500 9.200 10 8 9.700 7 10.500 6.200 9.300 5 9 3.500 10 3.200 8.500 2.500 7.300.5 7 3 5.500 6 5.500 8.200 7.500l.6-2z"/>',
  ],
  catppuccin: [
    'yuksel',
    '<ellipse cx="10" cy="13" rx="4.600" ry="3.800"/><circle cx="4" cy="8.500" r="1.900"/><circle cx="8" cy="5.500" r="1.900"/><circle cx="12.500" cy="5.500" r="1.900"/><circle cx="16.200" cy="8.700" r="1.900"/>',
  ],
  solarized: ['gez', '<circle cx="10" cy="10" r="2.600"/><circle cx="10" cy="10" r="6" opacity=".3"/>'],
  gruvbox: [
    'dus',
    '<path d="M10 1l2 4 3.500-1.500-.8 4L19 8.500l-3.800 2.700 1.300 3-4.500-.7-.7 5.500H10L8.500 13.500 4 14.200l1.300-3L1.500 8.500l4-1-.8-4L8 5z"/>',
  ],
  'tokyo-night': ['yagmur', '<rect x="9.300" width="1.400" height="20" rx=".7"/>'],
  'rose-pine': [
    'gez',
    '<path d="M10 3c2 2.500 2 4.500 0 7-2-2.500-2-4.500 0-7zM10 17c2-2.500 2-4.500 0-7-2 2.500-2 4.500 0 7zM3 10c2.500-2 4.500-2 7 0-2.500 2-4.500 2-7 0zM17 10c-2.500-2-4.500-2-7 0 2.500 2 4.500 2 7 0z"/>',
  ],
  sakura: [
    'dus',
    '<path d="M10 2c5 2 7 6.500 5.500 11-1 3-3.500 4.500-5.500 5.500-2-1-4.500-2.500-5.500-5.500C3 8.500 5 4 9 2l1 2.500z"/>',
  ],
  matcha: ['dus', '<path d="M17 3c1 8-3 13.500-9 13.500-1.500 0-2.700-.5-3.500-1.300L2 18l1.200-4C2.500 7.500 9 4 17 3z"/>'],
}
const parca = computed(() => PARCA[p.palet])
/** Beş parça yeter: [x%, boy, süre, gecikme, yana kayış] */
const YER = [
  [12, 15, 38, -4, 60],
  [34, 11, 47, -29, -50],
  [56, 17, 42, -16, 80],
  [72, 12, 52, -41, -70],
  [90, 14, 36, -22, -40],
] as const
/** Şehirde ara sıra yanıp sönen pencereler */
const PENCERE = [
  [622, 606],
  [668, 700],
  [744, 672],
  [770, 560],
  [812, 640],
  [846, 716],
  [902, 628],
  [934, 690],
  [520, 664],
  [560, 720],
  [1030, 650],
  [1090, 600],
  [330, 640],
  [250, 700],
] as const
</script>
<template>
  <div class="canli" :data-duvar="duvar" aria-hidden="true">
    <div class="sahne">
      <template v-if="duvar !== 'sade'">
        <svg
          v-for="[x, y, w, n] in [
            [120, 96, 250, 1],
            [640, 210, 190, 2],
            [1060, 70, 300, 3],
          ]"
          :key="n"
          class="sp c-bulut"
          :style="{ '--x': x, '--y': y, '--w': w, '--n': n }"
          viewBox="0 0 120 30"
        >
          <path d="M6 26c-8-1-7-10 2-10 1-8 14-10 18-3 5-9 22-9 25 1 7-6 19-3 20 4 9-4 20-1 20 5 8-1 12 3 6 3z" />
        </svg>
      </template>
      <i class="sp c-kayan" style="--x: 860; --y: 70; --w: 120" />

      <template v-if="duvar === 'dag'">
        <i class="sp c-sis" style="--x: -160; --y: 590; --w: 900; --n: 1" /><i
          class="sp c-sis"
          style="--x: 620; --y: 540; --w: 1000; --n: 2"
        />
        <svg class="sp c-kulube" style="--x: 1281; --y: 477; --w: 38" viewBox="0 0 46 44">
          <g class="duman">
            <circle cx="34" cy="8" r="3.500" />
            <circle cx="34" cy="8" r="3.500" />
            <circle cx="34" cy="8" r="3.500" />
          </g>
          <path class="govdesi" d="M8 24h30v20H8zM31 9h6v12h-6z" />
          <path class="catisi" d="M2 26L23 10l21 16z" />
          <path class="isigi" d="M18 30h9v8h-9z" />
        </svg>
        <svg class="sp c-kuslar" style="--x: -90; --y: 210; --w: 78" viewBox="0 0 78 34">
          <path
            v-for="[x, y] in [
              [0, 14],
              [20, 4],
              [38, 18],
              [58, 8],
            ]"
            :key="x"
            :transform="`translate(${x} ${y})`"
            d="M0 4q5-6 9 0 4-6 9 0"
          />
        </svg>
      </template>

      <template v-else-if="duvar === 'deniz'">
        <div class="sp c-yelken yelken" style="--x: 820; --y: 436; --w: 92">
          <svg viewBox="684 438 130 140">
            <path class="yel" d="M744 548V440l58 92zM736 548V462l-38 72z" />
            <path class="tekne" d="M686 554h126l-22 22h-84z" />
          </svg>
        </div>
        <i
          v-for="n in 5"
          :key="n"
          class="sp c-pirilti"
          :style="{ '--x': 1120 - 30 - n * 17, '--y': 530 + n * 27, '--w': 60 + n * 34, '--n': n }"
        />
        <svg class="sp c-dalga" style="--x: -60; --y: 690; --w: 1560" viewBox="0 0 1560 60" preserveAspectRatio="none">
          <path d="M0 22c160-24 300 18 520 4s320-26 520-4 340 18 520-4v42H0z" />
        </svg>
        <div class="sp c-yunus" style="--x: 1000; --y: 512; --w: 40">
          <svg viewBox="0 0 44 24"><path d="M2 20C6 8 18 2 30 5l3-4 3 6c4 2 6 5 7 8-4-2-8-2-11-1-3 6-9 6-9 6l1-4C16 15 8 16 2 20z" /></svg>
        </div>
      </template>

      <template v-else-if="duvar === 'sehir'">
        <i v-for="([x, y], i) in PENCERE" :key="i" class="sp c-pencere" :style="{ '--x': x, '--y': y, '--w': 7, '--n': i }" />
        <i class="sp c-uyari" style="--x: 1167; --y: 464; --w: 8" />
        <svg class="sp c-tren" style="--x: -340; --y: 782; --w: 320" viewBox="0 0 320 26">
          <path class="tr-govde" d="M0 4h272c24 0 40 10 48 18H0z" />
          <path class="tr-serit" d="M0 16h308l6 3H0z" />
          <path class="tr-cam" d="M282 8c10 1 17 4 22 7h-22z" />
          <rect v-for="n in 17" :key="n" class="tr-cam" :x="n * 15 - 7" y="7" width="9" height="5" rx="1" />
        </svg>
      </template>

      <template v-else-if="duvar === 'dalga'">
        <i class="sp c-isilti" style="--x: -400; --y: 480; --w: 420" />
        <svg class="sp c-koi" style="--x: 1470; --y: 778; --w: 96" viewBox="0 0 96 40">
          <path class="kuyruk" d="M72 20c8-10 16-12 22-12-4 5-6 9-6 12s2 7 6 12c-6 0-14-2-22-12z" />
          <path class="koi" d="M4 21C12 8 34 4 52 10c12 4 20 8 26 10-6 3-14 7-26 10C34 36 12 33 4 21z" />
          <path class="benek" d="M24 10c8-4 16-3 20 0-4 7-14 8-20 0zM52 14c6 0 10 3 12 6-5 3-12 1-12-6z" />
          <circle cx="14" cy="18" r="1.800" />
        </svg>
      </template>
      <i v-else class="sp c-kure" style="--x: 420; --y: 180; --w: 620" />
    </div>
    <svg
      v-for="([x, boy, sure, gecikme, yan], i) in YER"
      :key="palet + i"
      class="parca"
      :data-hareket="parca[0]"
      :style="{ left: `${x}%`, width: `${boy}px`, '--sure': `${sure}s`, '--gecikme': `${gecikme}s`, '--yan': `${yan}px`, '--i': i }"
      viewBox="0 0 20 20"
      v-html="parca[1]"
    />
  </div>
</template>
