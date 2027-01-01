<script setup lang="ts">
import { computed, ref } from 'vue'
import { isaret, muhurSvg } from '@/alan/simgeler'
import { KONU, KONULAR, soru, ZORLUK } from '@/alan/sorular'
import {
  durakAdi,
  hazirSeviyeler,
  KILITLI,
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
import Listem from '@/parcalar/Listem.vue'
import Dugme from '@/parcalar/Dugme.vue'
import OynatDugmesi from '@/parcalar/OynatDugmesi.vue'
import Secenekler from '@/parcalar/Secenekler.vue'
import Svg from '@/parcalar/Svg.vue'

const s = useKayit()
/** Kendi listesi mi açık, hazır yol mu */
const listede = ref(s.k.tercih.serbest)
const y = ref<YolId>(s.k.tercih.aktif ?? 'ffs')
/** Düzenleme taslağı: kaydedilene kadar yola dokunmaz */
const taslak = ref<Seviyeler | null>(null)
const acik = ref<number | null>(null)
const plan = computed(() => s.plan(y.value))
const yurunen = computed(() => (s.k.tercih.serbest ? null : s.k.tercih.aktif))
const aktif = computed(() => y.value === yurunen.value)
const bitti = computed(() => new Set(s.adimlar(plan.value).filter((i) => s.bittiMi(plan.value, i))))
const taslakBoy = computed(() => (taslak.value ? yolKur(y.value, taslak.value, bitti.value).reduce((a, d) => a + d.ids.length, 0) : 0))
const sira = computed(() => plan.value.duraklar.findIndex((d) => d.ids.includes(s.sirada(plan.value) ?? '')))
const no = computed(() => acik.value ?? Math.max(0, sira.value))
const durak = computed(() => plan.value.duraklar[no.value]!)
const baslar = computed(() => {
  let n = 1
  return plan.value.duraklar.map((d) => (n += d.ids.length) - d.ids.length)
})
const biten = (ids: string[]) => ids.filter((i) => bitti.value.has(i)).length
const secenek = (k: string) => SEVIYE_AD.map((a, i) => [i as Seviye, a] as const).filter(([i]) => i || !KILITLI.includes(k))
function bak(x: YolId | null) {
  const gec = () => {
    listede.value = !x
    if (x) y.value = x
    acik.value = null
    taslak.value = null
  }
  if (taslak.value && JSON.stringify(taslak.value) !== JSON.stringify(plan.value.sev))
    sor({
      baslik: 'Değişiklikler kaydedilmedi',
      metin: `${YOLLAR[y.value].ad} yolundaki düzenlemen silinsin mi?`,
      secimler: [{ ad: 'Düzenlemeye dön' }, { ad: 'Sil', tur: 'tehlike', is: gec }],
    })
  else gec()
}
function kaydet() {
  s.planKaydet(y.value, taslak.value!)
  taslak.value = null
  acik.value = null
  bildir(
    'Yol kaydedildi',
    `${s.adimlar(plan.value).length} adım. Sen değiştirmeden değişmez.`,
    aktif.value ? undefined : { ad: 'Bu yolla devam et', is: sec },
  )
}
function sec() {
  s.yolSec(y.value)
  bildir(`Yolun: ${YOLLAR[y.value].ad}`, 'Masaüstünde kaldığın yerden sürer.', { ad: 'Masaüstü', is: () => git('/') })
}
const bastan = () =>
  sor({
    baslik: 'Bu yola baştan başlansın mı?',
    metin: 'Yol ilk adıma döner. Geçmişin, notların ve serin silinmez.',
    secimler: [
      { ad: 'Vazgeç' },
      {
        ad: 'Baştan başlat',
        tur: 'tehlike',
        is: () => {
          s.bastanBaslat(y.value)
          acik.value = null
        },
      },
    ],
  })
</script>
<template>
  <div class="yollar" role="group" aria-label="Çalışma biçimi">
    <button type="button" :aria-pressed="listede" @click="bak(null)">
      <b>Kendi listem</b><small>{{ s.liste.length ? `${s.liste.length} soru` : 'Sen seçersin' }}</small
      ><i :style="{ '--o': `${s.listePlani ? s.yuzde(s.listePlani) : 0}%` }" />
      <small>{{ s.k.tercih.serbest ? 'Böyle çalışıyorsun' : 'Yol izlemeden' }}</small>
    </button>
    <button v-for="x in YOL_IDLER" :key="x" type="button" :aria-pressed="!listede && x === y" @click="bak(x)">
      <b>{{ YOLLAR[x].ad }}</b><small>{{ s.adimlar(s.plan(x)).length }} adım</small><i :style="{ '--o': `${s.yuzde(s.plan(x))}%` }" />
      <small>{{
        x === yurunen
          ? `${s.k.tercih.durdu ? 'Duraklattın' : 'Bu yoldasın'}, %${s.yuzde(s.plan(x))}`
          : s.biten(s.plan(x))
            ? `%${s.yuzde(s.plan(x))} bitti`
            : 'Başlamadın'
      }}</small>
    </button>
  </div>
  <Listem v-if="listede" />
  <template v-else>
    <div class="ekran-basi">
      <div>
        <h1>{{ YOLLAR[y].ad }}</h1>
        <p>
          {{
            taslak
              ? `Düzenliyorsun, ${taslakBoy} adım oldu`
              : `${s.adimlar(plan).length} adım, ${plan.duraklar.length} durak. Önemli olan önce gelir, zorluk karışık.`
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
        <div v-for="k in KONULAR" :key="k">
          <span>{{ KONU[k] }}</span><Secenekler
            :ad="KONU[k]!"
            :secenekler="secenek(k)"
            :secili="taslak[k] ?? 0"
            @sec="taslak[k] = $event"
          />
        </div>
      </div>
    </template>
    <template v-else>
      <ol class="harita">
        <li v-for="(d, i) in plan.duraklar" :key="i" :class="{ bitti: biten(d.ids) === d.ids.length, simdi: i === sira }">
          <button type="button" :aria-expanded="i === no" @click="acik = i">
            <span class="dugum"
              ><Svg v-if="biten(d.ids) === d.ids.length" :kod="muhurSvg(52)" /><Svg
                v-else-if="i === sira && aktif"
                :kod="isaret(26)"
              /><template v-else>{{ baslar[i] }}</template></span
            ><b>{{ durakAdi(d) }}</b
            ><small>{{ biten(d.ids) ? `${biten(d.ids)} / ${d.ids.length}` : `${d.ids.length} adım` }}</small>
          </button>
        </li>
      </ol>
      <section class="dallar">
        <h2>
          {{ durakAdi(durak) }}<small>{{ no + 1 }}. durak, {{ durak.ids.length }} adım</small>
        </h2>
        <ul>
          <li v-for="i in durak.ids" :key="i">
            <button type="button" @click="git(`/soru/${i}`)">
              <Svg v-if="bitti.has(i)" :kod="muhurSvg(24, -10, s.sonMuhur.get(i))" /><i v-else class="bos-halka" /><span>{{
                soru(i)!.baslik
              }}</span
              ><small>{{ ZORLUK[soru(i)!.zorluk] }}</small>
            </button>
          </li>
        </ul>
      </section>
    </template>
  </template>
</template>
