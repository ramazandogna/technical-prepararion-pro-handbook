<script setup lang="ts">
import { computed } from 'vue'
import { muhurSvg } from '@/alan/simgeler'
import { KONU, soru, ZORLUK } from '@/alan/sorular'
import { duzMetin } from '@/alan/temizle'
import { durakAdi } from '@/alan/yollar'
import { SELAM } from '@/alan/zaman'
import { devamEt, devamYolu, git, yolAdi } from '@/durum/komutlar'
import { useGorunum } from '@/durum/gorunum'
import { useKayit } from '@/durum/kayit'
import { konum } from '@/durum/os'
import OynatDugmesi from './OynatDugmesi.vue'
import SeriKart from './SeriKart.vue'
import Svg from './Svg.vue'

const s = useKayit()
const { vakit } = useGorunum()
const q = computed(() => (s.aktifSirada ? soru(devamYolu().replace('/soru/', '')) : undefined))
const no = computed(() => s.aktif?.duraklar.findIndex((d) => d.ids.includes(q.value?.id ?? '')) ?? -1)
const durak = computed(() => s.aktif?.duraklar[no.value])
const yuzde = computed(() => (s.aktif ? s.yuzde(s.aktif) : 0))
const basladi = computed(() => !!s.aktif && (s.biten(s.aktif) > 0 || (konum.soru === q.value?.id && (konum.ipucu > 0 || konum.acik))))
const sonNot = computed(() => {
  const [id, n] =
    Object.entries(s.k.notlar)
      .filter(([, n]) => n.h)
      .sort((a, b) => b[1].z - a[1].z)[0] ?? []
  return id && n ? { id, metin: duzMetin(n.h).slice(0, 140) } : null
})
</script>
<template>
  <div class="masa">
    <header>
      <p class="selam">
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
      <template v-else-if="q && durak">
        <h1>{{ q.baslik }}</h1>
        <p class="alt">{{ durakAdi(durak) }}, {{ durak.ids.indexOf(q.id) + 1 }}. adım. {{ ZORLUK[q.zorluk] }}, {{ q.dakika }} dakika.</p>
        <OynatDugmesi :yuzde="yuzde" @click="devamEt">{{ basladi ? 'Devam et' : 'Başla' }}</OynatDugmesi>
      </template>
      <template v-else-if="s.aktif"
        ><h1>Yol bitti</h1>
        <p class="alt">Bütün duraklar mühürlü.</p>
        <OynatDugmesi :yuzde="100" @click="git('/yollar')">Yeni yol seç</OynatDugmesi></template
      >
    </header>
    <div class="kartlar">
      <button v-if="s.aktif" type="button" class="kart kart-yol" @click="git('/yollar')">
        <span class="kart-ust"
          ><b>{{ yolAdi() }}</b
          ><small>%{{ yuzde }}</small></span
        >
        <span class="hat"
          ><i
            v-for="(d, i) in s.aktif.duraklar"
            :key="i"
            :class="{ simdi: i === no }"
            :style="{ '--o': `${(d.ids.filter((x) => s.bittiMi(s.aktif!, x)).length / d.ids.length) * 100}%` }"
        /></span>
        <small
          >{{ s.biten(s.aktif) }} / {{ s.adimlar(s.aktif).length }} adım<template v-if="s.aktif.duraklar[no + 1]"
            >, sonra {{ KONU[s.aktif.duraklar[no + 1]!.konu] }}</template
          ></small
        >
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
