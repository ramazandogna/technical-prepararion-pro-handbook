<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { SIMGE } from '@/alan/simgeler'
import { soru } from '@/alan/sorular'
import { duzMetin } from '@/alan/temizle'
import { useKayit } from '@/durum/kayit'
import { devamEt, git } from '@/durum/komutlar'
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
const secili = ref(String(rota.params.id || sira[0] || ''))
watch(
  () => rota.params.id,
  (i) => i && (secili.value = String(i)),
)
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
      <button v-for="n in liste" :key="n.id" type="button" :aria-current="n.id === secili" @click="secili = n.id">
        <b>{{ n.baslik }}</b><small>{{ n.ozet || 'Boş not' }}</small>
      </button>
    </div>
    <div class="not-sayfasi">
      <h1>{{ soru(secili)!.baslik }}</h1>
      <NotEditoru :id="secili" /><Dugme simge="ok" @click="git(`/soru/${secili}`)">Soruyu aç</Dugme>
    </div>
  </div>
  <div v-else class="bos">
    <Svg :kod="SIMGE.not()" />
    <h1>Henüz not yok</h1>
    <p>Çalışırken “Not yaz” dediğinde burada birikir.</p>
    <Dugme tur="ana" @click="devamEt">Çalışmaya başla</Dugme>
  </div>
</template>
