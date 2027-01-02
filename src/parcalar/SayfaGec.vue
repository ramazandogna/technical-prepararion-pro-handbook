<script setup lang="ts">
/** Sayfalar arası geçiş. */
import { t } from '@/alan/dil'
import { computed } from 'vue'
import { konum, SAYFA_BOYLARI } from '@/durum/os'
import Sayfalar from './Sayfalar.vue'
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
    <Sayfalar :sayfa="sayfa" :son="son" @git="$emit('git', $event)" />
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
