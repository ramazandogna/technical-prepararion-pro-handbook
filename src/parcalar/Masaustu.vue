<script setup lang="ts">
import { computed } from 'vue'
import { muhurSvg } from '@/alan/simgeler'
import { ORNEK } from '@/alan/ornek'
import { KONU, soru, ZORLUK } from '@/alan/sorular'
import { duzMetin } from '@/alan/temizle'
import { durakAdi } from '@/alan/yollar'
import { SELAM } from '@/alan/zaman'
import { devamEt, devamYolu, git, rastgele, yolAdi } from '@/durum/komutlar'
import { useGorunum } from '@/durum/gorunum'
import { useKayit } from '@/durum/kayit'
import { konum } from '@/durum/os'
import Dugme from './Dugme.vue'
import OynatDugmesi from './OynatDugmesi.vue'
import SeriKart from './SeriKart.vue'
import Svg from './Svg.vue'

const s = useKayit()
const { vakit } = useGorunum()
const serbest = computed(() => s.k.tercih.serbest)
const q = computed(() => soru(devamYolu().split('/soru/')[1] ?? ''))
const no = computed(() => s.aktif?.duraklar.findIndex((d) => d.ids.includes(q.value?.id ?? '')) ?? -1)
const durak = computed(() => s.aktif?.duraklar[no.value])
/** İlerleme çizgisi: yolda durak durak, listede soru soru */
const parcalar = computed(() => (serbest.value ? s.liste.map((i) => [i]) : (s.aktif?.duraklar.map((d) => d.ids) ?? [])))
const yuzde = computed(() => (s.aktif ? s.yuzde(s.aktif) : 0))
const basladi = computed(() => (!!s.aktif && s.biten(s.aktif) > 0) || (konum.soru === q.value?.id && (konum.ipucu > 0 || konum.acik)))
const sonNot = computed(() => {
  const [id, n] =
    Object.entries(s.k.notlar)
      .filter(([i, n]) => n.h && i !== ORNEK)
      .sort((a, b) => b[1].z - a[1].z)[0] ?? []
  return id && n ? { id, metin: duzMetin(n.h).slice(0, 140) } : null
})
</script>
<template>
  <div class="masa">
    <header>
      <p class="selam" :style="{ '--n': s.k.tercih.ad.length }">
        {{ SELAM[vakit]
        }}<template v-if="s.k.tercih.ad"
          >, <span class="isim">{{ s.k.tercih.ad }}</span></template
        >
      </p>
      <template v-if="s.k.tercih.durdu"
        ><h1>Yolun seni bekliyor</h1>
        <p class="alt">{{ yolAdi() }}, %{{ yuzde }} tamam.</p>
        <OynatDugmesi :yuzde="yuzde" @click="devamEt">Yola dön</OynatDugmesi></template
      >
      <template v-else-if="q">
        <h1>{{ q.baslik }}</h1>
        <p class="alt">
          {{ durak ? `${durakAdi(durak)}, ${durak.ids.indexOf(q.id) + 1}. ${serbest ? 'soru' : 'adım'}` : KONU[q.konu] }}.
          {{ ZORLUK[q.zorluk] }}, {{ q.dakika }} dakika.
        </p>
        <div class="dugmeler">
          <OynatDugmesi :yuzde="yuzde" @click="devamEt">{{ basladi ? 'Devam et' : 'Başla' }}</OynatDugmesi><Dugme
            simge="kitap"
            @click="git('/kitaplik')"
            >{{ serbest ? 'Başka soru seç' : 'Kendim seçeyim' }}</Dugme
          >
        </div>
      </template>
      <template v-else-if="serbest"
        ><h1>{{ s.aktif ? 'Listendeki sorular bitti' : 'Bugün ne çalışmak istersin?' }}</h1>
        <p class="alt">İstediğin soruyu aç ya da artıyla listene ekle.</p>
        <div class="dugmeler">
          <OynatDugmesi :yuzde="yuzde" @click="git('/kitaplik')">Soru seç</OynatDugmesi
          ><Dugme simge="zar" @click="rastgele()">Rastgele bir soru</Dugme>
        </div></template
      >
      <template v-else-if="s.aktif"
        ><h1>Yol bitti</h1>
        <p class="alt">Bütün duraklar mühürlü.</p>
        <OynatDugmesi :yuzde="100" @click="git('/yollar')">Yeni yol seç</OynatDugmesi></template
      >
    </header>
    <div class="kartlar">
      <button v-if="s.aktif" type="button" class="kart kart-yol" @click="git(`/yollar/${serbest ? 'liste' : s.k.tercih.aktif}`)">
        <span class="kart-ust"
          ><b>{{ yolAdi() }}</b
          ><small>%{{ yuzde }}</small></span
        >
        <span class="hat"
          ><i
            v-for="(ids, i) in parcalar"
            :key="i"
            :class="{ simdi: ids.includes(q?.id ?? '') }"
            :style="{ '--o': `${(ids.filter((x) => s.bittiMi(s.aktif!, x)).length / ids.length) * 100}%` }"
        /></span>
        <small
          >{{ s.biten(s.aktif) }} / {{ s.adimlar(s.aktif).length }} {{ serbest ? 'soru' : 'adım'
          }}<template v-if="s.aktif.duraklar[no + 1]">, sonra {{ KONU[s.aktif.duraklar[no + 1]!.konu] }}</template></small
        >
      </button>
      <button v-else type="button" class="kart kart-yol" @click="git('/yollar')">
        <b>Kendi listem</b><span>Henüz boş. Kitaplık’tan ekledikçe burada ilerlemeni görürsün.</span>
      </button>
      <section class="kart"><SeriKart /></section>
      <button type="button" class="kart" @click="git('/gecmis')">
        <b>Bugün</b>
        <span class="muhurler"
          ><template v-for="i in 4" :key="i"
            ><Svg v-if="s.bugunku.at(-i)" :kod="muhurSvg(44, [-10, 7, -4, 9][i - 1], s.bugunku.at(-i)!.t)" /><i
              v-else
              class="bos-halka" /></template
        ></span>
        <small>{{ s.bugunku.length ? `${s.bugunku.length} mühür` : 'Henüz mühür yok' }}</small>
      </button>
      <button type="button" class="kart" @click="git(sonNot ? `/notlar/${sonNot.id}` : '/notlar')">
        <b>Son notun</b><span class="kart-not">{{ sonNot?.metin ?? 'Çalışırken yazdıkların burada görünür.' }}</span>
      </button>
    </div>
  </div>
</template>
