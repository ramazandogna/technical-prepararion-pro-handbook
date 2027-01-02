<script setup lang="ts">
import { t } from '@/alan/dil'
defineProps<{ acik: boolean; baslik: string; metin: string }>()
defineEmits<{ degis: [] }>()
</script>
<template>
  <button
    type="button"
    class="anahtar"
    role="switch"
    :title="acik ? t('Açık, kapatmak için bas') : t('Kapalı, açmak için bas')"
    :aria-checked="acik"
    @click="$emit('degis')"
  >
    <span
      ><b>{{ baslik }}</b
      ><small>{{ metin }}</small></span
    ><i />
  </button>
</template>
