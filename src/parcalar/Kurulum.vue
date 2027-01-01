<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { adGecerli, adSuz } from '@/alan/kayit'
import { SIMGE, type UygulamaId } from '@/alan/simgeler'
import { KONU, SORULAR } from '@/alan/sorular'
import { YOL_IDLER, YOLLAR, type YolId } from '@/alan/yollar'
import { useKayit } from '@/durum/kayit'
import { git } from '@/durum/komutlar'
import { os } from '@/durum/os'
import AdAlani from './AdAlani.vue'
import Dugme from './Dugme.vue'
import GorunumSec from './GorunumSec.vue'
import KodGir from './KodGir.vue'
import SifreGir from './SifreGir.vue'
import Simge from './Simge.vue'
import Svg from './Svg.vue'

const ADIMLAR = ['hello', 'ad', 'merhaba', 'renk', 'duvar', 'yazi', 'calisma'] as const
type Adim = (typeof ADIMLAR)[number]
const BASLIK: Partial<Record<Adim, [string, string]>> = {
  renk: ['Rengini seç', 'Dokundukça bütün masa değişir.'],
  duvar: ['Arka planını seç', 'Işığı günün saatine göre kendi değişir.'],
  yazi: ['Nasıl okumak istersin?', 'Yazı tipi ve boyutu her ekranda geçerli olur.'],
  calisma: ['Nasıl çalışmak istersin?', 'İkisi arasında istediğin zaman geçebilirsin.'],
}
const SELAMLAR = ['hello world', 'merhaba dünya', 'hola mundo', 'bonjour le monde']
const TANIT: [UygulamaId, string][] = [
  ['calis', 'Cevabını önce sen yazarsın'],
  ['yol', 'Adım adım ilerlersin'],
  ['not', 'Notların birikir'],
  ['gecmis', 'Öğrendiğin günler kalır'],
]
const s = useKayit()
const yeniden = s.kurulu
const kok = ref<HTMLElement>()
const sira = ref(0)
const adim = computed(() => ADIMLAR[sira.value]!)
const selam = ref(0)
const ad = ref(s.k.tercih.ad)
const ortak = ref(false)
const eskiKod = ref(false)
const dondu = ref(false)
const suruyor = ref(false)
const sifre = ref<InstanceType<typeof SifreGir>>()
const secim = ref<YolId | 'serbest'>(s.k.tercih.serbest ? 'serbest' : (s.k.tercih.aktif ?? 'ffs'))

let z: ReturnType<typeof setInterval> | undefined
onMounted(() => (z = setInterval(() => adim.value === 'hello' && (selam.value = (selam.value + 1) % SELAMLAR.length), 3600)))
onBeforeUnmount(() => clearInterval(z))
// Adım değişince klavye ve ekran okuyucu yeni adımın başına gelir
watch([adim, eskiKod], async () => {
  await nextTick()
  const k = kok.value
  k?.querySelector('.k-ic')?.scrollTo(0, 0)
  ;(k?.querySelector<HTMLElement>('.ad-alani input') ?? k?.querySelector<HTMLElement>('h1'))?.focus({ preventScroll: true })
})
function adTamam() {
  ad.value = adSuz(ad.value)
  if (!adGecerli(ad.value)) return
  if (ortak.value && !s.kod) void sifre.value?.gonder()
  else baglandi(false)
}
function baglandi(geldi: boolean) {
  // Kopya geldiyse adı oradan okunur
  if (geldi && s.k.tercih.ad) ad.value = s.k.tercih.ad
  else if (ad.value !== s.k.tercih.ad) s.tercih({ ad: ad.value })
  dondu.value = geldi
  eskiKod.value = false
  sira.value = ad.value ? 2 : 1
}
function bitir() {
  if (secim.value === 'serbest') s.serbestSec()
  else s.yolSec(secim.value)
  kapat()
  if (secim.value === 'serbest' && !s.liste.length) git('/kitaplik')
}
const kapat = () => (os.kurulum = false)
</script>
<template>
  <section ref="kok" class="kurulum" aria-label="Kurulum">
    <Transition name="adim" mode="out-in">
      <div v-if="adim === 'hello'" key="hello" class="k-hello">
        <h1 aria-label="Hello world">
          <Transition name="el" mode="out-in"
            ><span :key="selam" class="el-yazisi" aria-hidden="true">{{ SELAMLAR[selam] }}</span></Transition
          >
        </h1>
        <p>Teknik mülakata yazarak çalıştığın masa</p>
        <Dugme tur="ana" simge="ok" class="k-basla" @click="sira = 1">Başlayalım</Dugme>
      </div>

      <form v-else-if="adim === 'ad' && !eskiKod" key="ad" class="k-kart" @submit.prevent="adTamam">
        <div class="k-ic">
          <h1 tabindex="-1">Adın ne?</h1>
          <p class="soluk">Sana böyle sesleneceğiz. Üyelik yok.</p>
          <AdAlani v-model="ad" />
          <div v-if="!s.kod" class="k-sakla" role="group" aria-label="Kayıtların nerede dursun">
            <button type="button" :aria-pressed="!ortak" @click="ortak = false">
              <i><Simge v-if="!ortak" ad="tik" /></i><span><b>Yalnızca bu cihazda</b><small>Şifre gerekmez, hemen başlarsın</small></span>
            </button>
            <button type="button" class="k-ortak" :aria-pressed="ortak" @click="ortak = true">
              <i><Simge v-if="ortak" ad="tik" /></i
              ><span><b>Bütün cihazlarımda</b><small>Telefonda başla, bilgisayarda sürdür. Bir şifre belirlemen yeter</small></span
              ><em>Önerilir</em>
            </button>
            <template v-if="ortak">
              <SifreGir ref="sifre" v-model:suruyor="suruyor" :ad="ad" @bagli="baglandi" />
              <button type="button" class="baglanti" @click="eskiKod = true">Elimde bir eşitleme kodu var</button>
            </template>
          </div>
          <p v-else class="soluk">Eşitleme açık, kayıtların bütün cihazlarında.</p>
        </div>
        <footer>
          <Dugme tur="sade" @click="sira = 0">Geri</Dugme>
          <button class="dugme ana" :disabled="!ad || suruyor">{{ suruyor ? 'Bakılıyor' : 'Devam' }}</button>
        </footer>
      </form>

      <div v-else-if="adim === 'ad'" key="kod" class="k-kart">
        <div class="k-ic">
          <h1 tabindex="-1">Eşitleme kodunu gir</h1>
          <p class="soluk">Öbür cihazında Ayarlar, Kimlik ve eşitleme bölümünde yazar. Eski uygulamanın kodu da çalışır.</p>
          <KodGir @bagli="baglandi(true)" />
        </div>
        <footer><Dugme tur="sade" @click="eskiKod = false">Geri</Dugme></footer>
      </div>

      <div v-else-if="adim === 'merhaba'" key="merhaba" class="k-merhaba">
        <h1 tabindex="-1" :style="{ '--n': ad.length }">
          {{ dondu ? 'Yeniden hoş geldin,' : 'Merhaba,' }} <span class="isim">{{ ad }}</span>
        </h1>
        <p>
          {{ dondu && s.kurulu ? 'Kayıtların geldi, masan bıraktığın gibi.' : 'Masanı birlikte hazırlayalım. Bir dakika bile sürmez.' }}
        </p>
        <ul>
          <li v-for="([u, m], i) in TANIT" :key="u" :style="{ '--i': i }"><Svg :kod="SIMGE[u]()" />{{ m }}</li>
        </ul>
        <div class="dugmeler">
          <template v-if="dondu && s.kurulu"
            ><Dugme tur="ana" @click="kapat">Masamı aç</Dugme><Dugme @click="sira++">Görünümü değiştir</Dugme></template
          >
          <Dugme v-else tur="ana" @click="sira++">Hazırlayalım</Dugme>
        </div>
      </div>

      <div v-else :key="adim" class="k-kart">
        <div class="k-ic">
          <h1 tabindex="-1">{{ BASLIK[adim]![0] }}</h1>
          <p class="soluk">{{ BASLIK[adim]![1] }}</p>
          <GorunumSec v-if="adim === 'renk' || adim === 'duvar' || adim === 'yazi'" :bolum="adim" />
          <div v-else class="k-calisma">
            <button type="button" class="k-serbest" :aria-pressed="secim === 'serbest'" @click="secim = 'serbest'">
              <Svg :kod="SIMGE.kitap()" /><span
                ><b>Kendim seçerim</b
                ><small>{{ SORULAR.length }} sorudan istediğini açar, kendi listeni kurarsın. Sıra ve zorunluluk yok</small></span
              >
            </button>
            <h2>Ya da hazır bir yol izle</h2>
            <div class="yollar tekli">
              <button v-for="y in YOL_IDLER" :key="y" type="button" :aria-pressed="y === secim" @click="secim = y">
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
          </div>
        </div>
        <footer>
          <Dugme tur="sade" @click="sira--">Geri</Dugme>
          <Dugme v-if="adim === 'calisma'" tur="ana" @click="bitir">Masamı aç</Dugme>
          <Dugme v-else tur="ana" @click="sira++">Devam</Dugme>
        </footer>
      </div>
    </Transition>
    <div class="noktalar" aria-hidden="true"><i v-for="(a, n) in ADIMLAR" :key="a" :class="{ simdi: n === sira, gecti: n < sira }" /></div>
    <Dugme v-if="yeniden" class="k-kapat" @click="kapat">Kurulumdan çık</Dugme>
  </section>
</template>
