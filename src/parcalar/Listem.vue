<script setup lang="ts">
/** Yollar ekranında kendi listesi: Kitaplıktan eklenen sorular, zihin haritası olarak */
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
      <h1>Kendi listem</h1>
      <p>{{ s.liste.length ? `${s.liste.length} soru, eklediğin sırayla.` : 'Yol yok, sıra yok. Çalışacağın soruyu sen seçersin.' }}</p>
    </div>
    <div class="dugmeler">
      <Dugme simge="zar" @click="rastgele()">Rastgele soru</Dugme><Dugme simge="arti" @click="git('/kitaplik')">Soru ekle</Dugme>
      <OynatDugmesi v-if="!s.k.tercih.serbest" kucuk :yuzde="s.listePlani ? s.yuzde(s.listePlani) : 0" @click="listeyleCalis"
        >Böyle çalışayım</OynatDugmesi
      >
      <OynatDugmesi v-else-if="s.aktifSirada" kucuk :yuzde="s.yuzde(s.aktif!)" @click="devamEt">{{
        s.biten(s.aktif!) ? 'Devam et' : 'Başla'
      }}</OynatDugmesi>
    </div>
  </div>
  <ZihinDali v-if="s.liste.length && s.liste.length <= DAL_SINIRI" :konu="LISTE" ad="Kendi listem" :ids="s.liste" :bitti="bitti" konulu />
  <ul v-else-if="s.liste.length" class="satirlar">
    <li v-for="id in s.liste" :key="id"><SoruSatiri :id="id" /></li>
  </ul>
  <div v-else class="bos">
    <i class="bos-halka" />
    <h2>Listen boş</h2>
    <p>Kitaplık’ta soruların yanındaki artıya basınca buraya gelir. Liste kurmadan da istediğin soruyu açabilirsin.</p>
    <Dugme tur="ana" simge="kitap" @click="git('/kitaplik')">Kitaplığı aç</Dugme>
  </div>
</template>
