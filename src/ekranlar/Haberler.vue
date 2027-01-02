<script setup lang="ts">
/** Yazılım gündemi. Her sayfada ekrana sığan kadar başlık durur, haber kendi sitesinde okunur. */
import { computed, onMounted, ref, watch } from 'vue'
import { t } from '@/alan/dil'
import { HABER_KONU, haber, haberleriAl, neZaman, type HaberKonu } from '@/durum/haber'
import { os } from '@/durum/os'
import { olcu } from '@/durum/sigan'
import Dugme from '@/parcalar/Dugme.vue'
import HaberKonulari from '@/parcalar/HaberKonulari.vue'
import Sayfalar from '@/parcalar/Sayfalar.vue'
import Secenekler from '@/parcalar/Secenekler.vue'
import Simge from '@/parcalar/Simge.vue'
const konu = ref<HaberKonu | 'hepsi'>('hepsi')
const sayfa = ref(1)
const SUZGEC = [['hepsi', t('Hepsi')], ...Object.entries(HABER_KONU)] as [HaberKonu | 'hepsi', string][]
const suzulen = computed(() => (konu.value === 'hepsi' ? haber.liste : haber.liste.filter((h) => h.konu.includes(konu.value as HaberKonu))))
const alan = ref<HTMLElement>()
const yer = olcu(alan, { en: 0, boy: 0 })
/** sayfaya sığan haber sayısı */
const boy = computed(() => Math.max(3, Math.floor((yer.value.boy + 1) / (os.dar ? 92 : 72))))
const son = computed(() => Math.max(1, Math.ceil(suzulen.value.length / boy.value)))
const gorunen = computed(() =>
  suzulen.value.slice((Math.min(sayfa.value, son.value) - 1) * boy.value, Math.min(sayfa.value, son.value) * boy.value),
)
watch(konu, () => (sayfa.value = 1))
onMounted(() => void haberleriAl())
</script>
<template>
  <div class="haberler">
    <header class="ekran-basi">
      <div :title="haber.guncel ? t('Son yenilenme: {0}', neZaman(haber.guncel)) : undefined">
        <h1>{{ t('Haberler') }}</h1>
        <p>{{ t('Yapay zekâ, framework’ler, diller ve araçlar. Mülakatta sohbeti açacak son gelişmeler.') }}</p>
      </div>
      <div class="haber-suz">
        <Secenekler :ad="t('Konu')" :secenekler="SUZGEC" :secili="konu" @sec="konu = $event" />
        <small v-if="haber.liste.some((h) => h.asil)">{{ t('Türkçe başlıklar makine çevirisidir.') }}</small>
      </div>
    </header>
    <p v-if="haber.durum === 'hata' && haber.liste.length" class="soluk" role="status">
      {{ t('Bağlantı yok, son okuduğun liste duruyor.') }}
    </p>
    <div v-if="haber.liste.length" ref="alan" class="haber-alan">
      <ol :style="{ '--n': boy }">
        <li v-for="h in gorunen" :key="h.adres">
          <a :href="h.adres" target="_blank" rel="noopener noreferrer" :title="`${h.asil || h.baslik}\n${h.ozet || t('Haberi aç')}`">
            <b>{{ h.baslik }}</b>
            <small><HaberKonulari :konu="h.konu" />{{ h.kaynak }}, {{ neZaman(h.tarih) }}</small>
            <Simge ad="disari" />
          </a>
        </li>
      </ol>
    </div>
    <div v-else-if="haber.durum === 'hata'" class="bos" role="alert">
      <i class="bos-halka" />
      <h2>{{ t('Haberler alınamadı') }}</h2>
      <p>{{ t('Bağlantını kontrol edip yeniden dene.') }}</p>
      <Dugme tur="ana" :title="t('Haberleri yeniden indir')" @click="haberleriAl(true)">{{ t('Yeniden dene') }}</Dugme>
    </div>
    <div v-else class="iskelet ekran-iskeleti" role="status" :aria-label="t('Haberler iniyor')">
      <span><b v-for="n in 6" :key="n" /></span>
    </div>
    <Sayfalar v-if="haber.liste.length" :sayfa="Math.min(sayfa, son)" :son="son" @git="sayfa = $event" />
  </div>
</template>
