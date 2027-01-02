<script setup lang="ts">
/** Üç kat: bütün yollar (atlas), bir yolun haritası, bir durağın zihin haritası. Hangisinde olduğun adreste yazar. */
import { t } from '@/alan/dil'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { amblem, konuAcisi } from '@/alan/kimlik'
import { KONU, KONULAR } from '@/alan/sorular'
import {
  durakAdi,
  hazirSeviyeler,
  KILITLI,
  LISTE,
  SEVIYE_AD,
  YOL_IDLER,
  YOLLAR,
  yolKur,
  type Seviye,
  type Seviyeler,
  type YolId,
} from '@/alan/yollar'
import { useKayit } from '@/durum/kayit'
import { devamEt, duraklat, git } from '@/durum/komutlar'
import { bildir, sor } from '@/durum/os'
import Dugme from '@/parcalar/Dugme.vue'
import Listem from '@/parcalar/Listem.vue'
import MiniHarita from '@/parcalar/MiniHarita.vue'
import OynatDugmesi from '@/parcalar/OynatDugmesi.vue'
import Secenekler from '@/parcalar/Secenekler.vue'
import Svg from '@/parcalar/Svg.vue'
import YolHaritasi from '@/parcalar/YolHaritasi.vue'
import ZihinDali from '@/parcalar/ZihinDali.vue'

const s = useKayit()
const rota = useRoute()
const ad = computed(() => String(rota.params.yol ?? ''))
const y = computed(() => (ad.value && ad.value !== LISTE ? (ad.value as YolId) : null))
const plan = computed(() => s.plan(y.value ?? 'ffs'))
const yurunen = computed(() => (s.k.tercih.serbest ? null : s.k.tercih.aktif))
const aktif = computed(() => !!y.value && y.value === yurunen.value)
const bitti = computed(() => new Set(s.adimlar(plan.value).filter((i) => s.bittiMi(plan.value, i))))
const sira = computed(() => plan.value.duraklar.findIndex((d) => d.ids.includes(s.sirada(plan.value) ?? '')))
const no = computed(() => Number(rota.params.durak ?? 0) - 1)
const durak = computed(() => plan.value.duraklar[no.value])

/** Düzenleme taslağı: kaydedilene kadar yola dokunmaz */
const taslak = ref<Seviyeler | null>(null)
watch(ad, () => (taslak.value = null))
const taslakBoy = computed(() =>
  taslak.value && y.value ? yolKur(y.value, taslak.value, bitti.value).reduce((a, d) => a + d.ids.length, 0) : 0,
)
const secenek = (k: string) => SEVIYE_AD.map((a, i) => [i as Seviye, a] as const).filter(([i]) => i || !KILITLI.includes(k))
function kaydet() {
  s.planKaydet(y.value!, taslak.value!)
  taslak.value = null
  bildir(
    t('Yol kaydedildi'),
    t('{0} adım. Sen değiştirmeden değişmez.', s.adimlar(plan.value).length),
    aktif.value ? undefined : { ad: t('Bu yolla devam et'), is: sec },
  )
}
function sec() {
  s.yolSec(y.value!)
  bildir(`Yolun: ${YOLLAR[y.value!].ad}`, t('Masaüstünde kaldığın yerden sürer.'), { ad: t('Masaüstü'), is: () => git('/') })
}
const bastan = () =>
  sor({
    baslik: t('Bu yola baştan başlansın mı?'),
    metin: t('Yol ilk adıma döner. Geçmişin, notların ve serin silinmez.'),
    secimler: [{ ad: t('Vazgeç') }, { ad: t('Baştan başlat'), tur: 'tehlike', is: () => s.bastanBaslat(y.value!) }],
  })

const atlas = computed(() => [
  {
    id: LISTE,
    ad: t('Kendi listem'),
    alt: s.liste.length ? t('{0} soru, eklediğin sırayla', s.liste.length) : t('Yol izlemeden, soruları sen seçersin'),
    yuzde: s.listePlani ? s.yuzde(s.listePlani) : 0,
    durum: s.k.tercih.serbest ? t('Böyle çalışıyorsun') : '',
    konular: [] as string[],
    duraklar: [] as { konu: string; oran: number }[],
  },
  ...YOL_IDLER.map((x) => {
    const p = s.plan(x)
    return {
      id: x,
      ad: YOLLAR[x].ad,
      alt: t('{0} adım, {1} durak', s.adimlar(p).length, p.duraklar.length),
      yuzde: s.yuzde(p),
      durum: x === yurunen.value ? (s.k.tercih.durdu ? t('Duraklattın') : t('Bu yoldasın')) : '',
      konular: [...new Set(p.duraklar.map((d) => d.konu))].slice(0, 5),
      duraklar: p.duraklar.map((d) => ({ konu: d.konu, oran: d.ids.filter((i) => s.bittiMi(p, i)).length / d.ids.length })),
    }
  }),
])
</script>
<template>
  <div v-if="!ad" class="sigar">
    <div class="ekran-basi">
      <div>
        <h1>{{ t('Yollar') }}</h1>
        <p>{{ t('İşine göre sıralanmış sorular. Hedefine uyanı seç, adım adım ilerle.') }}</p>
      </div>
    </div>
    <div class="atlas" role="group" :aria-label="t('Yollar')">
      <button
        v-for="a in atlas"
        :key="a.id"
        type="button"
        :title="`${a.ad}\n${t('Haritasını ve duraklarını aç')}`"
        :class="{ yurunen: a.durum }"
        @click="git(`/yollar/${a.id}`)"
      >
        <MiniHarita :duraklar="a.duraklar" :yuzde="a.yuzde" />
        <span class="at-metin">
          <em v-if="a.durum">{{ a.durum }}</em>
          <b>{{ a.ad }}</b><small
            >{{ a.alt }}<template v-if="a.yuzde">{{ t(', %{0} bitti', a.yuzde) }}</template></small
          >
          <span v-if="a.konular.length" class="at-konular"
            ><span v-for="k in a.konular" :key="k" class="kn" :style="{ '--h': konuAcisi(k) }" :title="KONU[k]"
              ><Svg :kod="amblem(k)" /></span
          ></span>
        </span>
      </button>
    </div>
  </div>

  <Listem v-else-if="ad === LISTE" />

  <template v-else-if="durak">
    <ZihinDali :key="no" :konu="durak.konu" :ad="durakAdi(durak)" :ids="durak.ids" :bitti="bitti" />
    <div class="durak-gec">
      <Dugme v-if="no > 0" :title="t('Önceki durak')" @click="git(`/yollar/${ad}/${no}`)">‹ {{ durakAdi(plan.duraklar[no - 1]!) }}</Dugme>
      <span>{{ t('{0}. durak, toplam {1}', no + 1, plan.duraklar.length) }}</span>
      <Dugme v-if="plan.duraklar[no + 1]" :title="t('Sonraki durak')" @click="git(`/yollar/${ad}/${no + 2}`)"
        >{{ durakAdi(plan.duraklar[no + 1]!) }} ›</Dugme
      >
    </div>
  </template>

  <template v-else-if="y">
    <div class="ekran-basi">
      <div>
        <h1>{{ YOLLAR[y].ad }}</h1>
        <p>
          {{
            taslak
              ? t('Düzenliyorsun, {0} adım oldu', taslakBoy)
              : t('{0} adım, {1} durak. Bir durağa dokun, soruları açılsın.', s.adimlar(plan).length, plan.duraklar.length)
          }}
        </p>
      </div>
      <div class="dugmeler">
        <template v-if="taslak"
          ><Dugme tur="sade" :title="t('Yolun ilk ayarlarını geri getirir')" @click="taslak = hazirSeviyeler(y)">{{
            t('Hazır haline dön')
          }}</Dugme
          ><Dugme :title="t('Değişiklikleri kaydetmeden kapat')" @click="taslak = null">{{ t('Vazgeç') }}</Dugme
          ><Dugme tur="ana" :title="t('Yolu bu ayarlarla yeniden kur')" @click="kaydet">{{ t('Kaydet') }}</Dugme></template
        >
        <template v-else>
          <Dugme v-if="bitti.size" tur="sade" :title="t('Bu yoldaki ilerlemeyi sıfırlar')" @click="bastan">{{
            t('Baştan başlat')
          }}</Dugme><Dugme v-if="aktif && !s.k.tercih.durdu" simge="duraklat" :title="t('Yola ara ver, yerin korunur')" @click="duraklat">{{
            t('Duraklat')
          }}</Dugme
          ><Dugme simge="ayar" :title="t('Konuların ağırlığını değiştir')" @click="taslak = { ...plan.sev }">{{ t('Düzenle') }}</Dugme>
          <OynatDugmesi v-if="aktif" kucuk :title="t('Sıradaki soruyu aç')" :yuzde="s.yuzde(plan)" @click="devamEt">{{
            s.k.tercih.durdu ? t('Yola dön') : bitti.size ? t('Devam et') : t('Başla')
          }}</OynatDugmesi><OynatDugmesi
            v-else
            kucuk
            :title="t('Bu yolu seç, öbürleri yerinde kalır')"
            :yuzde="s.yuzde(plan)"
            @click="sec"
            >{{ t('Bu yolla devam et') }}</OynatDugmesi
          >
        </template>
      </div>
    </div>
    <template v-if="taslak">
      <p class="soluk">
        {{ t('Neyi daha çok görmek istiyorsan artır. “Çok” dediklerin öne geçer. Algoritma ve yapay zekâ her yolda kalır.') }}
      </p>
      <div class="seviyeler">
        <div v-for="k in KONULAR" :key="k" class="kn" :style="{ '--h': konuAcisi(k) }">
          <span class="sk-konu"><Svg :kod="amblem(k)" />{{ KONU[k] }}</span
          ><Secenekler :ad="KONU[k]!" :secenekler="secenek(k)" :secili="taslak[k] ?? 0" @sec="taslak[k] = $event" />
        </div>
      </div>
    </template>
    <YolHaritasi
      v-else
      :duraklar="plan.duraklar"
      :bitti="bitti"
      :sira="sira"
      :yuruyor="aktif"
      :ad="YOLLAR[y].ad"
      @ac="git(`/yollar/${ad}/${$event + 1}`)"
    />
  </template>
</template>
