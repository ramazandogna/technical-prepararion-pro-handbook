<script setup lang="ts">
/** Sayfa düğmeleri. Bulunulan sayfa kırmızı mühür karesidir. */
import { t } from '@/alan/dil'
import { sayfaNolari } from '@/alan/sayfa'
defineProps<{ sayfa: number; son: number }>()
defineEmits<{ git: [number] }>()
</script>
<template>
  <nav v-if="son > 1" class="sayfalar" :aria-label="t('Sayfalar')">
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
</template>
