<script setup lang="ts">
/** Ekranın dosyası inerken görünen hafif taslak. İnmezse yeniden denenir. */
import { t } from '@/alan/dil'
import Dugme from './Dugme.vue'
defineProps<{ error?: Error }>()
const yenile = () => location.reload()
</script>
<template>
  <div v-if="error" class="bos" role="alert">
    <i class="bos-halka" />
    <h2>{{ t('Ekran inemedi') }}</h2>
    <p>{{ t('Bağlantını kontrol edip yeniden dene.') }}</p>
    <Dugme tur="ana" :title="t('Sayfayı yeniler, kayıtların durur')" @click="yenile">{{ t('Yeniden dene') }}</Dugme>
  </div>
  <div v-else class="iskelet ekran-iskeleti" role="status" :aria-label="t('Ekran açılıyor')">
    <i /><i /><span><b v-for="n in 6" :key="n" /></span>
  </div>
</template>
