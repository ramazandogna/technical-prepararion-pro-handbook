<script setup lang="ts">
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
</script>
<template>
  <svg class="duvar" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient v-for="n in 6" :id="`d${n - 1}`" :key="n" x1="0" y1="0" x2="0" y2="1">
        <stop :class="`u${n - 1}`" />
        <stop :class="`v${n - 1}`" offset="1" />
      </linearGradient>
      <radialGradient id="hale">
        <stop class="h0" />
        <stop class="h1" offset=".4" />
        <stop class="h2" offset="1" />
      </radialGradient>
    </defs>
    <rect width="1440" height="900" fill="url(#d0)" />
    <g class="yildiz" fill="#fff"><circle v-for="([x, y, r], i) in YILDIZ" :key="i" :cx="x" :cy="y" :r="r" /></g>
    <g class="gunes">
      <circle r="420" cx="1120" cy="0" fill="url(#hale)" />
      <circle class="disk" r="58" cx="1120" cy="0" />
    </g>
    <path fill="url(#d1)" d="M0 560l120-46 90 30 150-84 110 62 130-40 160 66 140-58 120 44 150-92 130 70 140-34v460H0z" />
    <path fill="url(#d2)" d="M0 628c130-50 230-44 360-10s250-50 390-34 210 60 350 26 220-74 340-40v330H0z" />
    <path fill="url(#d3)" d="M0 700c180-52 330 22 520-8s300-58 480-30 260 50 440-4v242H0z" />
    <path fill="url(#d4)" d="M0 786c110-40 220-38 330-6s250 46 420 30 260-36 380-40 200-22 310-36v166H0z" />
    <g fill="url(#d4)"><path v-for="[x, y, w] in CAM" :key="x" :d="`M${x} ${y}l-${w} ${w * 3}h${w * 2}z`" /></g>
    <path fill="url(#d5)" d="M0 852c260-34 480 22 760 6s460-40 680-14v56H0z" />
  </svg>
</template>
