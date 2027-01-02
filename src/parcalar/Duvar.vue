<script setup lang="ts">
import { useId } from 'vue'
import type { Tercih } from '@/alan/kayit'
import {
  AKDAMAR,
  ARKA,
  BALON,
  BALONLAR,
  CAMI,
  CAMI_ISIK,
  GALATA,
  GALATA_ISIK,
  KEMER_ISIK,
  KEMERLI,
  KOPRU,
  ON,
  PALMIYE,
  PENCERELER,
  PERI_ARKA,
  PERI_ON,
  periGovde,
  periKat,
  periOda,
  periSapka,
  SAAT_KULESI,
  SAAT_OYUK,
  VAPUR,
} from '@/alan/manzara'

/** Arka planlar tek paletten boyanır, günün vaktiyle birlikte değişir. Kurulumdaki küçük resimler de bu bileşendir. */
/** canli: tekneyi ve dalga pullarını üstteki canlı katman çizer */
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
/** Küçük resimde ve hareketsiz duvarda pencerelerin üçte biri yanar */
const YANAN = PENCERELER.filter((p) => (p.i * 7 + p.b * 5) % 11 < 4)
/** Saat kulesi gerçek saati gösterir */
const simdi = new Date()
const [akrep, yelkovan] = [(simdi.getHours() % 12) * 30 + simdi.getMinutes() / 2, simdi.getMinutes() * 6]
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
  <svg class="duvar" :data-duvar="tur" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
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
    <!-- Yukarı taşan pay: telefonda manzara aşağı kayınca tepede boşluk kalmaz -->
    <rect y="-120" width="1440" height="1020" :fill="d(0)" />
    <g class="yildiz" fill="#fff"><circle v-for="([x, y, r], i) in YILDIZ" :key="i" :cx="x" :cy="y" :r="r" /></g>
    <g class="gunes">
      <circle r="420" cx="1120" cy="0" :fill="`url(#${no}hale)`" />
      <circle v-if="tur !== 'sade'" class="disk" r="58" cx="1120" cy="0" />
    </g>
    <template v-if="tur === 'dag'">
      <path :fill="d(1)" d="M0 560l120-46 90 30 150-84 110 62 130-40 160 66 140-58 120 44 150-92 130 70 140-34v460H0z" />
      <path :fill="d(2)" d="M0 628c130-50 230-44 360-10s250-50 390-34 210 60 350 26 220-74 340-40v330H0z" />
      <path :fill="d(2)" d="M610 650c6-60 22-96 46-118 8-26 20-44 34-58 4-16 20-20 30-6 14 4 20 18 24 38 24 22 38 62 52 144z" />
      <g v-for="p in PERI_ARKA" :key="p[0]">
        <path class="peri" :d="periGovde(p)" />
        <path class="peri-kat" :d="periKat(p)" />
        <path class="peri-sapka" :d="periSapka(p)" />
        <path class="isikli oda" :d="periOda(p)" />
      </g>
      <path :fill="d(3)" d="M0 680c180-52 330 2 520-18s300-48 480-30 260 30 440 6v262H0z" />
      <path :fill="d(4)" d="M0 786c110-40 220-38 330-6s250 46 420 30 260-36 380-40 200-22 310-36v166H0z" />
      <g v-for="p in PERI_ON" :key="p[0]">
        <path class="peri on" :d="periGovde(p)" />
        <path class="peri-kat" :d="periKat(p)" />
        <path class="peri-sapka on" :d="periSapka(p)" />
        <path class="isikli oda" :d="periOda(p)" />
      </g>
      <template v-if="!canli">
        <g v-for="[x, y, w, r] in BALONLAR" :key="x" :class="`r${r}`" :transform="`translate(${x} ${y}) scale(${w / 54})`" v-html="BALON" />
      </template>
      <path :fill="d(5)" d="M0 852c260-34 480 22 760 6s460-40 680-14v56H0z" />
    </template>
    <template v-else-if="tur === 'deniz'">
      <path :fill="d(1)" d="M180 522c70-64 130-78 190-60 50-50 120-56 190-4 60 10 110 34 150 64z" />
      <path :fill="d(1)" d="M780 522c70-30 120-72 200-88 90-22 150 10 230 4s150-40 230-34v118z" />
      <g :fill="d(2)">
        <rect
          v-for="n in 19"
          :key="n"
          :x="900 + n * 28"
          :y="524 - 26 - ((n * 37) % 34)"
          width="26"
          :height="40 + ((n * 37) % 34)"
          :opacity="n > 9 && n < 13 ? 0 : 1"
        />
        <path d="M900 512h540v14H890z" />
      </g>
      <g class="isikli">
        <rect v-for="n in 34" :key="n" :x="934 + ((n * 53) % 490)" :y="492 + ((n * 17) % 22)" width="4" height="5" />
      </g>
      <g v-for="x in [1068, 1128, 1290]" :key="x" class="palmiye" :transform="`translate(${x} 436) scale(.8)`" v-html="PALMIYE" />
      <g transform="translate(1160 318)">
        <g class="saat-kulesi" v-html="SAAT_KULESI" />
        <g class="saat-oyuk" v-html="SAAT_OYUK" />
        <circle class="kadran" cx="40" cy="70" r="10.500" />
        <path class="ibre" d="M40 70v-5.500" :transform="`rotate(${akrep} 40 70)`" />
        <path class="ibre" d="M40 70v-8.500" :transform="`rotate(${yelkovan} 40 70)`" />
      </g>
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
      <path :fill="d(1)" d="M440 640c60-34 130-42 210-36 120 8 170-6 250-24 110-22 260-20 350 4 80 18 130 30 190 36v280H440z" />
      <g class="kopru">
        <path :d="KOPRU.ip" class="ip" />
        <path :d="KOPRU.kablo" class="kablo" />
        <path :d="KOPRU.ayak + KOPRU.yol" />
      </g>
      <g transform="translate(1000 416)">
        <g class="cami" v-html="CAMI" />
        <g class="isikli" v-html="CAMI_ISIK" />
      </g>
      <g transform="translate(906 414)">
        <g class="cami kule" v-html="GALATA" />
        <g class="isikli" v-html="GALATA_ISIK" />
      </g>
      <rect v-for="[x, w, h] in ARKA" :key="x" :x="x" :y="760 - h" :width="w" :height="h + 140" :fill="d(2)" />
      <rect v-for="[x, w, h] in ON" :key="x" :x="x" :y="800 - h" :width="w" :height="h + 100" rx="3" :fill="d(4)" />
      <g v-if="!canli" class="isikli">
        <rect v-for="(p, i) in YANAN" :key="i" :x="p.x" :y="p.y" width="7" height="9" rx="1" />
      </g>
      <path :fill="d(5)" d="M0 800h1440v100H0z" />
      <g v-if="!canli" transform="translate(1160 766)" v-html="VAPUR" />
    </template>
    <template v-else-if="tur === 'dalga'">
      <path
        :fill="d(1)"
        d="M380 620c60-90 130-128 190-176l14-8v-14h10v8h12v-8h10v8h12v-8h10v8h150v-8h10v8h12v-8h10v14c70 34 130 110 190 184z"
      />
      <path :fill="d(1)" d="M680 430v-78h-4v-8h20v8h-4v78zM734 430v-78h-4v-8h20v8h-4v78z" />
      <g transform="translate(880 356)">
        <g :fill="d(2)" v-html="KEMERLI" />
        <g class="isikli" v-html="KEMER_ISIK" />
      </g>
      <template v-for="(r, s) in canli ? 0 : 7" :key="r">
        <g v-for="n in 13" :key="n" :transform="`translate(${(n - 1) * 128 - (s % 2) * 64} ${590 + s * 62})`">
          <circle r="92" :fill="d(Math.min(4, 1 + Math.floor(s / 1.6)))" />
          <circle v-for="c in [70, 48, 26]" :key="c" :r="c" class="halka" />
        </g>
      </template>
    </template>
    <template v-else>
      <ellipse cx="260" cy="840" rx="760" ry="420" :fill="`url(#${no}hale)`" opacity=".55" />
      <path :fill="d(1)" opacity=".5" d="M560 606c150-22 250-62 340-116 50-30 90-52 130-50s84 28 130 58c90 54 180 88 280 108z" />
      <path class="kar" opacity=".6" d="M942 466c34-18 60-27 88-26s56 12 90 32l-30-4-22 16-30-18-28 16-24-16z" />
      <path :fill="d(1)" opacity=".75" d="M0 600h1440v300H0z" />
      <g transform="translate(1010 496)" class="cami" v-html="AKDAMAR" />
      <path :fill="d(2)" opacity=".35" d="M0 690c240-26 420 20 700 2s480-30 740-4v212H0z" />
    </template>
  </svg>
</template>
