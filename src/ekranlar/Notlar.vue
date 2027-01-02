<script setup lang="ts">
import { DIL, t } from '@/alan/dil'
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
  bildir(t('Not silindi'), '', {
    ad: t('Geri al'),
    is: () => {
      s.notYaz(id, eski)
      git(`/notlar/${id}`)
    },
  })
  git('/notlar')
}
const liste = computed(() => {
  const a = ara.value.trim().toLocaleLowerCase(DIL)
  return [...new Set([...sira, ...Object.keys(s.k.notlar)])]
    .filter((i) => s.k.notlar[i]?.h || i === secili.value)
    .map((id) => ({ id, baslik: soru(id)?.baslik ?? '', ozet: duzMetin(s.k.notlar[id]?.h ?? '').slice(0, 90) }))
    .filter((n) => n.baslik && (!a || `${n.baslik} ${n.ozet}`.toLocaleLowerCase(DIL).includes(a)))
})
</script>
<template>
  <template v-if="secili && soru(secili)">
    <header class="ekran-basi">
      <div>
        <h1>{{ t('Notlar') }}</h1>
        <p>{{ t('Kendi cümlelerinle yazdıkların. Mülakattan önce okuyacağın tek yer.') }}</p>
      </div>
    </header>
    <div class="notlar">
      <div class="not-listesi">
        <input v-model="ara" class="girdi" type="search" :placeholder="t('Notlarda ara')" :aria-label="t('Notlarda ara')" />
        <button
          v-for="n in liste"
          :key="n.id"
          type="button"
          :title="`${n.baslik}\n${t('Bu notu aç')}`"
          :aria-current="n.id === secili"
          @click="git(`/notlar/${n.id}`)"
        >
          <b class="kn sk-konu" :style="{ '--h': konuAcisi(soru(n.id)!.konu) }"><Svg :kod="amblem(soru(n.id)!.konu)" />{{ n.baslik }}</b
          ><small>{{ n.ozet || t('Boş not') }}</small>
        </button>
      </div>
      <div class="not-sayfasi">
        <h2>{{ soru(secili)!.baslik }}</h2>
        <NotEditoru :id="secili" />
        <div class="dugmeler">
          <Dugme simge="ok" :title="t('Bu notun sorusuna git')" @click="git(`/soru/${secili}`)">{{
            secili === ORNEK ? t('Örnek soruyu aç') : t('Soruyu aç')
          }}</Dugme><Dugme
            v-if="s.k.notlar[secili]?.h"
            tur="sade"
            simge="sil"
            :title="t('Notu siler, hemen geri alabilirsin')"
            @click="sil(secili)"
            >{{ t('Notu sil') }}</Dugme
          >
        </div>
      </div>
    </div>
  </template>
  <div v-else class="bos">
    <Svg :kod="SIMGE.not()" />
    <h1>{{ t('Henüz not yok') }}</h1>
    <p>{{ t('Çalışırken yazdıkların burada birikir.') }}</p>
    <Dugme tur="ana" :title="t('Sıradaki soruyu aç')" @click="devamEt">{{ t('Çalışmaya başla') }}</Dugme>
  </div>
</template>
