<script setup lang="ts">
/** Ekranın sağ kenarında yarım duran defter düğmesi, okunmamış notları sayar */
import { computed } from 'vue'
import { t } from '@/alan/dil'
import { okunmamis } from '@/durum/defter'
import { os } from '@/durum/os'
import Simge from './Simge.vue'
const n = computed(okunmamis)
</script>
<template>
  <button
    type="button"
    class="defter-kulp"
    :aria-label="n ? t('Hatıra defteri, {0} yeni not', n) : t('Hatıra defteri')"
    :title="`${t('Hatıra defteri')}\n${n ? t('{0} yeni not', n) : t('Bir not bırak')}`"
    @click="os.defter = true"
  >
    <Simge ad="yorum" /><i v-if="n">{{ n }}</i>
  </button>
</template>
