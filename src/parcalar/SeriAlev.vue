<script setup lang="ts">
/** Adın yanındaki alev. On beş güne kadar her gün biraz harlanır, sonra her beş günde bir kıvılcım ekler. */
import { computed } from 'vue'
import { t } from '@/alan/dil'
import { alev } from '@/alan/simgeler'
import { kor } from '@/alan/zaman'
import { useKayit } from '@/durum/kayit'
import { git } from '@/durum/komutlar'
import Svg from './Svg.vue'
const s = useKayit()
const k = computed(() => kor(s.seri))
</script>
<template>
  <button
    type="button"
    class="seri-alev"
    :class="{ sonuk: !s.seri }"
    :style="{ '--k': k.guc, '--kiv': k.kivilcim }"
    :title="`${s.seri ? t('{0} günlük seri', s.seri) : t('Ateşini yak')}\n${s.bugunku.length ? t('Bugün tamam, yarın da uğra') : t('Bugün bir mühür bas, ateş büyüsün')}`"
    :aria-label="s.seri ? t('{0} günlük seri', s.seri) : t('Ateşini yak')"
    @click="git('/gecmis')"
  >
    <span><Svg :kod="alev(64, 0.45 + k.guc * 0.55)" /><i v-for="n in k.kivilcim" :key="n" :style="{ '--n': n }" /></span
    ><b v-if="s.seri">{{ s.seri }}</b>
  </button>
</template>
