<script setup lang="ts">
import { useId } from 'vue'
import type { Tercih } from '@/alan/kayit'

/** Arka planlar tek paletten boyanır, günün vaktiyle birlikte değişir. Kurulumdaki küçük resimler de bu bileşendir. */
/** canli: tekneyi üstteki canlı katman çizer */
defineProps<{ tur: Tercih['duvar']; canli?: boolean }>()
const no = useId()
const d = (n: number) => `url(#${no}d${n})`

const YILDIZ = [
  [820, 150, 1.2],
  [930, 60, 1.5],
  [1010, 210, 1.3],
  [1260, 70, 1.7],
  [1340, 190, 1.3],
  [1400, 90, 1.5],
  [1290, 330, 1.4],
  [210, 50, 1.2],
  [470, 44, 1.2],
  [860, 300, 1.2],
]
const CAM = [
  [40, 742, 13],
  [70, 722, 17],
  [104, 752, 12],
  [136, 736, 15],
  [1180, 742, 13],
  [1212, 718, 18],
  [1250, 736, 15],
  [1286, 712, 19],
  [1330, 728, 16],
  [1368, 708, 20],
  [1410, 724, 17],
] as const
/** Şehir: her satır [x, genişlik, yükseklik] */
const ARKA = [0, 70, 150, 210, 290, 350, 420, 500, 560, 640, 720, 780, 860, 940, 1000, 1080, 1210, 1270, 1350].map(
  (x, i) => [x, 52 + ((i * 29) % 34), 150 + ((i * 97) % 170)] as const,
)
const ON = [0, 96, 180, 284, 372, 470, 560, 668, 752, 850, 930, 1024, 1120, 1204, 1300, 1380].map(
  (x, i) => [x, 74 + ((i * 17) % 22), 96 + ((i * 61) % 120)] as const,
)
const PENCERE = ON.flatMap(([x, w, h], b) =>
  Array.from({ length: Math.floor((w - 16) / 15) * Math.floor((h - 20) / 20) }, (_, i) => {
    const s = Math.floor((w - 16) / 15)
    return { x: x + 12 + (i % s) * 15, y: 800 - h + 16 + Math.floor(i / s) * 20, yan: (i * 7 + b * 5) % 11 < 4 }
  }).filter((p) => p.yan),
)
const ISILTI = [
  [30, 4, 96],
  [52, 5, 150],
  [78, 5, 112],
  [106, 6, 190],
  [138, 6, 140],
  [172, 7, 230],
  [210, 7, 168],
  [252, 8, 280],
] as const
</script>
<template>
  <svg class="duvar" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient v-for="n in 6" :id="`${no}d${n - 1}`" :key="n" x1="0" y1="0" x2="0" y2="1">
        <stop :class="`u${n - 1}`" />
        <stop :class="`v${n - 1}`" offset="1" />
      </linearGradient>
      <radialGradient :id="`${no}hale`">
        <stop class="h0" />
        <stop class="h1" offset=".4" />
        <stop class="h2" offset="1" />
      </radialGradient>
    </defs>
    <rect width="1440" height="900" :fill="d(0)" />
    <g class="yildiz" fill="#fff"><circle v-for="([x, y, r], i) in YILDIZ" :key="i" :cx="x" :cy="y" :r="r" /></g>
    <g class="gunes">
      <circle r="420" cx="1120" cy="0" :fill="`url(#${no}hale)`" />
      <circle v-if="tur !== 'sade'" class="disk" r="58" cx="1120" cy="0" />
    </g>
    <template v-if="tur === 'dag'">
      <path :fill="d(1)" d="M0 560l120-46 90 30 150-84 110 62 130-40 160 66 140-58 120 44 150-92 130 70 140-34v460H0z" />
      <path :fill="d(2)" d="M0 628c130-50 230-44 360-10s250-50 390-34 210 60 350 26 220-74 340-40v330H0z" />
      <path :fill="d(3)" d="M0 700c180-52 330 22 520-8s300-58 480-30 260 50 440-4v242H0z" />
      <path :fill="d(4)" d="M0 786c110-40 220-38 330-6s250 46 420 30 260-36 380-40 200-22 310-36v166H0z" />
      <g :fill="d(4)"><path v-for="[x, y, w] in CAM" :key="x" :d="`M${x} ${y}l-${w} ${w * 3}h${w * 2}z`" /></g>
      <path :fill="d(5)" d="M0 852c260-34 480 22 760 6s460-40 680-14v56H0z" />
    </template>
    <template v-else-if="tur === 'deniz'">
      <path :fill="d(1)" d="M180 522c70-64 130-78 190-60 50-50 120-56 190-4 60 10 110 34 150 64z" />
      <path :fill="d(3)" d="M0 520h1440v380H0z" />
      <g class="isilti"><rect v-for="[y, h, w] in ISILTI" :key="y" :x="1120 - w / 2" :y="520 + y" :width="w" :height="h" :rx="h / 2" /></g>
      <path :fill="d(2)" opacity=".5" d="M0 590c120-16 240 14 360 2s240-18 360 0 240 14 360 0 240-16 360 0v310H0z" />
      <path :fill="d(4)" opacity=".75" d="M0 672c160-24 300 18 480 4s300-26 480-4 320 18 480-4v232H0z" />
      <g v-if="!canli">
        <path :fill="d(1)" d="M744 548V440l58 92zM736 548V462l-38 72z" />
        <path :fill="d(5)" d="M686 554h126l-22 22h-84z" />
      </g>
      <path :fill="d(5)" d="M0 792c200-44 380 26 620 10s500-60 820-8v106H0z" />
    </template>
    <template v-else-if="tur === 'sehir'">
      <path :fill="d(1)" d="M300 640l190-196c20-14 40-14 60 0l190 196z" />
      <path class="kar" d="M446 490l44-46c20-14 40-14 60 0l44 46-26-8-22 20-24-18-26 18-22-18z" />
      <rect v-for="[x, w, h] in ARKA" :key="x" :x="x" :y="760 - h" :width="w" :height="h + 140" :fill="d(2)" />
      <path :fill="d(4)" d="M1150 800l22-210h-10v-12h14l10-118 4-70 4 70 10 118h14v12h-10l22 210h-18l-22-90-22 90z" />
      <rect v-for="[x, w, h] in ON" :key="x" :x="x" :y="800 - h" :width="w" :height="h + 100" rx="3" :fill="d(4)" />
      <g class="isikli"><rect v-for="(p, i) in PENCERE" :key="i" :x="p.x" :y="p.y" width="7" height="9" rx="1" /></g>
      <path :fill="d(5)" d="M0 800h1440v100H0z" />
    </template>
    <template v-else-if="tur === 'dalga'">
      <template v-for="(r, s) in 7" :key="r">
        <g v-for="n in 13" :key="n" :transform="`translate(${(n - 1) * 128 - (s % 2) * 64} ${590 + s * 62})`">
          <circle r="92" :fill="d(Math.min(4, 1 + Math.floor(s / 1.6)))" />
          <circle v-for="c in [70, 48, 26]" :key="c" :r="c" class="halka" />
        </g>
      </template>
    </template>
    <template v-else>
      <ellipse cx="260" cy="840" rx="760" ry="420" :fill="`url(#${no}hale)`" opacity=".55" />
      <ellipse cx="1300" cy="980" rx="700" ry="380" :fill="d(1)" opacity=".7" />
    </template>
  </svg>
</template>
