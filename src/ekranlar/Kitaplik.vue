<script setup lang="ts">
/**
 * Kitaplık iki katlıdır: rafta her konu bir kitaptır, kitap açılınca soruları sayfa sayfa dizilir.
 * Süzgeçler ve sayfa adreste durur. Sorudan geri dönünce aynı sayfa aynı yerinde açılır.
 */
import { DIL, t } from '@/alan/dil'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { amblem, konuAcisi, RAFLAR } from '@/alan/kimlik'
import { KONU, KONULAR, SORULAR, ZORLUK, type Zorluk } from '@/alan/sorular'
import { HEPSI } from '@/durum/iz'
import { useKayit } from '@/durum/kayit'
import { git, rastgele } from '@/durum/komutlar'
import { konum } from '@/durum/os'
import { olcu } from '@/durum/sigan'
import Sayfalar from '@/parcalar/Sayfalar.vue'
import Dugme from '@/parcalar/Dugme.vue'
import SayfaGec from '@/parcalar/SayfaGec.vue'
import SoruSatiri from '@/parcalar/SoruSatiri.vue'
import Svg from '@/parcalar/Svg.vue'
import ZorlukSec from '@/parcalar/ZorlukSec.vue'

const s = useKayit()
const rota = useRoute()
const yon = useRouter()
const DURUM = { yeni: t('Çalışmadıklarım'), bitti: t('Öğrendiklerim'), liste: t('Listemdekiler') }
type Durum = keyof typeof DURUM
const sorgu = (k: string) => String(rota.query[k] ?? '')
const konu = computed(() => (KONULAR.includes(String(rota.params.konu)) ? String(rota.params.konu) : ''))
const zorluk = computed(() => (sorgu('zorluk') in ZORLUK ? (sorgu('zorluk') as Zorluk) : ''))
const durum = computed(() => (sorgu('durum') in DURUM ? (sorgu('durum') as Durum) : ''))
const acik = computed(() => !!rota.params.konu || !!zorluk.value || !!durum.value || !!sorgu('ara'))
const ara = ref(sorgu('ara'))
const kucuk = (x: string) => x.toLocaleLowerCase(DIL)

/** Değişen süzgeç ilk sayfadan başlatır, boş olan adresten düşer */
function suz(d: Record<string, string | number>) {
  const q = { ...rota.query, sayfa: '', ...d }
  void yon.replace({ path: rota.path, query: Object.fromEntries(Object.entries(q).filter(([, v]) => v)) as Record<string, string> })
}
watch(ara, (a) => a.trim() !== sorgu('ara') && suz({ ara: a.trim() }))
watch(
  () => sorgu('ara'),
  (a) => a !== ara.value.trim() && (ara.value = a),
)
/** Zorluk dışındaki süzgeçlerden geçenler: zorluk düğmeleri buradan sayar */
const havuz = computed(() => {
  const a = kucuk(sorgu('ara'))
  return SORULAR.filter(
    (q) =>
      (!konu.value || q.konu === konu.value) &&
      (!durum.value || (durum.value === 'liste' ? !!s.k.liste[q.id]?.var : !!s.ogrenildi(q.id) === (durum.value === 'bitti'))) &&
      (!a || kucuk(`${q.baslik} ${q.etiket} ${KONU[q.konu]}`).includes(a)),
  )
})
const sayilar = computed(() => {
  const n: Record<Zorluk, number> = { kolay: 0, orta: 0, zor: 0 }
  for (const q of havuz.value) n[q.zorluk]++
  return n
})
const liste = computed(() => (zorluk.value ? havuz.value.filter((q) => q.zorluk === zorluk.value) : havuz.value))
const sayfa = computed(() =>
  Math.min(Math.max(1, Number(sorgu('sayfa')) || 1), Math.max(1, Math.ceil(liste.value.length / konum.sayfaBoyu))),
)
const gorunen = computed(() => liste.value.slice((sayfa.value - 1) * konum.sayfaBoyu, sayfa.value * konum.sayfaBoyu))
const temizle = () => void yon.replace(rota.path)
const ust = ref<HTMLElement>()
function sayfaAc(n: number) {
  suz({ sayfa: n > 1 ? n : '' })
  ust.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}

/** Raftaki kitaplar: kalınlığı soru sayısı, ayracı öğrenilen kadar iner */
const raflar = computed(() =>
  RAFLAR.map(([ad, konular]) => ({
    ad,
    kitaplar: konular.map((k, i) => {
      const l = SORULAR.filter((q) => q.konu === k)
      const biten = l.filter((q) => s.ogrenildi(q.id)).length
      return {
        k,
        ad: KONU[k]!,
        n: l.length,
        biten,
        oran: biten / l.length,
        boy: 204 + Math.min(26, KONU[k]!.length) + ((i * 37 + k.length * 11) % 4) * 8,
      }
    }),
  })),
)
/**
 * Raflar açılışta ekrana sığar: kitapların boyu rafa düşen yerden gelir.
 * Altı göz vardır, beşi raf, sonuncusu bütün sorular. Telefonda sığmayanlar sayfalara bölünür.
 */
const rafAlani = ref<HTMLElement>()
const alan = olcu(rafAlani, { en: 1200, boy: 560 })
const EN_AZ_RAF = 168
const sutun = computed(() => (alan.value.en < 620 ? 1 : alan.value.en < 980 ? 2 : 3))
const satir = computed(() => Math.max(1, Math.min(6 / sutun.value, Math.floor(alan.value.boy / EN_AZ_RAF))))
const rafSon = computed(() => Math.ceil(6 / (satir.value * sutun.value)))
const rafNo = ref(1)
const rafSayfa = computed(() => Math.min(rafNo.value, rafSon.value))
const gozler = computed(() => {
  const n = satir.value * sutun.value
  return [...raflar.value, null].slice((rafSayfa.value - 1) * n, rafSayfa.value * n)
})
/** en uzun kitap 253 birim, raf tahtası ve boşluklar 70 piksel */
const olcek = computed(() => Math.min(1.25, (alan.value.boy / satir.value - 62) / 254))
/** Telefonda raflar parmakla da kayar */
let dokunus = 0
const bas = (e: TouchEvent) => (dokunus = e.touches[0]!.clientX)
function birak(e: TouchEvent) {
  const fark = e.changedTouches[0]!.clientX - dokunus
  if (Math.abs(fark) > 60) rafNo.value = Math.min(rafSon.value, Math.max(1, rafSayfa.value - Math.sign(fark)))
}
const kitap = computed(() => raflar.value.flatMap((r) => r.kitaplar).find((x) => x.k === konu.value))
const ogrenilen = computed(() => SORULAR.filter((q) => s.ogrenildi(q.id)).length)
</script>
<template>
  <div class="kn kitaplik" :class="{ acik }" :style="{ '--h': konuAcisi(konu) }">
    <header class="ekran-basi">
      <div v-if="!acik">
        <h1>{{ t('Kitaplık') }}</h1>
        <p>{{ t('Her kitap bir konu. Merak ettiğini aç, mülakatta sorulanları çalış.') }}</p>
      </div>
      <div v-else class="kitap-basi">
        <span class="kapak"><Svg :kod="amblem(konu || 'liste')" /></span>
        <div>
          <h1>{{ konu ? KONU[konu] : t('Bütün sorular') }}</h1>
          <p aria-live="polite">
            {{ t('{0} soru', liste.length)
            }}<template v-if="kitap">, {{ kitap.biten ? t('{0} tanesini öğrendin', kitap.biten) : t('henüz başlamadın') }}</template>
          </p>
        </div>
      </div>
      <div class="dugmeler">
        <input
          v-model="ara"
          class="girdi"
          type="search"
          :placeholder="konu ? t('{0} içinde ara', KONU[konu]) : t('{0} soruda ara', SORULAR.length)"
          :aria-label="t('Kitaplıkta ara')"
        />
        <Dugme simge="zar" class="zar" :title="t('Öğrenmediğin sorulardan rastgele birini açar')" @click="rastgele(konu)">{{
          t('Bana bir soru seç')
        }}</Dugme>
      </div>
    </header>

    <div class="suzgec">
      <ZorlukSec :secili="zorluk" :sayilar="sayilar" @sec="suz({ zorluk: $event })" />
      <div class="durum-sec" role="group" :aria-label="t('Durum')">
        <button
          v-for="(a, d) in DURUM"
          :key="d"
          type="button"
          :title="durum === d ? t('Süzgeci kaldır') : t('Yalnızca bunları göster')"
          :aria-pressed="durum === d"
          @click="suz({ durum: durum === d ? '' : d })"
        >
          {{ a }}
        </button>
      </div>
    </div>

    <template v-if="acik">
      <div ref="ust" class="sayfa-basi" />
      <ul class="satirlar">
        <li v-for="q in gorunen" :key="q.id"><SoruSatiri :id="q.id" :konusuz="!!konu" /></li>
      </ul>
      <SayfaGec v-if="liste.length" :sayfa="sayfa" :toplam="liste.length" @git="sayfaAc" />
      <div v-else class="bos">
        <i class="bos-halka" />
        <h2>{{ t('Uyan soru yok') }}</h2>
        <p>{{ t('Süzgeci azalt ya da başka bir kelime dene.') }}</p>
        <Dugme :title="t('Bütün soruları yeniden göster')" @click="temizle">{{ t('Süzgeçleri temizle') }}</Dugme>
      </div>
    </template>
    <template v-else>
      <div
        ref="rafAlani"
        @touchstart.passive="bas"
        @touchend.passive="birak"
        class="raflar"
        :class="{ kisa: olcek < 0.62 }"
        :style="{ '--sutun': sutun, '--satir': satir }"
      >
        <template v-for="r in gozler" :key="r?.ad ?? 'hepsi'">
          <section v-if="r" class="raf" :style="{ '--n': r.kitaplar.length }">
            <div class="kitaplar">
              <button
                v-for="b in r.kitaplar"
                :key="b.k"
                type="button"
                class="kn kitap"
                :style="{ '--h': konuAcisi(b.k), '--boy': `${Math.round(b.boy * olcek)}px`, '--kalin': b.n, '--oran': b.oran }"
                :aria-label="t('{0}, {1} soru, {2} öğrenildi', b.ad, b.n, b.biten)"
                :title="`${b.ad}\n${b.biten ? t('{0} soru, {1} öğrenildi', b.n, b.biten) : t('{0} soru, henüz başlamadın', b.n)}`"
                @click="git(`/kitaplik/${b.k}`)"
              >
                <i v-if="b.biten" class="ayrac-serit" />
                <Svg :kod="amblem(b.k)" /><b>{{ b.ad }}</b
                ><small>{{ b.biten ? `${b.biten}/${b.n}` : b.n }}</small>
              </button>
            </div>
            <h2>{{ r.ad }}</h2>
          </section>
          <button v-else type="button" class="hepsi" :title="t('Konulara ayırmadan aç')" @click="git(`/kitaplik/${HEPSI}`)">
            <Svg :kod="amblem('liste')" /><b>{{ t('Bütün sorular') }}</b
            ><small>{{ t('{0} soru, {1} öğrenildi', SORULAR.length, ogrenilen) }}</small>
          </button>
        </template>
      </div>
      <Sayfalar :sayfa="rafSayfa" :son="rafSon" @git="rafNo = $event" />
    </template>
  </div>
</template>
