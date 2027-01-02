<script setup lang="ts">
/** Üç kat: bütün yollar (atlas), bir yolun haritası, bir durağın zihin haritası. Hangisinde olduğun adreste yazar. */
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
    'Yol kaydedildi',
    `${s.adimlar(plan.value).length} adım. Sen değiştirmeden değişmez.`,
    aktif.value ? undefined : { ad: 'Bu yolla devam et', is: sec },
  )
}
function sec() {
  s.yolSec(y.value!)
  bildir(`Yolun: ${YOLLAR[y.value!].ad}`, 'Masaüstünde kaldığın yerden sürer.', { ad: 'Masaüstü', is: () => git('/') })
}
const bastan = () =>
  sor({
    baslik: 'Bu yola baştan başlansın mı?',
    metin: 'Yol ilk adıma döner. Geçmişin, notların ve serin silinmez.',
    secimler: [{ ad: 'Vazgeç' }, { ad: 'Baştan başlat', tur: 'tehlike', is: () => s.bastanBaslat(y.value!) }],
  })

const atlas = computed(() => [
  {
    id: LISTE,
    ad: 'Kendi listem',
    alt: s.liste.length ? `${s.liste.length} soru, eklediğin sırayla` : 'Yol izlemeden, soruları sen seçersin',
    yuzde: s.listePlani ? s.yuzde(s.listePlani) : 0,
    durum: s.k.tercih.serbest ? 'Böyle çalışıyorsun' : '',
    konular: [] as string[],
    duraklar: [] as { konu: string; oran: number }[],
  },
  ...YOL_IDLER.map((x) => {
    const p = s.plan(x)
    return {
      id: x,
      ad: YOLLAR[x].ad,
      alt: `${s.adimlar(p).length} adım, ${p.duraklar.length} durak`,
      yuzde: s.yuzde(p),
      durum: x === yurunen.value ? (s.k.tercih.durdu ? 'Duraklattın' : 'Bu yoldasın') : '',
      konular: [...new Set(p.duraklar.map((d) => d.konu))].slice(0, 5),
      duraklar: p.duraklar.map((d) => ({ konu: d.konu, oran: d.ids.filter((i) => s.bittiMi(p, i)).length / d.ids.length })),
    }
  }),
])
</script>
<template>
  <template v-if="!ad">
    <div class="ekran-basi">
      <div>
        <h1>Yollar</h1>
        <p>Her yol bir harita. Açıp duraklarına bak, beğendiğinle yürü.</p>
      </div>
    </div>
    <div class="atlas" role="group" aria-label="Yollar">
      <button v-for="a in atlas" :key="a.id" type="button" :class="{ yurunen: a.durum }" @click="git(`/yollar/${a.id}`)">
        <MiniHarita :duraklar="a.duraklar" :yuzde="a.yuzde" />
        <span class="at-metin">
          <em v-if="a.durum">{{ a.durum }}</em>
          <b>{{ a.ad }}</b><small
            >{{ a.alt }}<template v-if="a.yuzde">, %{{ a.yuzde }} bitti</template></small
          >
          <span v-if="a.konular.length" class="at-konular"
            ><span v-for="k in a.konular" :key="k" class="kn" :style="{ '--h': konuAcisi(k) }" :title="KONU[k]"
              ><Svg :kod="amblem(k)" /></span
          ></span>
        </span>
      </button>
    </div>
  </template>

  <Listem v-else-if="ad === LISTE" />

  <template v-else-if="durak">
    <ZihinDali :key="no" :konu="durak.konu" :ad="durakAdi(durak)" :ids="durak.ids" :bitti="bitti" />
    <div class="durak-gec">
      <Dugme v-if="no > 0" @click="git(`/yollar/${ad}/${no}`)">‹ {{ durakAdi(plan.duraklar[no - 1]!) }}</Dugme>
      <span>{{ no + 1 }}. durak, toplam {{ plan.duraklar.length }}</span>
      <Dugme v-if="plan.duraklar[no + 1]" @click="git(`/yollar/${ad}/${no + 2}`)">{{ durakAdi(plan.duraklar[no + 1]!) }} ›</Dugme>
    </div>
  </template>

  <template v-else-if="y">
    <div class="ekran-basi">
      <div>
        <h1>{{ YOLLAR[y].ad }}</h1>
        <p>
          {{
            taslak
              ? `Düzenliyorsun, ${taslakBoy} adım oldu`
              : `${s.adimlar(plan).length} adım, ${plan.duraklar.length} durak. Bir durağa dokun, soruları açılsın.`
          }}
        </p>
      </div>
      <div class="dugmeler">
        <template v-if="taslak"
          ><Dugme tur="sade" @click="taslak = hazirSeviyeler(y)">Hazır haline dön</Dugme><Dugme @click="taslak = null">Vazgeç</Dugme
          ><Dugme tur="ana" @click="kaydet">Kaydet</Dugme></template
        >
        <template v-else>
          <Dugme v-if="bitti.size" tur="sade" @click="bastan">Baştan başlat</Dugme
          ><Dugme v-if="aktif && !s.k.tercih.durdu" simge="duraklat" @click="duraklat">Duraklat</Dugme
          ><Dugme simge="ayar" @click="taslak = { ...plan.sev }">Düzenle</Dugme>
          <OynatDugmesi v-if="aktif" kucuk :yuzde="s.yuzde(plan)" @click="devamEt">{{
            s.k.tercih.durdu ? 'Yola dön' : bitti.size ? 'Devam et' : 'Başla'
          }}</OynatDugmesi><OynatDugmesi v-else kucuk :yuzde="s.yuzde(plan)" @click="sec">Bu yolla devam et</OynatDugmesi>
        </template>
      </div>
    </div>
    <template v-if="taslak">
      <p class="soluk">Neyi daha çok görmek istiyorsan artır. “Çok” dediklerin öne geçer. Algoritma ve yapay zekâ her yolda kalır.</p>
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
