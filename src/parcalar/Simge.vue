<script setup lang="ts">
import { CIZGI, type CizgiAd } from '@/alan/simgeler'
defineProps<{ ad: CizgiAd }>()
</script>
<template>
  <svg class="cizgi" viewBox="0 0 24 24" aria-hidden="true"><path :d="CIZGI[ad]" /></svg>
</template>
