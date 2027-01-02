<script setup lang="ts">
import { DILLER, t } from '@/alan/dil'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { amblem, daglar, konuAcisi } from '@/alan/kimlik'
import { muhurSvg } from '@/alan/simgeler'
import { ORNEK, ORNEK_NOT } from '@/alan/ornek'
import { icerikAl, KONU, PUAN, soru, SORULAR, ZORLUK, type Icerik } from '@/alan/sorular'
import { durakAdi } from '@/alan/yollar'
import { sonrakiHedef } from '@/alan/zaman'
import { cizimOku } from '@/durum/cizim'
import { useKayit } from '@/durum/kayit'
import { git, listeyeKoy } from '@/durum/komutlar'
import { bildir, konum, os, sor } from '@/durum/os'
import CizimTahtasi from '@/parcalar/CizimTahtasi.vue'
import Dugme from '@/parcalar/Dugme.vue'
import KodEditoru from '@/parcalar/KodEditoru.vue'
import NotEditoru from '@/parcalar/NotEditoru.vue'
import OynatDugmesi from '@/parcalar/OynatDugmesi.vue'
import Secenekler from '@/parcalar/Secenekler.vue'
import Simge from '@/parcalar/Simge.vue'
import Svg from '@/parcalar/Svg.vue'

const s = useKayit()
const rota = useRoute()
const soruDili = computed(() => s.k.tercih.soruDili)
const q = computed(() => soru(String(rota.params.id)))
const icerik = ref<Icerik | null>(null)
const hata = ref(false)
const yeni = ref(false)
const cevap = ref<HTMLElement>()
/** null: kilitli, 5..1: sayıyor, 0: açılabilir */
const sayim = ref<number | null>(null)
let z: ReturnType<typeof setInterval> | undefined
const muhurlu = computed(() => q.value && s.ogrenildi(q.value.id))
const acik = computed(() => konum.acik || !!muhurlu.value)
const durak = computed(() => s.aktif?.duraklar.find((d) => d.ids.includes(q.value?.id ?? '')))
const listede = computed(() => !!s.k.liste[q.value?.id ?? '']?.var)
const kitaptan = computed(() => !!konum.nereden?.startsWith('/kitaplik'))
/** Çalışmanın beş adımı. Sıradaki adım ekranda yazar, tamamlananlar boyanır. */
const yazdi = computed(() => {
  const id = q.value?.id ?? ''
  const n = s.k.notlar[id]?.h
  return (!!n && n !== ORNEK_NOT) || Object.values(s.k.kodlar[id]?.k ?? {}).some((x) => x.trim())
})
const simdi = computed(() => (muhurlu.value ? '' : acik.value ? 'muhur' : yazdi.value ? 'cevap' : 'yaz'))
const adimlar = computed(() => [
  { id: 'oku', ad: t('Oku'), hedef: '.soru-metni', tamam: yazdi.value || acik.value },
  { id: 'yaz', ad: t('Cevabını yaz'), hedef: '.cevabin', tamam: yazdi.value },
  { id: 'ipucu', ad: t('İpucu al'), hedef: '.yardim', tamam: konum.ipucu > 0 },
  { id: 'cevap', ad: t('Cevaba bak'), hedef: '.yardim', tamam: acik.value },
  { id: 'muhur', ad: t('Mührü bas'), hedef: '.son-dugmeler', tamam: !!muhurlu.value },
])
const YONERGE: Record<string, string> = {
  yaz: t('Soruyu oku, sonra cevabını kendi cümlelerinle yaz. Takılırsan ipucu al.'),
  cevap: t('Yazdın. Hazır olunca cevabın kilidini aç ve karşılaştır.'),
  muhur: t('Cevabı okudun. Anlatabilecek kadar öğrendiysen mührü bas.'),
  '': t('Bu soruyu öğrendin. İstersen sıradakine geç.'),
}
const gotur = (h: string) => document.querySelector(`.govde ${h}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
const ARACLAR = [
  { id: 'not', ad: t('Not yaz'), ne: t('Cevabını yaz, renklerle vurgula') },
  { id: 'ciz', ad: t('Çiz'), ne: t('Fare, parmak ya da kalemle çiz') },
  { id: 'kod', ad: t('Kod yaz'), ne: t('Kodunu dene') },
] as const
const aracAcik = computed(() => konum.arac.not || konum.arac.ciz || konum.arac.kod)
/** Yeni soruda not açık gelir. Çizim ve kod yalnızca bu soruda daha önce kullanıldıysa açılır. */
async function araclariSec(id: string) {
  konum.arac = { not: true, ciz: false, kod: Object.values(s.k.kodlar[id]?.k ?? {}).some((x) => x.trim()) }
  const cizim = await cizimOku(id)
  if (cizim.length && q.value?.id === id) konum.arac.ciz = true
}

async function yukle() {
  const id = q.value?.id
  clearInterval(z)
  sayim.value = null
  yeni.value = false
  hata.value = false
  if (!id) return
  if (konum.soru !== id) {
    Object.assign(konum, { soru: id, ipucu: 0, acik: false })
    void araclariSec(id)
  }
  icerik.value = null
  document.querySelector('.govde')?.scrollTo(0, 0)
  try {
    const i = await icerikAl(id)
    if (q.value?.id !== id) return
    icerik.value = i
    // Sıradaki soru şimdiden iner, geçince beklenmez
    const n = siradaki()
    if (n) void icerikAl(n).catch(() => null)
  } catch {
    if (q.value?.id === id) hata.value = true
  }
}
watch(() => q.value?.id, yukle, { immediate: true })
onBeforeUnmount(() => clearInterval(z))

function kilit() {
  if (sayim.value === 0)
    return sor({
      baslik: t('Cevabı şimdi açalım mı?'),
      metin: t('Kendi cevabını yazdıysan bakma zamanı. Yazmadıysan bir ipucu daha dene.'),
      secimler: [{ ad: t('Biraz daha') }, { ad: t('Evet, göster'), tur: 'ana', is: () => (konum.acik = true) }],
    })
  sayim.value = 5
  z = setInterval(() => {
    if (--sayim.value! < 1) clearInterval(z)
  }, 1000)
}
async function muhurle() {
  const x = q.value!
  const once = s.seri
  s.muhurle(x.id)
  yeni.value = true
  const d = durak.value
  const artti = s.seri > once
  if (artti) os.parla++
  const durakBitti = !!d && d.ids.every((i) => s.bittiMi(s.aktif!, i))
  bildir(
    durakBitti ? (s.k.tercih.serbest ? t('Listen bitti') : t('{0} durağı bitti', durakAdi(d))) : t('Mühürlendi, +{0} puan', PUAN[x.zorluk]),
    durakBitti ? t('%{0} tamam.', s.yuzde(s.aktif!)) : t('Bugün {0}. soru.', s.bugunku.length),
    undefined,
    'muhur',
    artti
      ? {
          baslik: t('Seri {0} gün oldu', s.seri),
          alt:
            s.seri === 1
              ? t('İlk gün tamam, yarın da uğra.')
              : t('{0} güne {1} gün kaldı.', sonrakiHedef(s.seri), sonrakiHedef(s.seri) - s.seri),
          tur: 'seri',
        }
      : undefined,
  )
  await nextTick()
  cevap.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}
function geriAl() {
  konum.acik = true
  s.muhurGeriAl(q.value!.id)
}
function siradaki(): string | undefined {
  // Kitaplıktan açılan sorunun sonrası da aynı konudandır, yola atlamaz
  const p = kitaptan.value ? null : s.aktif
  const l = p ? s.adimlar(p) : []
  const i = l.indexOf(q.value!.id)
  const n = [...l.slice(i + 1), ...l.slice(0, Math.max(0, i))].find((x) => !s.bittiMi(p!, x))
  if (n) return n
  // Kendi seçenin listesi yoksa ya da bittiyse aynı konudan sürer
  const x = q.value!
  const ayni = s.k.tercih.serbest || kitaptan.value ? SORULAR.filter((y) => y.konu === x.konu && y.id !== x.id && !s.ogrenildi(y.id)) : []
  const yeni = ayni.find((y) => SORULAR.indexOf(y) > SORULAR.indexOf(x)) ?? ayni[0]
  return yeni?.id
}
function sonraki() {
  const n = siradaki()
  git(n ? `/soru/${n}` : (konum.nereden ?? '/'))
}
</script>
<template>
  <template v-if="q">
    <header class="s-kapak" :class="`z-${q.zorluk}`">
      <span class="kn kapak" :style="{ '--h': konuAcisi(q.konu) }"><Svg :kod="amblem(q.konu)" /></span>
      <div class="iz">
        <b>{{ durak && !kitaptan ? durakAdi(durak) : KONU[q.konu] }}</b>
        <span v-if="durak && !kitaptan">{{ durak.ids.indexOf(q.id) + 1 }} / {{ durak.ids.length }}</span>
        <div v-if="durak && s.aktif && !kitaptan" class="adimlar">
          <i v-for="i in durak.ids" :key="i" :class="[`z-${soru(i)!.zorluk}`, { tamam: s.bittiMi(s.aktif, i), simdi: i === q.id }]" />
        </div>
      </div>
      <span class="s-zorluk"
        ><Svg :kod="daglar(q.zorluk)" />{{ ZORLUK[q.zorluk] }}<small>{{ t('{0} dk', q.dakika) }}</small></span
      >
      <button
        v-if="q.id !== ORNEK"
        type="button"
        class="iz-liste"
        :title="t('Kendi çalışma listene koy')"
        :aria-pressed="listede"
        @click="listeyeKoy(q.id)"
      >
        <Simge :ad="listede ? 'tik' : 'arti'" />{{ listede ? t('Listemde') : t('Listeme ekle') }}
      </button>
    </header>
    <div v-if="!hata" class="s-adimlar" :class="`z-${q.zorluk}`">
      <ol>
        <li v-for="(a, i) in adimlar" :key="a.id" :class="{ tamam: a.tamam, simdi: a.id === simdi }">
          <button
            type="button"
            :aria-current="a.id === simdi ? 'step' : undefined"
            :title="t('{0} adımına git', a.ad)"
            @click="gotur(a.hedef)"
          >
            <i>{{ a.tamam ? '' : i + 1 }}<Simge v-if="a.tamam" ad="tik" /></i>{{ a.ad }}
          </button>
        </li>
      </ol>
      <p aria-live="polite">{{ YONERGE[simdi] }}</p>
    </div>
    <div v-if="hata">
      <h1>{{ t('Soru inemedi') }}</h1>
      <p class="soluk">{{ t('Bağlantını kontrol edip yeniden dene.') }}</p>
      <Dugme tur="ana" :title="t('Soruyu yeniden indir')" @click="yukle">{{ t('Yeniden dene') }}</Dugme>
    </div>
    <div v-else class="soru">
      <div class="soru-metni">
        <h1>{{ q.baslik }}</h1>
        <template v-if="icerik"
          ><div class="soru-dili">
            <Secenekler :ad="t('Soru dili')" :secenekler="DILLER" :secili="soruDili" @sec="s.tercih({ soruDili: $event })" />
          </div>
          <template v-if="soruDili === 'en'">
            <p class="metin en-soru" lang="en">{{ icerik.en }}</p>
            <details class="tr-soru">
              <summary :title="t('Sorunun Türkçesini aç ya da kapat')">{{ t('Türkçesini göster') }}</summary>
              <div class="metin" lang="tr" v-html="icerik.soru" />
            </details>
          </template>
          <template v-else
            ><p class="ingilizce" lang="en">{{ icerik.en }}</p>
            <div class="metin" lang="tr" v-html="icerik.soru" /></template
        ></template>
        <div v-else class="iskelet" :aria-label="t('Soru iniyor')"><i /><i /><i /></div>
      </div>
      <div class="cevabin">
        <h2>{{ t('Cevabını yaz') }}</h2>
        <p>{{ t('Birini ya da birkaçını birlikte aç. Yazdıkların kendiliğinden kaydedilir.') }}</p>
        <div class="araclar" role="group" :aria-label="t('Cevap araçları, birden fazla seçilebilir')">
          <button
            v-for="a in ARACLAR"
            :key="a.id"
            type="button"
            class="arac"
            :title="`${a.ne}\n${konum.arac[a.id] ? t('Kapatmak için bas, yazdıkların silinmez') : t('Öbürleriyle birlikte açılır')}`"
            :aria-pressed="konum.arac[a.id]"
            @click="konum.arac[a.id] = !konum.arac[a.id]"
          >
            <i><Simge v-if="konum.arac[a.id]" ad="tik" /></i><Simge :ad="a.id" />{{ a.ad }}
          </button>
        </div>
        <p class="kendin"><Simge ad="goz" />{{ t('Cevabını kimse notlamaz. Kilidi açınca örnek cevapla sen karşılaştırırsın.') }}</p>
      </div>
      <div class="cevaplar">
        <NotEditoru v-if="konum.arac.not" :id="q.id" /><CizimTahtasi v-if="konum.arac.ciz" :id="q.id" /><KodEditoru
          v-if="konum.arac.kod"
          :id="q.id"
        />
        <p v-if="!aracAcik" class="arac-yok">{{ t('Yukarıdan bir araç seç ya da cevabını sesli anlat.') }}</p>
      </div>
      <div v-if="icerik" class="yardim">
        <div v-for="(h, i) in icerik.ipuclari.slice(0, konum.ipucu)" :key="i" class="ipucu">
          <b>{{ t('İpucu {0}', i + 1) }}</b>
          <div v-html="h" />
        </div>
        <template v-if="!acik">
          <div class="eylem">
            <Dugme
              v-if="konum.ipucu < icerik.ipuclari.length"
              simge="ampul"
              class="genis"
              :title="t('Cevabı vermeden yol gösterir')"
              @click="konum.ipucu++"
              >{{
                konum.ipucu
                  ? t('Sonraki ipucu ({0} / {1})', konum.ipucu, icerik.ipuclari.length)
                  : os.dar
                    ? t('İpucu al ({0})', icerik.ipuclari.length)
                    : t('İpucu al ({0} ipucu var)', icerik.ipuclari.length)
              }}</Dugme
            >
            <Dugme
              tur="ana"
              simge="kilit"
              class="genis kilit"
              :title="t('Beş saniye düşün, sonra cevap açılır')"
              :disabled="!!sayim"
              @click="kilit"
              >{{ sayim === null ? t('Cevabın kilidini aç') : sayim ? t('{0} saniye sonra açılacak', sayim) : t('Cevabı göster') }}</Dugme
            >
          </div>
        </template>
        <template v-else>
          <article ref="cevap" class="cevap">
            <div v-if="muhurlu" class="damga" :class="{ bas: yeni }"><Svg :kod="muhurSvg(96, -10, muhurlu)" /></div>
            <div class="metin kisa" v-html="icerik.kisa" />
            <div class="metin" v-html="icerik.cevap" />
          </article>
          <div class="son-dugmeler eylem">
            <template v-if="muhurlu"
              ><OynatDugmesi kucuk :title="t('Sıradaki soruyu aç')" :yuzde="s.aktif ? s.yuzde(s.aktif) : 0" @click="sonraki">{{
                t('Sonraki soru')
              }}</OynatDugmesi
              ><Dugme tur="sade" :title="t('Soruyu öğrenilmemiş sayar')" @click="geriAl">{{ t('Mührü geri al') }}</Dugme></template
            >
            <template v-else
              ><Dugme tur="tehlike" class="ogrendim" :title="t('Soruyu öğrenilmiş sayar, takvimine işler')" @click="muhurle">{{
                t('Öğrendim, mührü bas')
              }}</Dugme
              ><Dugme tur="sade" :title="t('Mühürlemeden sıradakine geç')" @click="sonraki">{{ t('Şimdilik geç') }}</Dugme></template
            >
          </div>
        </template>
      </div>
    </div>
  </template>
</template>
