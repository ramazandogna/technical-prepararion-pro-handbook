<script setup lang="ts">
import { DIL, DILLER, dilSec, t } from '@/alan/dil'
import { computed, nextTick, ref, watch } from 'vue'
import { adGecerli, adSuz } from '@/alan/kayit'
import { SIMGE, type UygulamaId } from '@/alan/simgeler'
import { KONU, SORULAR } from '@/alan/sorular'
import { YOL_IDLER, YOLLAR, type YolId } from '@/alan/yollar'
import { useKayit } from '@/durum/kayit'
import { git } from '@/durum/komutlar'
import { bildir, os } from '@/durum/os'
import { rehberAc } from '@/durum/rehber'
import AdAlani from './AdAlani.vue'
import Dugme from './Dugme.vue'
import GorunumSec from './GorunumSec.vue'
import HelloWorld from './HelloWorld.vue'
import KodGir from './KodGir.vue'
import SifreGir from './SifreGir.vue'
import Simge from './Simge.vue'
import Svg from './Svg.vue'

const HEPSI = ['hello', 'ad', 'merhaba', 'renk', 'duvar', 'dock', 'yazi', 'calisma'] as const
type Adim = (typeof HEPSI)[number]
// Telefonda dock yoktur, onun adımı da atlanır
const ADIMLAR = HEPSI.filter((a) => a !== 'dock' || !os.dar)
const BASLIK: Partial<Record<Adim, [string, string]>> = {
  renk: [t('Rengini seç'), t('Dokundukça bütün masa değişir.')],
  duvar: [t('Arka planını seç'), t('Işığı günün saatine göre kendi değişir.')],
  dock: [t('Dock nasıl tepki versin?'), t('Örneğin üstünde gez ya da parmağını kaydır.')],
  yazi: [t('Nasıl okumak istersin?'), t('Yazı tipi ve boyutu her ekranda geçerli olur.')],
  calisma: [t('Nasıl çalışmak istersin?'), t('İkisi arasında istediğin zaman geçebilirsin.')],
}
const TANIT: [UygulamaId, string][] = [
  ['calis', t('Cevabını önce sen yazarsın')],
  ['yol', t('Adım adım ilerlersin')],
  ['not', t('Notların birikir')],
  ['gecmis', t('Öğrendiğin günler kalır')],
]
const s = useKayit()
const yeniden = s.kurulu
const kok = ref<HTMLElement>()
const sira = ref(0)
const adim = computed(() => ADIMLAR[sira.value]!)
const ad = ref(s.k.tercih.ad)
const ortak = ref(false)
const eskiKod = ref(false)
const dondu = ref(false)
const suruyor = ref(false)
const sifre = ref<InstanceType<typeof SifreGir>>()
const secim = ref<YolId | 'serbest'>(s.k.tercih.serbest ? 'serbest' : (s.k.tercih.aktif ?? 'ffs'))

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
/** Hızlı biten kurulum öğreticiyi açmaz, yalnızca yerini söyler */
function bitir(hizli = false) {
  if (secim.value === 'serbest') s.serbestSec()
  else s.yolSec(secim.value)
  kapat()
  if (secim.value === 'serbest' && !s.liste.length) git('/kitaplik')
  // İlk kurulumda öğretici kendiliğinden başlar, sonra menüden açılır
  if (yeniden) return
  if (!hizli) return rehberAc()
  bildir(
    t('Masan hazır'),
    t('İstersen iki dakikalık bir turla başla. Görünümü Ayarlar’dan değiştirebilirsin.'),
    { ad: t('Öğretici'), is: rehberAc },
    'bilgi',
    undefined,
    12_000,
  )
}
const kapat = () => (os.kurulum = false)
</script>
<template>
  <section ref="kok" class="kurulum" :aria-label="t('Kurulum')">
    <Transition name="adim" mode="out-in">
      <div v-if="adim === 'hello'" key="hello" class="k-hello">
        <div class="k-dil" role="group" aria-label="Dil, Language">
          <button v-for="[k, a] in DILLER" :key="k" type="button" :lang="k" :aria-pressed="k === DIL" @click="dilSec(k)">{{ a }}</button>
        </div>
        <HelloWorld />
        <p>{{ t('Her dilin ilk alıştırması. Gerisi temrin.') }}</p>
        <Dugme tur="ana" simge="ok" class="k-basla" @click="sira = 1">{{ t('Başlayalım') }}</Dugme>
      </div>

      <form v-else-if="adim === 'ad' && !eskiKod" key="ad" class="k-kart" @submit.prevent="adTamam">
        <div class="k-ic">
          <h1 tabindex="-1">{{ t('Adın ne?') }}</h1>
          <p class="soluk">{{ t('Sana böyle sesleneceğiz. Üyelik yok.') }}</p>
          <AdAlani v-model="ad" />
          <div v-if="!s.kod" class="k-sakla" role="group" :aria-label="t('Kayıtların nerede dursun')">
            <button type="button" :aria-pressed="!ortak" @click="ortak = false">
              <i><Simge v-if="!ortak" ad="tik" /></i
              ><span
                ><b>{{ t('Yalnızca bu cihazda') }}</b
                ><small>{{ t('Şifre gerekmez, hemen başlarsın') }}</small></span
              >
            </button>
            <button type="button" class="k-ortak" :aria-pressed="ortak" @click="ortak = true">
              <i><Simge v-if="ortak" ad="tik" /></i
              ><span
                ><b>{{ t('Bütün cihazlarımda') }}</b
                ><small>{{ t('Telefonda başla, bilgisayarda sürdür. Bir şifre belirlemen yeter') }}</small></span
              ><em>{{ t('Önerilir') }}</em>
            </button>
            <template v-if="ortak">
              <SifreGir ref="sifre" v-model:suruyor="suruyor" :ad="ad" @bagli="baglandi" />
              <button type="button" class="bag" @click="eskiKod = true">{{ t('Elimde bir eşitleme kodu var') }}</button>
            </template>
          </div>
          <p v-else class="soluk">{{ t('Eşitleme açık, kayıtların bütün cihazlarında.') }}</p>
        </div>
        <footer>
          <Dugme tur="sade" @click="sira = 0">{{ t('Geri') }}</Dugme>
          <button class="dugme ana" :disabled="!ad || suruyor">{{ suruyor ? t('Bakılıyor') : t('Devam') }}</button>
        </footer>
      </form>

      <div v-else-if="adim === 'ad'" key="kod" class="k-kart">
        <div class="k-ic">
          <h1 tabindex="-1">{{ t('Eşitleme kodunu gir') }}</h1>
          <p class="soluk">{{ t('Öbür cihazında Ayarlar, Kimlik ve eşitleme bölümünde yazar. Eski uygulamanın kodu da çalışır.') }}</p>
          <KodGir @bagli="baglandi(true)" />
        </div>
        <footer>
          <Dugme tur="sade" @click="eskiKod = false">{{ t('Geri') }}</Dugme>
        </footer>
      </div>

      <div v-else-if="adim === 'merhaba'" key="merhaba" class="k-merhaba">
        <h1 tabindex="-1" :style="{ '--n': ad.length }">
          {{ dondu ? t('Yeniden hoş geldin,') : t('Merhaba,') }} <span class="isim">{{ ad }}</span>
        </h1>
        <p>
          {{
            dondu && s.kurulu
              ? t('Kayıtların geldi, masan bıraktığın gibi.')
              : t('İstanbul manzarası, cihazının rengi ve saatiyle hemen başlayabilirsin. Her şeyi sonra da değiştirirsin.')
          }}
        </p>
        <ul>
          <li v-for="([u, m], i) in TANIT" :key="u" :style="{ '--i': i }"><Svg :kod="SIMGE[u]()" />{{ m }}</li>
        </ul>
        <div class="dugmeler">
          <template v-if="dondu && s.kurulu"
            ><Dugme tur="ana" @click="kapat">{{ t('Masamı aç') }}</Dugme
            ><Dugme @click="sira++">{{ t('Görünümü değiştir') }}</Dugme></template
          >
          <template v-else
            ><Dugme tur="ana" @click="bitir(true)">{{ t('Hemen başla') }}</Dugme
            ><Dugme @click="sira++">{{ t('Kendim ayarlayayım') }}</Dugme></template
          >
        </div>
      </div>

      <div v-else :key="adim" class="k-kart">
        <div class="k-ic">
          <h1 tabindex="-1">{{ BASLIK[adim]![0] }}</h1>
          <p class="soluk">{{ BASLIK[adim]![1] }}</p>
          <GorunumSec v-if="adim !== 'calisma'" :bolum="adim" />
          <div v-else class="k-calisma">
            <button type="button" class="k-serbest" :aria-pressed="secim === 'serbest'" @click="secim = 'serbest'">
              <Svg :kod="SIMGE.kitap()" /><span
                ><b>{{ t('Kendim seçerim') }}</b
                ><small>{{ t('{0} sorudan istediğini açar, kendi listeni kurarsın. Sıra ve zorunluluk yok', SORULAR.length) }}</small></span
              >
            </button>
            <h2>{{ t('Ya da hazır bir yol izle') }}</h2>
            <div class="yollar tekli">
              <button v-for="y in YOL_IDLER" :key="y" type="button" :aria-pressed="y === secim" @click="secim = y">
                <b>{{ YOLLAR[y].ad }}</b><small>{{
                  t(
                    '{0} adım. {1}…',
                    s.adimlar(s.plan(y)).length,
                    s
                      .plan(y)
                      .duraklar.slice(0, 4)
                      .map((d) => KONU[d.konu])
                      .join(', '),
                  )
                }}</small>
              </button>
            </div>
          </div>
        </div>
        <footer>
          <Dugme tur="sade" @click="sira--">{{ t('Geri') }}</Dugme>
          <Dugme v-if="adim === 'calisma'" tur="ana" @click="bitir()">{{ t('Masamı aç') }}</Dugme>
          <template v-else
            ><Dugme tur="sade" class="k-atla" @click="bitir(true)">{{ t('Gerisini atla') }}</Dugme
            ><Dugme tur="ana" @click="sira++">{{ t('Devam') }}</Dugme></template
          >
        </footer>
      </div>
    </Transition>
    <div class="noktalar" aria-hidden="true"><i v-for="(a, n) in ADIMLAR" :key="a" :class="{ simdi: n === sira, gecti: n < sira }" /></div>
    <Dugme v-if="yeniden" class="k-kapat" @click="kapat">{{ t('Kurulumdan çık') }}</Dugme>
  </section>
</template>
