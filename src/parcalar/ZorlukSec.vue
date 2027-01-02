<script setup lang="ts">
/** Zorluk süzgeci: her düğme kendi dağını ve rengini taşır, yanında kaç soru olduğu yazar. */
import { daglar } from '@/alan/kimlik'
import { ZORLUK, type Zorluk } from '@/alan/sorular'
import Svg from './Svg.vue'
defineProps<{ secili: Zorluk | ''; sayilar: Record<Zorluk, number> }>()
defineEmits<{ sec: [Zorluk | ''] }>()
</script>
<template>
  <div class="zorluk-sec" role="group" aria-label="Zorluk">
    <button
      v-for="(a, z) in ZORLUK"
      :key="z"
      type="button"
      :class="`z-${z}`"
      :aria-pressed="secili === z"
      :aria-label="`${a}, ${sayilar[z]} soru`"
      @click="$emit('sec', secili === z ? '' : z)"
    >
      <Svg :kod="daglar(z)" /><span>{{ a }}</span
      ><small>{{ sayilar[z] }}</small>
    </button>
  </div>
</template>
