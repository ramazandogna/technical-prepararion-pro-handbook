<script setup lang="ts">
/** Başla / Devam et. Oynat simgesinin çevresindeki halka yolun ne kadarının bittiğini gösterir. */
withDefaults(defineProps<{ yuzde?: number; kucuk?: boolean }>(), { yuzde: 0 })
</script>
<template>
  <button type="button" class="oynat" :class="{ kucuk }">
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle class="zemin" cx="24" cy="24" r="21" />
      <circle class="dolu" cx="24" cy="24" r="21" pathLength="100" :stroke-dasharray="`${yuzde} 100`" :style="{ opacity: yuzde ? 1 : 0 }" />
      <path
        class="ucgen"
        d="M19.500 16.200c0-1.200 1.300-1.900 2.300-1.300l11.600 7.700c.9.600.9 2 0 2.600l-11.600 7.700c-1 .7-2.300 0-2.300-1.200z"
      />
    </svg>
    <span><slot /></span>
  </button>
</template>
