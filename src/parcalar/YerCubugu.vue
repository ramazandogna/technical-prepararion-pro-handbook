<script setup lang="ts">
/** Pencerenin altındaki yol. Sol uçta bir üst basamağa dönen düğme, sağ uçta tıklanabilir basamaklar. */
import { nextTick, onMounted, ref, watch } from 'vue'
import { SIMGE } from '@/alan/simgeler'
import { useIz } from '@/durum/iz'
import Svg from './Svg.vue'
const { iz, ust, git, geri } = useIz()
const liste = ref<HTMLElement>()
// Dar ekranda yolun sonu, yani bulunulan yer görünür
const sona = () => liste.value?.scrollTo({ left: liste.value.scrollWidth })
onMounted(sona)
watch(iz, () => nextTick(sona))
</script>
<template>
  <nav class="yer" aria-label="Bulunduğun yer">
    <button type="button" class="yer-geri" :aria-label="`Geri dön: ${ust.ad}`" @click="geri">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5.500L8 12l6.500 6.500" /></svg><span>{{ ust.ad }}</span>
    </button>
    <ol ref="liste">
      <li v-for="(b, i) in iz" :key="b.yol + i">
        <button v-if="i < iz.length - 1" type="button" @click="git(b)"><Svg v-if="b.simge" :kod="SIMGE[b.simge]()" />{{ b.ad }}</button>
        <b v-else aria-current="page" :title="b.ad"><Svg v-if="b.simge" :kod="SIMGE[b.simge]()" />{{ b.ad }}</b>
      </li>
    </ol>
    <slot />
  </nav>
</template>
