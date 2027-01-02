<script setup lang="ts">
import { ARA_BUL } from '@/alan/kultur'
import { t } from '@/alan/dil'
import { computed, onMounted } from 'vue'
import { muhurSvg } from '@/alan/simgeler'
import { ORNEK } from '@/alan/ornek'
import { KONU, soru, ZORLUK } from '@/alan/sorular'
import { duzMetin } from '@/alan/temizle'
import { durakAdi } from '@/alan/yollar'
import { SELAM } from '@/alan/zaman'
import { devamEt, devamYolu, git, rastgele, yolAdi } from '@/durum/komutlar'
import { useGorunum } from '@/durum/gorunum'
import { haber, haberleriAl, neZaman, oneCikan } from '@/durum/haber'
import { useKayit } from '@/durum/kayit'
import { konum } from '@/durum/os'
import { muzik, muzikAcKapa, parcaAdi } from '@/durum/muzik'
import Dugme from './Dugme.vue'
import { IMZA } from '@/alan/manzara'
import Kedi from './Kedi.vue'
import OynatDugmesi from './OynatDugmesi.vue'
import SeriKart from './SeriKart.vue'
import Simge from './Simge.vue'
import Svg from './Svg.vue'

const s = useKayit()
onMounted(() => void haberleriAl())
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
        ><h1>{{ t('Yolun seni bekliyor') }}</h1>
        <p class="alt">{{ t('{0}, %{1} tamam.', yolAdi(), yuzde) }}</p>
        <OynatDugmesi :title="t('Kaldığın yerden sürdür')" :yuzde="yuzde" @click="devamEt">{{ t('Yola dön') }}</OynatDugmesi></template
      >
      <template v-else-if="q">
        <h1>{{ q.baslik }}</h1>
        <p class="alt">
          {{
            t(
              '{0}. {1}, {2} dakika.',
              durak
                ? `${durakAdi(durak)}, ${serbest ? t('{0}. soru', durak.ids.indexOf(q.id) + 1) : t('{0}. adım', durak.ids.indexOf(q.id) + 1)}`
                : KONU[q.konu],
              ZORLUK[q.zorluk],
              q.dakika,
            )
          }}
        </p>
        <div class="dugmeler">
          <OynatDugmesi :title="t('Sıradaki soruyu aç')" :yuzde="yuzde" @click="devamEt">{{
            basladi ? t('Devam et') : t('Başla')
          }}</OynatDugmesi><Dugme simge="kitap" :title="t('Kitaplık’tan bir soru seç')" @click="git('/kitaplik')">{{
            serbest ? t('Başka soru seç') : t('Kendim seçeyim')
          }}</Dugme>
        </div>
      </template>
      <template v-else-if="serbest"
        ><h1>{{ s.aktif ? t('Listendeki sorular bitti') : t('Bugün ne çalışmak istersin?') }}</h1>
        <p class="alt">{{ t('İstediğin soruyu aç ya da artıyla listene ekle.') }}</p>
        <div class="dugmeler">
          <OynatDugmesi :title="t('Kitaplık’tan bir soru seç')" :yuzde="yuzde" @click="git('/kitaplik')">{{
            t('Soru seç')
          }}</OynatDugmesi><Dugme simge="zar" :title="t('Öğrenmediğin sorulardan rastgele birini açar')" @click="rastgele()">{{
            t('Rastgele bir soru')
          }}</Dugme>
        </div></template
      >
      <template v-else-if="s.aktif"
        ><h1>{{ t('Yol bitti') }}</h1>
        <p class="alt">{{ t('Bütün duraklar mühürlü.') }}</p>
        <OynatDugmesi :title="t('Hazır yollara bak')" :yuzde="100" @click="git('/yollar')">{{ t('Yeni yol seç') }}</OynatDugmesi></template
      >
    </header>
    <span class="imza" :title="`${IMZA[s.k.tercih.duvar]}\n${ARA_BUL[s.k.tercih.duvar]}`" aria-hidden="true">{{
      IMZA[s.k.tercih.duvar]
    }}</span>
    <div class="kartlar">
      <Kedi :duvar="s.k.tercih.duvar" />
      <button
        v-if="s.aktif"
        type="button"
        class="kart kart-yol"
        :title="t('Haritanı aç')"
        @click="git(`/yollar/${serbest ? 'liste' : s.k.tercih.aktif}`)"
      >
        <span class="kart-ust"
          ><b>{{ yolAdi() }}</b
          ><small>{{ t('%{0}', yuzde) }}</small></span
        >
        <span class="hat"
          ><i
            v-for="(ids, i) in parcalar"
            :key="i"
            :class="{ simdi: ids.includes(q?.id ?? '') }"
            :style="{ '--o': `${(ids.filter((x) => s.bittiMi(s.aktif!, x)).length / ids.length) * 100}%` }"
        /></span>
        <small
          >{{ s.biten(s.aktif) }} / {{ s.adimlar(s.aktif).length }} {{ serbest ? t('soru#sayı') : t('adım')
          }}<template v-if="s.aktif.duraklar[no + 1]">{{ t(', sonra {0}', KONU[s.aktif.duraklar[no + 1]!.konu]) }}</template></small
        >
      </button>
      <button v-else type="button" class="kart kart-yol" :title="t('Yolları ve listeni aç')" @click="git('/yollar')">
        <b>{{ t('Kendi listem') }}</b><span>{{ t('Henüz boş. Kitaplık’tan ekledikçe burada ilerlemeni görürsün.') }}</span>
      </button>
      <section class="kart kart-seri"><SeriKart mozaik /></section>
      <button type="button" class="kart kart-bugun" :title="t('Geçmişini aç')" @click="git('/gecmis')">
        <b>{{ t('Bugün') }}</b>
        <span class="muhurler"
          ><template v-for="i in 4" :key="i"
            ><Svg v-if="s.bugunku.at(-i)" :kod="muhurSvg(44, [-10, 7, -4, 9][i - 1], s.bugunku.at(-i)!.t)" /><i
              v-else
              class="bos-halka" /></template
        ></span>
        <small>{{ s.bugunku.length ? t('{0} mühür', s.bugunku.length) : t('Henüz mühür yok') }}</small>
      </button>
      <button
        type="button"
        class="kart"
        :title="sonNot ? t('Bu notu aç') : t('Notlarını aç')"
        @click="git(sonNot ? `/notlar/${sonNot.id}` : '/notlar')"
      >
        <b>{{ t('Son notun') }}</b><span class="kart-not">{{ sonNot?.metin ?? t('Çalışırken yazdıkların burada görünür.') }}</span>
      </button>
      <div class="kart-ikili">
        <button
          type="button"
          class="kart kart-mini"
          data-muzik
          :title="t('YouTube bağlantısı yapıştır, çalışırken çalsın')"
          @click="muzikAcKapa"
        >
          <Simge ad="muzik" /><span
            ><b>{{ t('Müzik') }}</b
            ><small>{{ muzik.acik ? muzik.simdi || parcaAdi(muzik.sira[muzik.no]) : t('Çalışırken dinle') }}</small></span
          >
        </button>
        <section class="kart kart-haber" :aria-label="t('Haberler')">
          <b>{{ t('Haberler') }}</b>
          <a
            v-for="h in oneCikan(haber.liste)"
            :key="h.adres"
            :href="h.adres"
            target="_blank"
            rel="noopener noreferrer"
            :title="`${h.baslik}\n${h.kaynak}, ${neZaman(h.tarih)}`"
            >{{ h.baslik }}</a
          >
          <p v-if="!haber.liste.length">{{ haber.durum === 'hata' ? t('Şu an alınamadı.') : t('Yazılım gündemi iniyor.') }}</p>
          <button type="button" :title="t('Haberleri aç')" @click="git('/haberler')">{{ t('Devamını gör') }}</button>
        </section>
      </div>
    </div>
  </div>
</template>
