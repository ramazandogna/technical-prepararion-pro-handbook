<script setup lang="ts">
/** Telefonun alt çubuğu: dört sekme, ortada çalış mührü. Gerisi Menü sayfasındadır. */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { t } from '@/alan/dil'
import type { CizgiAd, UygulamaId } from '@/alan/simgeler'
import { devamEt, git } from '@/durum/komutlar'
import { os } from '@/durum/os'
import Simge from './Simge.vue'
const rota = useRoute()
const id = computed(() => rota.meta.uygulama ?? 'masa')
const SEKME: [UygulamaId, CizgiAd, string, string][] = [
  ['masa', 'ev', t('Ana ekran'), '/'],
  ['yol', 'yol', t('Yollar'), '/yollar'],
  ['calis', 'oynat', t('Çalış'), ''],
  ['kitap', 'kitap', t('Kitaplık'), '/kitaplik'],
]
const menude = computed(() => ['not', 'gecmis', 'ayar'].includes(id.value))
</script>
<template>
  <nav class="sekmeler" :aria-label="t('Uygulamalar')">
    <button
      v-for="[k, simge, ad, yol] in SEKME"
      :key="k"
      type="button"
      :data-id="k"
      :title="ad"
      :class="{ 'se-calis': k === 'calis' }"
      :aria-current="k === id ? 'page' : undefined"
      @click="yol ? git(yol) : devamEt()"
    >
      <i><Simge :ad="simge" /></i>{{ ad }}
    </button>
    <button
      type="button"
      data-id="menu"
      :title="t('Menü')"
      :aria-current="menude ? 'page' : undefined"
      aria-haspopup="dialog"
      @click="os.sayfa = true"
    >
      <i><Simge ad="menu" /></i>{{ t('Menü') }}
    </button>
  </nav>
</template>
