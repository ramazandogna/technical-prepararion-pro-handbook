<script setup lang="ts">
/** Zorluk süzgeci: her düğme kendi dağını ve rengini taşır, yanında kaç soru olduğu yazar. */
import { t } from '@/alan/dil'
import { daglar } from '@/alan/kimlik'
import { ZORLUK, type Zorluk } from '@/alan/sorular'
import Svg from './Svg.vue'
defineProps<{ secili: Zorluk | ''; sayilar: Record<Zorluk, number> }>()
defineEmits<{ sec: [Zorluk | ''] }>()
</script>
<template>
  <div class="zorluk-sec" role="group" :aria-label="t('Zorluk')">
    <button
      v-for="(a, z) in ZORLUK"
      :key="z"
      type="button"
      :class="`z-${z}`"
      :aria-pressed="secili === z"
      :aria-label="t('{0}, {1} soru', a, sayilar[z])"
      :title="secili === z ? t('Süzgeci kaldır') : t('Yalnızca bu zorluğu göster')"
      @click="$emit('sec', secili === z ? '' : z)"
    >
      <Svg :kod="daglar(z)" /><span>{{ a }}</span
      ><small>{{ sayilar[z] }}</small>
    </button>
  </div>
</template>
