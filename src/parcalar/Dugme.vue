<script setup lang="ts">
import type { CizgiAd } from '@/alan/simgeler'
import Simge from './Simge.vue'
defineProps<{ tur?: 'ana' | 'tehlike' | 'sade'; simge?: CizgiAd; secili?: boolean }>()
</script>
<template>
  <button type="button" class="dugme" :class="tur" :aria-pressed="secili">
    <Simge v-if="simge" :ad="simge" /><span><slot /></span>
  </button>
</template>
