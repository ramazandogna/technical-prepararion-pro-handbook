<script setup lang="ts">
/** Yazılım gündemi: başlık, kaynak ve ne zaman. Haber kendi sitesinde okunur. */
import { computed, onMounted, ref, watch } from 'vue'
import { DIL, t } from '@/alan/dil'
import { HABER_KONU, haber, haberleriAl, neZaman, type HaberKonu } from '@/durum/haber'
import Dugme from '@/parcalar/Dugme.vue'
import Secenekler from '@/parcalar/Secenekler.vue'
import Simge from '@/parcalar/Simge.vue'
const BOY = 20
const konu = ref<HaberKonu | 'hepsi'>('hepsi')
const acilan = ref(BOY)
const SUZGEC = [['hepsi', t('Hepsi')], ...Object.entries(HABER_KONU)] as [HaberKonu | 'hepsi', string][]
const suzulen = computed(() => (konu.value === 'hepsi' ? haber.liste : haber.liste.filter((h) => h.konu.includes(konu.value as HaberKonu))))
watch(konu, () => (acilan.value = BOY))
onMounted(() => void haberleriAl())
</script>
<template>
  <div class="haberler">
    <header>
      <h1>{{ t('Haberler') }}</h1>
      <p v-if="haber.guncel" class="soluk">{{ t('Son 100 haber, {0} toplandı.', neZaman(haber.guncel)) }}</p>
    </header>
    <Secenekler :ad="t('Konu')" :secenekler="SUZGEC" :secili="konu" @sec="konu = $event" />
    <p v-if="haber.durum === 'hata' && haber.liste.length" class="soluk" role="status">
      {{ t('Yenisi alınamadı, en son inen liste görünüyor.') }}
    </p>
    <ol v-if="haber.liste.length">
      <li v-for="h in suzulen.slice(0, acilan)" :key="h.adres">
        <a :href="h.adres" target="_blank" rel="noopener noreferrer" :title="`${h.kaynak}\n${t('Haberi yeni sekmede aç')}`">
          <b :lang="DIL === 'en' ? undefined : 'en'">{{ h.baslik }}</b>
          <small
            ><span>{{ h.kaynak }}</span
            ><span>{{ neZaman(h.tarih) }}</span
            ><span v-if="h.puan">{{ t('{0} puan', h.puan) }}</span></small
          >
          <Simge ad="disari" />
        </a>
      </li>
    </ol>
    <div v-else-if="haber.durum === 'hata'" class="bos" role="alert">
      <i class="bos-halka" />
      <h2>{{ t('Haberler alınamadı') }}</h2>
      <p>{{ t('Bağlantını kontrol edip yeniden dene.') }}</p>
      <Dugme tur="ana" :title="t('Haberleri yeniden indir')" @click="haberleriAl(true)">{{ t('Yeniden dene') }}</Dugme>
    </div>
    <div v-else class="iskelet ekran-iskeleti" role="status" :aria-label="t('Haberler iniyor')">
      <span><b v-for="n in 6" :key="n" /></span>
    </div>
    <Dugme v-if="suzulen.length > acilan" :title="t('Listenin devamını göster')" @click="acilan += BOY">{{ t('Daha fazla göster') }}</Dugme>
  </div>
</template>
