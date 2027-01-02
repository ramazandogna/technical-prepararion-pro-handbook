<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { amblem, daglar, konuAcisi } from '@/alan/kimlik'
import { muhurSvg } from '@/alan/simgeler'
import { ORNEK, ORNEK_NOT } from '@/alan/ornek'
import { icerikAl, KONU, PUAN, soru, SORULAR, ZORLUK, type Icerik } from '@/alan/sorular'
import { durakAdi } from '@/alan/yollar'
import { useKayit } from '@/durum/kayit'
import { git, listeyeKoy } from '@/durum/komutlar'
import { bildir, konum, os, sor } from '@/durum/os'
import CizimTahtasi from '@/parcalar/CizimTahtasi.vue'
import Dugme from '@/parcalar/Dugme.vue'
import KodEditoru from '@/parcalar/KodEditoru.vue'
import NotEditoru from '@/parcalar/NotEditoru.vue'
import OynatDugmesi from '@/parcalar/OynatDugmesi.vue'
import Simge from '@/parcalar/Simge.vue'
import Svg from '@/parcalar/Svg.vue'

const s = useKayit()
const rota = useRoute()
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
  { id: 'oku', ad: 'Oku', hedef: '.soru-metni', tamam: yazdi.value || acik.value },
  { id: 'yaz', ad: 'Cevabını yaz', hedef: '.cevabin', tamam: yazdi.value },
  { id: 'ipucu', ad: 'İpucu al', hedef: '.yardim', tamam: konum.ipucu > 0 },
  { id: 'cevap', ad: 'Cevaba bak', hedef: '.yardim', tamam: acik.value },
  { id: 'muhur', ad: 'Mührü bas', hedef: '.son-dugmeler', tamam: !!muhurlu.value },
])
const YONERGE: Record<string, string> = {
  yaz: 'Soruyu oku, sonra cevabını kendi cümlelerinle yaz. Takılırsan ipucu al.',
  cevap: 'Yazdın. Hazır olunca cevabın kilidini aç ve karşılaştır.',
  muhur: 'Cevabı okudun. Anlatabilecek kadar öğrendiysen mührü bas.',
  '': 'Bu soruyu öğrendin. İstersen sıradakine geç.',
}
const gotur = (h: string) => document.querySelector(`.govde ${h}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
const ikili = computed(() => konum.arac.not || konum.arac.ciz || konum.arac.kod)

async function yukle() {
  const id = q.value?.id
  clearInterval(z)
  sayim.value = null
  yeni.value = false
  hata.value = false
  if (!id) return
  if (konum.soru !== id) Object.assign(konum, { soru: id, ipucu: 0, acik: false })
  icerik.value = null
  document.querySelector('.govde')?.scrollTo(0, 0)
  try {
    const i = await icerikAl(id)
    if (q.value?.id === id) icerik.value = i
  } catch {
    if (q.value?.id === id) hata.value = true
  }
}
watch(() => q.value?.id, yukle, { immediate: true })
onBeforeUnmount(() => clearInterval(z))

function kilit() {
  if (sayim.value === 0)
    return sor({
      baslik: 'Cevabı şimdi açalım mı?',
      metin: 'Kendi cevabını yazdıysan bakma zamanı. Yazmadıysan bir ipucu daha dene.',
      secimler: [{ ad: 'Biraz daha' }, { ad: 'Evet, göster', tur: 'ana', is: () => (konum.acik = true) }],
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
  if (s.seri > once) os.parla++
  if (d && d.ids.every((i) => s.bittiMi(s.aktif!, i)))
    bildir(s.k.tercih.serbest ? 'Listen bitti' : `${durakAdi(d)} durağı bitti`, `%${s.yuzde(s.aktif!)} tamam.`)
  else bildir(`Mühürlendi, +${PUAN[x.zorluk]} puan`, s.seri > once ? `Seri ${s.seri} gün oldu.` : '')
  await nextTick()
  cevap.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}
function geriAl() {
  konum.acik = true
  s.muhurGeriAl(q.value!.id)
}
function sonraki() {
  // Kitaplıktan açılan sorunun sonrası da aynı konudandır, yola atlamaz
  const p = kitaptan.value ? null : s.aktif
  const l = p ? s.adimlar(p) : []
  const i = l.indexOf(q.value!.id)
  const n = [...l.slice(i + 1), ...l.slice(0, Math.max(0, i))].find((x) => !s.bittiMi(p!, x))
  if (n) return git(`/soru/${n}`)
  // Kendi seçenin listesi yoksa ya da bittiyse aynı konudan sürer
  const x = q.value!
  const ayni = s.k.tercih.serbest || kitaptan.value ? SORULAR.filter((y) => y.konu === x.konu && y.id !== x.id && !s.ogrenildi(y.id)) : []
  const yeni = ayni.find((y) => SORULAR.indexOf(y) > SORULAR.indexOf(x)) ?? ayni[0]
  git(yeni ? `/soru/${yeni.id}` : (konum.nereden ?? '/'))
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
        ><Svg :kod="daglar(q.zorluk)" />{{ ZORLUK[q.zorluk] }}<small>{{ q.dakika }} dk</small></span
      >
      <button v-if="q.id !== ORNEK" type="button" class="iz-liste" :aria-pressed="listede" @click="listeyeKoy(q.id)">
        <Simge :ad="listede ? 'tik' : 'arti'" />{{ listede ? 'Listemde' : 'Listeme ekle' }}
      </button>
    </header>
    <div v-if="!hata" class="s-adimlar" :class="`z-${q.zorluk}`">
      <ol>
        <li v-for="(a, i) in adimlar" :key="a.id" :class="{ tamam: a.tamam, simdi: a.id === simdi }">
          <button type="button" :aria-current="a.id === simdi ? 'step' : undefined" @click="gotur(a.hedef)">
            <i>{{ a.tamam ? '' : i + 1 }}<Simge v-if="a.tamam" ad="tik" /></i>{{ a.ad }}
          </button>
        </li>
      </ol>
      <p aria-live="polite">{{ YONERGE[simdi] }}</p>
    </div>
    <div v-if="hata">
      <h1>Soru inemedi</h1>
      <p class="soluk">Bağlantını kontrol edip yeniden dene.</p>
      <Dugme tur="ana" @click="yukle">Yeniden dene</Dugme>
    </div>
    <div v-else class="soru" :class="{ ikili }">
      <div class="soru-metni">
        <h1>{{ q.baslik }}</h1>
        <template v-if="icerik"
          ><p class="ingilizce" lang="en">{{ icerik.en }}</p>
          <div class="metin" v-html="icerik.soru"
        /></template>
        <div v-else class="iskelet" aria-label="Soru iniyor"><i /><i /><i /></div>
      </div>
      <div class="cevabin">
        <h2>Senin cevabın</h2>
        <div class="araclar" role="group" aria-label="Cevap araçları">
          <Dugme simge="not" :secili="konum.arac.not" @click="konum.arac.not = !konum.arac.not">Not yaz</Dugme>
          <Dugme simge="ciz" :secili="konum.arac.ciz" @click="konum.arac.ciz = !konum.arac.ciz">Çiz</Dugme>
          <Dugme simge="kod" :secili="konum.arac.kod" @click="konum.arac.kod = !konum.arac.kod">Kod yaz</Dugme>
        </div>
      </div>
      <div v-if="ikili" class="cevaplar">
        <NotEditoru v-if="konum.arac.not" :id="q.id" /><CizimTahtasi v-if="konum.arac.ciz" :id="q.id" /><KodEditoru
          v-if="konum.arac.kod"
          :id="q.id"
        />
      </div>
      <div v-if="icerik" class="yardim">
        <div v-for="(h, i) in icerik.ipuclari.slice(0, konum.ipucu)" :key="i" class="ipucu">
          <b>İpucu {{ i + 1 }}</b>
          <div v-html="h" />
        </div>
        <template v-if="!acik">
          <Dugme v-if="konum.ipucu < icerik.ipuclari.length" simge="ampul" class="genis" @click="konum.ipucu++">{{
            konum.ipucu ? `Sonraki ipucu (${konum.ipucu} / ${icerik.ipuclari.length})` : `İpucu al (${icerik.ipuclari.length} ipucu var)`
          }}</Dugme>
          <Dugme tur="ana" simge="kilit" class="genis kilit" :disabled="!!sayim" @click="kilit">{{
            sayim === null ? 'Cevabın kilidini aç' : sayim ? `${sayim} saniye sonra açılacak` : 'Cevabı göster'
          }}</Dugme>
        </template>
        <template v-else>
          <article ref="cevap" class="cevap">
            <div v-if="muhurlu" class="damga" :class="{ bas: yeni }"><Svg :kod="muhurSvg(96, -10, muhurlu)" /></div>
            <div class="metin kisa" v-html="icerik.kisa" />
            <div class="metin" v-html="icerik.cevap" />
          </article>
          <div class="son-dugmeler">
            <template v-if="muhurlu"
              ><OynatDugmesi kucuk :yuzde="s.aktif ? s.yuzde(s.aktif) : 0" @click="sonraki">Sonraki soru</OynatDugmesi
              ><Dugme tur="sade" @click="geriAl">Mührü geri al</Dugme></template
            >
            <template v-else
              ><Dugme tur="tehlike" class="ogrendim" @click="muhurle">Öğrendim, mührü bas</Dugme
              ><Dugme tur="sade" @click="sonraki">Şimdilik geç</Dugme></template
            >
          </div>
        </template>
      </div>
    </div>
  </template>
</template>
