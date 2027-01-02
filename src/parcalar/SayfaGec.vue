<script setup lang="ts">
/** Sayfalar arası geçiş. Bulunulan sayfa kırmızı mühür karesidir. */
import { t } from '@/alan/dil'
import { computed } from 'vue'
import { sayfaNolari } from '@/alan/sayfa'
import { konum, SAYFA_BOYLARI } from '@/durum/os'
import Secenekler from './Secenekler.vue'
const p = defineProps<{ sayfa: number; toplam: number }>()
const e = defineEmits<{ git: [number] }>()
const son = computed(() => Math.max(1, Math.ceil(p.toplam / konum.sayfaBoyu)))
const bas = computed(() => (p.sayfa - 1) * konum.sayfaBoyu)
const BOYLAR = SAYFA_BOYLARI.map((b) => [b, String(b)] as const)
function boy(b: (typeof SAYFA_BOYLARI)[number]) {
  // Ekrandaki ilk soru yeni boyda da görünsün
  const ilk = bas.value
  konum.sayfaBoyu = b
  e('git', Math.floor(ilk / b) + 1)
}
</script>
<template>
  <div class="sayfa-gec">
    <span class="sg-ozet">{{ t('{0}-{1} / {2} soru', bas + 1, Math.min(toplam, bas + konum.sayfaBoyu), toplam) }}</span>
    <nav v-if="son > 1" :aria-label="t('Sayfalar')">
      <button
        type="button"
        :aria-label="t('Önceki sayfa')"
        :title="t('Önceki sayfa')"
        :disabled="sayfa === 1"
        @click="$emit('git', sayfa - 1)"
      >
        ‹
      </button>
      <template v-for="(n, i) in sayfaNolari(sayfa, son)" :key="i">
        <i v-if="!n">…</i>
        <button
          v-else
          type="button"
          :aria-label="t('{0}. sayfa', n)"
          :title="t('{0}. sayfa', n)"
          :aria-current="n === sayfa ? 'page' : undefined"
          @click="$emit('git', n)"
        >
          {{ n }}
        </button>
      </template>
      <button
        type="button"
        :aria-label="t('Sonraki sayfa')"
        :title="t('Sonraki sayfa')"
        :disabled="sayfa === son"
        @click="$emit('git', sayfa + 1)"
      >
        ›
      </button>
    </nav>
    <div class="sg-boy">
      <span>{{ t('Sayfada') }}</span><Secenekler
        :ad="t('Bir sayfada kaç soru')"
        :secenekler="BOYLAR"
        :secili="konum.sayfaBoyu"
        @sec="boy"
      />
    </div>
  </div>
</template>
