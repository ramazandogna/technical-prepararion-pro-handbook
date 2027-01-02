<script setup lang="ts">
/** Yollar ekranında kendi listesi: Kitaplıktan eklenen sorular, zihin haritası olarak */
import { t } from '@/alan/dil'
import { computed } from 'vue'
import { LISTE } from '@/alan/yollar'
import { useKayit } from '@/durum/kayit'
import { devamEt, git, listeyleCalis, rastgele } from '@/durum/komutlar'
import Dugme from './Dugme.vue'
import OynatDugmesi from './OynatDugmesi.vue'
import SoruSatiri from './SoruSatiri.vue'
import ZihinDali from './ZihinDali.vue'
const s = useKayit()
const bitti = computed(() => new Set(s.liste.filter((i) => s.ogrenildi(i))))
/** Çok uzayan listede dallar okunmaz, sıralı kartlara döner */
const DAL_SINIRI = 14
</script>
<template>
  <div class="ekran-basi">
    <div>
      <h1>{{ t('Kendi listem') }}</h1>
      <p>
        {{ s.liste.length ? t('{0} soru, eklediğin sırayla.', s.liste.length) : t('Yol yok, sıra yok. Çalışacağın soruyu sen seçersin.') }}
      </p>
    </div>
    <div class="dugmeler">
      <Dugme simge="zar" :title="t('Öğrenmediğin sorulardan rastgele birini açar')" @click="rastgele()">{{
        t('Rastgele soru')
      }}</Dugme><Dugme simge="arti" :title="t('Kitaplık’tan listene soru seç')" @click="git('/kitaplik')">{{ t('Soru ekle') }}</Dugme>
      <OynatDugmesi
        v-if="!s.k.tercih.serbest"
        kucuk
        :title="t('Yol yerine kendi listenle çalış')"
        :yuzde="s.listePlani ? s.yuzde(s.listePlani) : 0"
        @click="listeyleCalis"
        >{{ t('Böyle çalışayım') }}</OynatDugmesi
      >
      <OynatDugmesi v-else-if="s.aktifSirada" kucuk :title="t('Sıradaki soruyu aç')" :yuzde="s.yuzde(s.aktif!)" @click="devamEt">{{
        s.biten(s.aktif!) ? t('Devam et') : t('Başla')
      }}</OynatDugmesi>
    </div>
  </div>
  <ZihinDali
    v-if="s.liste.length && s.liste.length <= DAL_SINIRI"
    :konu="LISTE"
    :ad="t('Kendi listem')"
    :ids="s.liste"
    :bitti="bitti"
    konulu
  />
  <ul v-else-if="s.liste.length" class="satirlar">
    <li v-for="id in s.liste" :key="id"><SoruSatiri :id="id" /></li>
  </ul>
  <div v-else class="bos">
    <i class="bos-halka" />
    <h2>{{ t('Listen boş') }}</h2>
    <p>{{ t('Kitaplık’ta soruların yanındaki artıya basınca buraya gelir. Liste kurmadan da istediğin soruyu açabilirsin.') }}</p>
    <Dugme tur="ana" simge="kitap" :title="t('Kitaplık’tan listene soru seç')" @click="git('/kitaplik')">{{ t('Kitaplığı aç') }}</Dugme>
  </div>
</template>
