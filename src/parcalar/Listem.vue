<script setup lang="ts">
/** Yollar ekranında "Kendim seçerim": kullanıcının Kitaplık'tan kurduğu liste */
import { KONU, soru, ZORLUK } from '@/alan/sorular'
import { muhurSvg } from '@/alan/simgeler'
import { useKayit } from '@/durum/kayit'
import { devamEt, git, listeyeKoy, listeyleCalis, rastgele } from '@/durum/komutlar'
import Dugme from './Dugme.vue'
import OynatDugmesi from './OynatDugmesi.vue'
import Simge from './Simge.vue'
import Svg from './Svg.vue'
const s = useKayit()
</script>
<template>
  <div class="ekran-basi">
    <div>
      <h1>Kendi listem</h1>
      <p>{{ s.liste.length ? `${s.liste.length} soru, eklediğin sırayla.` : 'Yol yok, sıra yok. Çalışacağın soruyu sen seçersin.' }}</p>
    </div>
    <div class="dugmeler">
      <Dugme simge="zar" @click="rastgele">Rastgele soru</Dugme><Dugme simge="arti" @click="git('/kitaplik')">Soru ekle</Dugme>
      <OynatDugmesi v-if="!s.k.tercih.serbest" kucuk :yuzde="s.listePlani ? s.yuzde(s.listePlani) : 0" @click="listeyleCalis"
        >Böyle çalışayım</OynatDugmesi
      >
      <OynatDugmesi v-else-if="s.aktifSirada" kucuk :yuzde="s.yuzde(s.aktif!)" @click="devamEt">{{
        s.biten(s.aktif!) ? 'Devam et' : 'Başla'
      }}</OynatDugmesi>
    </div>
  </div>
  <ul v-if="s.liste.length" class="satirlar">
    <li v-for="id in s.liste" :key="id">
      <button type="button" class="satir" @click="git(`/soru/${id}`)">
        <Svg v-if="s.ogrenildi(id)" :kod="muhurSvg(36, -10, s.ogrenildi(id)!)" /><i v-else class="bos-halka" /><b>{{ soru(id)!.baslik }}</b
        ><small>{{ KONU[soru(id)!.konu] }}, {{ ZORLUK[soru(id)!.zorluk].toLocaleLowerCase('tr') }}</small
        ><small class="dk">{{ soru(id)!.dakika }} dk</small>
      </button>
      <button type="button" class="ekle" aria-pressed="true" :aria-label="`Listeden çıkar: ${soru(id)!.baslik}`" @click="listeyeKoy(id)">
        <Simge ad="tik" />
      </button>
    </li>
  </ul>
  <div v-else class="bos">
    <i class="bos-halka" />
    <h2>Listen boş</h2>
    <p>Kitaplık’ta soruların yanındaki artıya basınca buraya gelir. Liste kurmadan da istediğin soruyu açabilirsin.</p>
    <Dugme tur="ana" simge="kitap" @click="git('/kitaplik')">Kitaplığı aç</Dugme>
  </div>
</template>
