<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { amblem, konuAcisi } from '@/alan/kimlik'
import { ORNEK } from '@/alan/ornek'
import { SIMGE } from '@/alan/simgeler'
import { soru } from '@/alan/sorular'
import { duzMetin } from '@/alan/temizle'
import { useKayit } from '@/durum/kayit'
import { devamEt, git } from '@/durum/komutlar'
import { bildir } from '@/durum/os'
import Dugme from '@/parcalar/Dugme.vue'
import NotEditoru from '@/parcalar/NotEditoru.vue'
import Svg from '@/parcalar/Svg.vue'
const s = useKayit()
const rota = useRoute()
const ara = ref('')
// Yazarken sıra oynamasın diye liste açılıştaki sırayı korur
const sira = Object.entries(s.k.notlar)
  .filter(([, n]) => n.h)
  .sort((a, b) => b[1].z - a[1].z)
  .map(([id]) => id)
const secili = computed(() => String(rota.params.id || sira.find((i) => s.k.notlar[i]?.h) || ''))
function sil(id: string) {
  const eski = s.k.notlar[id]!.h
  s.notYaz(id, '')
  bildir('Not silindi', '', {
    ad: 'Geri al',
    is: () => {
      s.notYaz(id, eski)
      git(`/notlar/${id}`)
    },
  })
  git('/notlar')
}
const liste = computed(() => {
  const a = ara.value.trim().toLocaleLowerCase('tr')
  return [...new Set([...sira, ...Object.keys(s.k.notlar)])]
    .filter((i) => s.k.notlar[i]?.h || i === secili.value)
    .map((id) => ({ id, baslik: soru(id)?.baslik ?? '', ozet: duzMetin(s.k.notlar[id]?.h ?? '').slice(0, 90) }))
    .filter((n) => n.baslik && (!a || `${n.baslik} ${n.ozet}`.toLocaleLowerCase('tr').includes(a)))
})
</script>
<template>
  <div v-if="secili && soru(secili)" class="notlar">
    <div class="not-listesi">
      <input v-model="ara" class="girdi" type="search" placeholder="Notlarda ara" aria-label="Notlarda ara" />
      <button v-for="n in liste" :key="n.id" type="button" :aria-current="n.id === secili" @click="git(`/notlar/${n.id}`)">
        <b class="kn sk-konu" :style="{ '--h': konuAcisi(soru(n.id)!.konu) }"><Svg :kod="amblem(soru(n.id)!.konu)" />{{ n.baslik }}</b
        ><small>{{ n.ozet || 'Boş not' }}</small>
      </button>
    </div>
    <div class="not-sayfasi">
      <h1>{{ soru(secili)!.baslik }}</h1>
      <NotEditoru :id="secili" />
      <div class="dugmeler">
        <Dugme simge="ok" @click="git(`/soru/${secili}`)">{{ secili === ORNEK ? 'Örnek soruyu aç' : 'Soruyu aç' }}</Dugme><Dugme
          v-if="s.k.notlar[secili]?.h"
          tur="sade"
          simge="sil"
          @click="sil(secili)"
          >Notu sil</Dugme
        >
      </div>
    </div>
  </div>
  <div v-else class="bos">
    <Svg :kod="SIMGE.not()" />
    <h1>Henüz not yok</h1>
    <p>Çalışırken “Not yaz” dediğinde burada birikir.</p>
    <Dugme tur="ana" @click="devamEt">Çalışmaya başla</Dugme>
  </div>
</template>
