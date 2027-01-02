<script setup lang="ts">
/** Pencerenin sol altındaki yol: her basamak tıklanır. Telefonda yerini üstteki geri düğmesi alır. */
import { t } from '@/alan/dil'
import { SIMGE } from '@/alan/simgeler'
import { useIz } from '@/durum/iz'
import Svg from './Svg.vue'
const { iz, git } = useIz()
</script>
<template>
  <nav class="yer" :aria-label="t('Bulunduğun yer')">
    <ol>
      <li v-for="(b, i) in iz" :key="b.yol + i">
        <button v-if="i < iz.length - 1" type="button" :title="t('{0} ekranına dön', b.ad)" @click="git(b)">
          <Svg v-if="b.simge" :kod="SIMGE[b.simge]()" />{{ b.ad }}
        </button>
        <b v-else aria-current="page"><Svg v-if="b.simge" :kod="SIMGE[b.simge]()" />{{ b.ad }}</b>
      </li>
    </ol>
  </nav>
</template>
