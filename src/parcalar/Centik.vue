<script setup lang="ts">
/**
 * Çentik: haberler buradan çıkar. Basılınca son bildirimi büyük olarak geri getirir, müzik yüklüyse oynatıcıyı açar.
 * Geniş ekranda kutu çentiğin kendisinden açılır, telefonda çentikten yuvarlak bir bar iner.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { t } from '@/alan/dil'
import { alev, isaret, muhurSvg, SIMGE } from '@/alan/simgeler'
import { onerileriBaslat } from '@/durum/oneri'
import { calDurdur, muzik, onceki, parcaAdi, sonraki } from '@/durum/muzik'
import { ag } from '@/durum/ag'
import { bildirimKapat, centikAc, os, sonBildirimiAc } from '@/durum/os'
import { useKayit } from '@/durum/kayit'
import Boncuk from './Boncuk.vue'
import Simge from './Simge.vue'
import Svg from './Svg.vue'
const s = useKayit()
const rota = useRoute()
/** Boncuk yalnızca masaüstünde asılıdır, çalışırken göze takılmaz */
const masada = computed(() => s.kurulu && !os.kurulum && (rota.meta.uygulama ?? 'masa') === 'masa')
const GORSEL: Record<string, () => string> = {
  bilgi: () => isaret(26),
  muhur: () => muhurSvg(38),
  seri: () => alev(34),
  haber: SIMGE.haber,
}
const CIZGILI: Record<string, 'kopuk' | 'kablosuz' | 'yorum'> = { kopuk: 'kopuk', geldi: 'kablosuz', defter: 'yorum' }
/** Kutu açılınca boncuk onun alt kenarına iner, kapanınca çentiğe döner */
const kok = ref<HTMLElement>()
const kutu = ref<HTMLElement>()
const asili = ref(0)
watch(
  () => [os.bildirim?.id, os.centikMuzik],
  () => {
    const k = kutu.value
    const acik = os.bildirim || os.centikMuzik
    asili.value = acik && k ? k.offsetTop + k.offsetHeight - (k.parentElement!.firstElementChild as HTMLElement).offsetHeight : 0
  },
  { flush: 'post' },
)
const parca = computed(() => muzik.simdi || parcaAdi(muzik.sira[muzik.no]))
const oncekiVar = computed(() => muzik.listeNo > 0 || muzik.no > 0)
const sonrakiVar = computed(() => muzik.listeNo < muzik.liste.length - 1 || muzik.no < muzik.sira.length - 1)
function dugme() {
  const d = os.bildirim?.dugme
  bildirimKapat()
  d?.is()
}
/** Basılarak açılan kutu dışarı basınca ya da Esc ile kapanır */
const elle = () => os.centikMuzik || os.bildirim?.buyuk
const disari = (e: PointerEvent) => elle() && !kok.value?.contains(e.target as Node) && bildirimKapat()
const esc = (e: KeyboardEvent) => e.key === 'Escape' && elle() && bildirimKapat()
watch(
  () => muzik.yuklu,
  (y) => !y && (os.centikMuzik = false),
)
let birak: () => void
onMounted(() => {
  birak = onerileriBaslat()
  addEventListener('pointerdown', disari)
  addEventListener('keydown', esc)
})
onBeforeUnmount(() => {
  birak()
  removeEventListener('pointerdown', disari)
  removeEventListener('keydown', esc)
})
</script>
<template>
  <div ref="kok" class="centik" :style="{ '--asili': `${asili}px` }" :class="{ muzikli: muzik.yuklu, caliyor: muzik.caliyor }">
    <button
      type="button"
      class="ce-govde"
      :aria-expanded="!!elle()"
      :aria-label="muzik.yuklu ? t('Çalan müzik') : t('Son bildirim')"
      :title="muzik.yuklu ? t('Müzik düğmelerini aç') : t('Son bildirimi göster')"
      @click="centikAc(muzik.yuklu)"
    >
      <span v-if="ag.kopuk" class="ce-kopuk"><Simge ad="kopuk" />{{ t('Çevrimdışı') }}</span>
      <template v-else-if="muzik.yuklu"
        ><i class="ce-plak" /><span class="ce-ses"><i /><i /><i /><i /></span
      ></template>
      <i v-else class="ce-goz" />
    </button>
    <Transition name="boncuk"><Boncuk v-if="masada" /></Transition>
    <Transition name="centik">
      <div v-if="os.centikMuzik" ref="kutu" key="muzik" class="ce-kutu ce-muzik" role="group" :aria-label="t('Çalan müzik')">
        <i class="ce-plak" />
        <p>
          <b>{{ parca }}</b><span>{{ muzik.caliyor ? t('Çalıyor') : t('Duraklatıldı') }}</span>
        </p>
        <div>
          <button type="button" :disabled="!oncekiVar" :aria-label="t('Önceki')" :title="t('Önceki')" @click="onceki">
            <Simge ad="geriSar" />
          </button>
          <button
            type="button"
            class="ce-cal"
            :aria-label="muzik.caliyor ? t('Duraklat') : t('Çal')"
            :title="muzik.caliyor ? t('Duraklat') : t('Çal')"
            @click="calDurdur"
          >
            <Simge :ad="muzik.caliyor ? 'duraklat' : 'oynat'" />
          </button>
          <button type="button" :disabled="!sonrakiVar" :aria-label="t('Sonraki')" :title="t('Sonraki')" @click="sonraki">
            <Simge ad="ileriSar" />
          </button>
        </div>
        <button v-if="os.sonBildirim" type="button" class="ce-son" :title="t('Son bildirimi göster')" @click="sonBildirimiAc">
          {{ os.sonBildirim.baslik }}
        </button>
      </div>
      <div
        v-else-if="os.bildirim"
        :key="os.bildirim.id"
        ref="kutu"
        class="bildirim ce-kutu"
        :class="[`b-${os.bildirim.tur}`, { buyuk: os.bildirim.buyuk }]"
        role="status"
      >
        <span v-if="CIZGILI[os.bildirim.tur]" class="svg"><Simge :ad="CIZGILI[os.bildirim.tur]!" /></span>
        <Svg v-else :kod="GORSEL[os.bildirim.tur]!()" />
        <p>
          <b>{{ os.bildirim.baslik }}</b><span v-if="os.bildirim.alt">{{ os.bildirim.alt }}</span>
        </p>
        <button v-if="os.bildirim.dugme" type="button" class="dugme" :title="os.bildirim.dugme.ad" @click="dugme">
          {{ os.bildirim.dugme.ad }}
        </button>
      </div>
    </Transition>
  </div>
</template>
