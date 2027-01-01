<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { adGecerli, adSuz } from '@/alan/kayit'
import { isaret, SIMGE, type UygulamaId } from '@/alan/simgeler'
import { KONU } from '@/alan/sorular'
import { uygulama } from '@/alan/uygulamalar'
import { YOL_IDLER, YOLLAR, type YolId } from '@/alan/yollar'
import { useKayit } from '@/durum/kayit'
import { os } from '@/durum/os'
import AdAlani from './AdAlani.vue'
import Dugme from './Dugme.vue'
import KodGir from './KodGir.vue'
import Svg from './Svg.vue'
const p = defineProps<{ yalnizTanitim: boolean }>()
const s = useKayit()
const adim = ref(0)
const ad = ref(s.k.tercih.ad)
const yol = ref<YolId>(s.k.tercih.aktif ?? 'ffs')
const kodVar = ref(false)
const TANIT: [UygulamaId, string][] = [
  ['yol', 'Bir yol seçersin, adım adım ilerlersin.'],
  ['calis', 'Soruya not, çizim ya da kodla cevap verirsin.'],
  ['not', 'Yazdıkların birikir, renkle vurgularsın.'],
  ['gecmis', 'Her gün ne öğrendiğin takvimde kalır.'],
]
async function ilerle() {
  if (p.yalnizTanitim) return (os.tanitim = false)
  adim.value = 1
  await nextTick()
  document.querySelector<HTMLElement>('.kurulum input')?.focus()
}
function adTamam() {
  ad.value = adSuz(ad.value)
  if (!adGecerli(ad.value)) return
  s.tercih({ ad: ad.value })
  adim.value = 2
}
function kodTamam() {
  // Koddan ad ve yol geldiyse kurulum biter, eksik varsa kaldığı yerden sorulur
  ad.value = s.k.tercih.ad
  kodVar.value = false
  adim.value = ad.value ? 2 : 1
}
</script>
<template>
  <section class="pencere kurulum" aria-label="Kurulum">
    <div class="govde">
      <template v-if="adim === 0">
        <div class="ortala">
          <Svg :kod="isaret(72, 'canli')" />
          <h1>Temrin’e hoş geldin</h1>
          <p>Teknik mülakata yazarak çalıştığın masa. Cevabını önce sen yazarsın, sonra bakarsın. Öğrendiğine sen karar verirsin.</p>
        </div>
        <ul class="tanit">
          <li v-for="[u, m] in TANIT" :key="u">
            <Svg :kod="SIMGE[u]()" /><span
              ><b>{{ uygulama(u).ad }}</b
              >{{ m }}</span
            >
          </li>
        </ul>
        <Dugme tur="ana" class="genis" @click="ilerle">{{ yalnizTanitim ? 'Anladım' : 'Kuruluma başla' }}</Dugme>
      </template>
      <template v-else-if="adim === 1 && !kodVar">
        <h1>Sana nasıl seslenelim?</h1>
        <p class="soluk">Üyelik değil. Adın bu cihazda durur.</p>
        <form @submit.prevent="adTamam"><AdAlani v-model="ad" /><button class="dugme ana genis" :disabled="!ad">Devam</button></form>
        <Dugme tur="sade" class="genis" @click="kodVar = true">Eşitleme kodum var</Dugme>
      </template>
      <template v-else-if="adim === 1">
        <h1>Eşitleme kodunu gir</h1>
        <p class="soluk">Öbür cihazında Ayarlar, Kimlik ve eşitleme bölümünde yazar. Eski uygulamanın kodu da çalışır.</p>
        <KodGir @bagli="kodTamam" /><Dugme tur="sade" class="genis" @click="kodVar = false">Kodum yok</Dugme>
      </template>
      <template v-else>
        <h1>Hangi yoldan gidelim, {{ s.k.tercih.ad }}?</h1>
        <p class="soluk">Sonra değiştirebilir, ağırlıklarını düzenleyebilirsin.</p>
        <div class="yollar tekli">
          <button v-for="y in YOL_IDLER" :key="y" type="button" :aria-pressed="y === yol" @click="yol = y">
            <b>{{ YOLLAR[y].ad }}</b><small
              >{{ s.adimlar(s.plan(y)).length }} adım.
              {{
                s
                  .plan(y)
                  .duraklar.slice(0, 4)
                  .map((d) => KONU[d.konu])
                  .join(', ')
              }}…</small
            >
          </button>
        </div>
        <Dugme tur="ana" class="genis" @click="s.yolSec(yol)">Masamı aç</Dugme>
      </template>
    </div>
    <div v-if="!yalnizTanitim" class="noktalar"><i v-for="n in 3" :key="n" :class="{ simdi: n - 1 === adim }" /></div>
  </section>
</template>
