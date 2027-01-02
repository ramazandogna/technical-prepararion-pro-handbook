<script setup lang="ts">
/**
 * Arka planın küçük olayları. Her duvarın kendi sahnesi, her paletin havada süzülen kendi parçası vardır.
 * Yalnızca transform ve opacity canlanır. Pencere açılınca durur, hareket istemeyen cihazda hiç oynamaz.
 */
import { computed, useId } from 'vue'
import type { Tercih } from '@/alan/kayit'
import { BALON, BALONLAR, BASAK, BASAKLAR, BAYRAK, KOPRU, MAHALLE, MAHYA, PENCERELER, VAPUR } from '@/alan/manzara'
import { KULTUR } from '@/alan/kultur'
const p = defineProps<{ duvar: Tercih['duvar']; palet: Tercih['palet'] }>()

const no = useId()
const hareketli = computed(() => KULTUR[p.duvar].filter((o) => o.hareket))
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
/** [x%, boy, süre, gecikme, yana kayış] */
const YER = [
  [6, 13, 34, -20, 50],
  [16, 17, 42, -4, 70],
  [29, 12, 38, -31, -50],
  [41, 15, 46, -12, 60],
  [53, 18, 40, -25, 80],
  [64, 12, 50, -38, -60],
  [74, 16, 36, -9, 50],
  [85, 13, 44, -33, -70],
  [94, 15, 39, -17, -40],
] as const
/** Sahte ama sabit rastgelelik: her açılışta aynı manzara */
const sira = (n: number, a: number, m: number) => (n * a + 7) % m
/** Şehir: pencerelerin yarısından azı kendi saatinde yanar, söner */
const ISIKLAR = PENCERELER.filter((p) => (p.i * 5 + p.b * 3) % 9 < 4).map((p) => ({
  ...p,
  sure: 8 + sira(p.i + p.b, 7, 15),
  gecikme: -sira(p.i * 3 + p.b, 29, 24),
  tv: (p.i + p.b) % 13 === 5,
}))
/** Yolda akan arabalar: [hız, gecikme, yön] */
const ARABA = Array.from({ length: 12 }, (_, i) => [24 + sira(i, 7, 15), -sira(i, 13, 38), i % 2] as const)
const DALGALAR = [
  [566, 7, 1],
  [640, 10, 2],
  [744, 13, 3],
] as const
/** Denizde kesintisiz akan dalga: 360 birimde bir tekrar eder */
const dalga = (h: number) =>
  `M0 ${h}${Array.from({ length: 6 }, (_, i) => `C${i * 360 + 90} 0 ${i * 360 + 90} 0 ${i * 360 + 180} ${h}S${i * 360 + 270} ${h * 2} ${i * 360 + 360} ${h}`).join('')}V${h * 2 + 40}H0z`
</script>
<template>
  <div class="canli" :data-duvar="duvar" aria-hidden="true">
    <div class="sahne">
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
      <i class="sp c-kayan" style="--x: 860; --y: 70; --w: 120" />

      <template v-if="duvar === 'dag'">
        <svg class="sp c-balon r2" style="--x: 1500; --y: 300; --w: 40" viewBox="0 0 54 78"><g v-html="BALON" /></svg>
        <svg
          v-for="([x, y, w, r], n) in BALONLAR"
          :key="x"
          class="sp c-balon duran"
          :class="[`r${r}`, { yuksekte: y < 400 }]"
          :style="{ '--x': x, '--y': y, '--w': w, '--n': n }"
          viewBox="0 0 54 78"
        >
          <g v-html="BALON" />
        </svg>
        <i
          v-for="n in 9"
          :key="`b${n}`"
          class="sp c-bocek"
          :style="{ '--x': 60 + ((n * 167) % 1320), '--y': 700 + ((n * 53) % 130), '--w': 5, '--n': n }"
        />
        <i class="sp c-sis" style="--x: -160; --y: 590; --w: 900; --n: 1" /><i
          class="sp c-sis"
          style="--x: 620; --y: 540; --w: 1000; --n: 2"
        />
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
        <svg class="sp c-fener" style="--x: 318; --y: 372; --w: 40" viewBox="0 0 40 92">
          <defs>
            <linearGradient :id="`${no}f`" gradientUnits="userSpaceOnUse" x1="-340" x2="380">
              <stop stop-color="#ffe9ad" stop-opacity="0" />
              <stop offset=".5" stop-color="#ffe9ad" />
              <stop offset="1" stop-color="#ffe9ad" stop-opacity="0" />
            </linearGradient>
          </defs>
          <g class="fe-isik" :fill="`url(#${no}f)`"><path d="M20 17L-330 -34v102zM20 17L370 -34v102z" /></g>
          <path class="fe-govde" d="M13 26h14l4 62H9z" />
          <path class="fe-serit" d="M12 42h16l1 12H11zM10.500 66h19l.800 12H9.700z" />
          <path class="fe-bas" d="M12 12h16v12H12zM10 12l10-9 10 9z" />
          <rect class="fe-lamba" x="15" y="14" width="10" height="8" rx="1" />
        </svg>
        <svg class="sp c-gemi" style="--x: 1480; --y: 502; --w: 84" viewBox="0 0 84 20">
          <path d="M2 12h78l-8 8H10zM16 12V6h22v6zM44 12V2h7v10zM55 12V7h12v5z" />
          <circle cx="62" cy="9.500" r="1.100" />
          <circle cx="22" cy="9" r="1.100" />
          <circle cx="30" cy="9" r="1.100" />
        </svg>
        <svg
          v-for="[y, h, n] in DALGALAR"
          :key="y"
          class="sp c-akan"
          :style="{ '--x': -360, '--y': y, '--w': 2160, '--n': n }"
          :viewBox="`0 0 2160 ${h * 2 + 40}`"
          preserveAspectRatio="none"
        >
          <path :d="dalga(h)" />
        </svg>
        <svg class="sp c-kuslar marti" style="--x: -90; --y: 300; --w: 62" viewBox="0 0 78 34">
          <path
            v-for="[x, y] in [
              [0, 14],
              [28, 2],
              [54, 18],
            ]"
            :key="x"
            :transform="`translate(${x} ${y})`"
            d="M0 4q5-6 9 0 4-6 9 0"
          />
        </svg>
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
        <div class="sp c-yunus" style="--x: 1000; --y: 512; --w: 40">
          <svg viewBox="0 0 44 24"><path d="M2 20C6 8 18 2 30 5l3-4 3 6c4 2 6 5 7 8-4-2-8-2-11-1-3 6-9 6-9 6l1-4C16 15 8 16 2 20z" /></svg>
        </div>
      </template>

      <template v-else-if="duvar === 'sehir'">
        <i v-for="n in 2" :key="`h${n}`" class="sp c-huzme" :style="{ '--x': n === 1 ? 560 : 1020, '--y': 130, '--w': 90, '--n': n }" />
        <div class="sp c-ucak" style="--x: -80; --y: 250; --w: 40">
          <svg viewBox="0 0 40 16"><path d="M2 9l6-1L4 1h3l8 6 15-1c4 0 8 1 8 2s-4 2-8 2l-15-1-6 6h-3l3-6-7 1z" /></svg><i />
        </div>
        <svg class="sp c-isiklar" style="--x: 0; --y: 0; --w: 1440" viewBox="0 0 1440 900">
          <circle v-for="([x, y], n) in KOPRU.isik" :key="`k${n}`" class="ko-isik" :style="{ '--n': n }" :cx="x" :cy="y" r="2.600" />
          <circle v-for="([x, y], n) in MAHYA" :key="`m${n}`" class="mahya" :style="{ '--n': n }" :cx="x + 1000" :cy="y + 416" r="1.700" />
        </svg>
        <div class="sp c-kopru" style="--x: 500; --y: 548; --w: 460">
          <i v-for="n in 7" :key="n" :class="{ ters: n % 2 }" :style="{ '--n': n }" />
        </div>
        <i
          v-for="(p, i) in ISIKLAR"
          :key="i"
          class="sp c-pencere"
          :class="{ tv: p.tv, sik: i % 2 }"
          :style="{ '--x': p.x, '--y': p.y, '--w': 7, '--sure': `${p.sure}s`, '--gecikme': `${p.gecikme}s` }"
        />
        <i class="sp c-uyari" style="--x: 606; --y: 422; --w: 8" /><i class="sp c-uyari" style="--x: 846; --y: 422; --w: 8" />
        <i class="sp c-neon" style="--x: 690; --y: 704; --w: 44" /><i class="sp c-neon iki" style="--x: 392; --y: 716; --w: 30" />
        <svg class="sp c-vapur" style="--x: -160; --y: 766; --w: 132" viewBox="0 0 132 40" v-html="VAPUR" />
        <svg class="sp c-kuslar marti" style="--x: -90; --y: 420; --w: 56" viewBox="0 0 78 34">
          <path
            v-for="[x, y] in [
              [0, 14],
              [28, 2],
              [54, 18],
            ]"
            :key="x"
            :transform="`translate(${x} ${y})`"
            d="M0 4q5-6 9 0 4-6 9 0"
          />
        </svg>

        <i
          v-for="([sure, gecikme, yon], i) in ARABA"
          :key="`a${i}`"
          class="sp c-araba"
          :class="{ ters: yon }"
          :style="{ '--x': -60, '--y': yon ? 812 : 804, '--w': 20, '--sure': `${sure}s`, '--gecikme': `${gecikme}s` }"
        />
      </template>

      <template v-else-if="duvar === 'dalga'">
        <svg
          v-for="s in 7"
          :key="s"
          class="sp c-pul"
          :style="{ '--x': -130, '--y': 404 + s * 62, '--w': 1700, '--n': s }"
          viewBox="0 0 1700 190"
        >
          <defs>
            <linearGradient :id="`${no}p${s}`" x1="0" y1="0" x2="0" y2="1">
              <stop :class="`u${Math.min(4, 1 + Math.floor((s - 1) / 1.6))}`" />
              <stop offset="1" :class="`v${Math.min(4, 1 + Math.floor((s - 1) / 1.6))}`" />
            </linearGradient>
          </defs>
          <g v-for="n in 14" :key="n" :transform="`translate(${(n - 1) * 128 + ((s - 1) % 2 ? 2 : 66)} 124)`">
            <circle r="92" :fill="`url(#${no}p${s})`" />
            <circle v-for="c in [70, 48, 26]" :key="c" :r="c" class="halka" />
          </g>
        </svg>
        <svg
          v-for="n in 5"
          :key="`f${n}`"
          class="sp c-kagit"
          :style="{ '--x': 620 + ((n * 173) % 760), '--y': 560, '--w': 20 + (n % 3) * 7, '--n': n }"
          viewBox="0 0 24 30"
        >
          <path d="M4 5h16l2 18c-5 4-15 4-20 0z" />
          <path class="alevi" d="M12 27c-3-1-3-4 0-7 3 3 3 6 0 7z" />
        </svg>
        <i class="sp c-isilti" style="--x: -400; --y: 480; --w: 420" />
        <svg
          v-for="[y, w, n] in [
            [778, 96, 0],
            [824, 64, 1],
            [470, 50, 2],
          ]"
          :key="`koi${n}`"
          class="sp c-koi"
          :style="{ '--x': 1470, '--y': y, '--w': w, '--n': n }"
          viewBox="0 0 96 40"
        >
          <path class="kuyruk" d="M72 20c8-10 16-12 22-12-4 5-6 9-6 12s2 7 6 12c-6 0-14-2-22-12z" />
          <path class="koi" d="M4 21C12 8 34 4 52 10c12 4 20 8 26 10-6 3-14 7-26 10C34 36 12 33 4 21z" />
          <path class="benek" d="M24 10c8-4 16-3 20 0-4 7-14 8-20 0zM52 14c6 0 10 3 12 6-5 3-12 1-12-6z" />
          <circle cx="14" cy="18" r="1.800" />
        </svg>
      </template>
      <template v-else-if="duvar === 'ankara'">
        <i
          v-for="([x, y], i) in MAHALLE"
          :key="x"
          class="sp c-pencere mahalle"
          :class="{ sik: i % 2 }"
          :style="{ '--x': x, '--y': y, '--w': 4, '--sure': `${9 + sira(i, 7, 15)}s`, '--gecikme': `${-sira(i, 29, 24)}s` }"
        />
        <!-- Bayrak ince şeritlere bölünür, her şerit bir öncekinin ardından yükselir: kumaş gibi dalgalanır -->
        <svg class="sp c-bayrak" style="--x: 921; --y: 277; --w: 51" viewBox="0 0 51 34">
          <defs>
            <clipPath v-for="n in 17" :id="`${no}b${n}`" :key="n"><rect :x="(n - 1) * 3" width="3.400" height="34" /></clipPath>
          </defs>
          <g v-for="n in 17" :key="n" class="serit" :style="{ '--n': n }">
            <g :clip-path="`url(#${no}b${n})`">
              <g v-html="BAYRAK" />
              <rect class="golge" :x="(n - 1) * 3" width="3.400" height="34" />
            </g>
          </g>
        </svg>
        <svg class="sp c-kuslar" style="--x: -90; --y: 250; --w: 74" viewBox="0 0 78 34">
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
        <!-- Ankara çiğdemi -->
        <svg
          v-for="n in 9"
          :key="`c${n}`"
          class="sp c-cigdem"
          :style="{
            '--x': [128, 372, 452, 962, 1138, 1284, 1344, 1404, 400][n - 1],
            '--y': 806 + ((n * 29) % 44),
            '--w': 20 + (n % 3) * 5,
            '--n': n,
          }"
          viewBox="0 0 24 40"
        >
          <path class="sap" d="M12 40Q11 28 12 20M12 40Q5 32 3 22M12 40q7-7 9-16" />
          <path class="cicek" d="M12 22C5 20 5 9 7 4c3 2 4 4 5 7 1-3 2-5 5-7 2 5 2 16-5 18z" />
          <path class="ic" d="M12 22c-3-4-3-12 0-19 3 7 3 15 0 19z" />
        </svg>
      </template>
      <template v-else>
        <svg
          v-for="n in 4"
          :key="`n${n}`"
          class="sp c-nota"
          :style="{ '--x': 1084 + ((n * 17) % 30), '--y': 462, '--w': 12 + (n % 3) * 3, '--n': n }"
          viewBox="0 0 24 28"
        >
          <path v-if="n % 2" d="M9 3l12-3v18a4.500 3.600 0 11-2.400-3.200V6L11.400 8v14a4.500 3.600 0 11-2.400-3.200z" />
          <path v-else d="M11 0c1 5 8 6 7 13-1-3-3-4.500-4.600-5v14a4.800 3.800 0 11-2.400-3.300z" />
        </svg>
        <!-- Turnalar: türkülerdeki gibi, ok biçiminde -->
        <svg class="sp c-kuslar turna" style="--x: -140; --y: 230; --w: 120" viewBox="0 0 120 60">
          <path
            v-for="[x, y] in [
              [96, 26],
              [74, 14],
              [74, 38],
              [50, 4],
              [50, 50],
              [26, -4],
            ]"
            :key="`${x}${y}`"
            :transform="`translate(${x} ${y})`"
            d="M0 4q5-6 9 0 4-6 9 0"
          />
        </svg>
        <svg
          v-for="([x, y, w], i) in BASAKLAR"
          :key="x"
          class="sp c-basak"
          :style="{ '--x': x, '--y': y - w * 2.25, '--w': w, '--n': i }"
          viewBox="0 0 40 90"
        >
          <g v-html="BASAK" />
        </svg>
      </template>
      <template v-for="(o, k) in hareketli" :key="duvar + k">
        <svg
          v-for="([x, taban, b], n) in o.yer"
          :key="n"
          class="sp kultur"
          :class="o.hareket"
          :style="{ '--x': x, '--y': taban - o.boy * Math.abs(b), '--w': o.en * Math.abs(b), '--n': n }"
          :viewBox="`0 0 ${o.en} ${o.boy}`"
        >
          <g :transform="b < 0 ? `translate(${o.en} 0) scale(-1 1)` : undefined" v-html="o.c" />
        </svg>
      </template>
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
