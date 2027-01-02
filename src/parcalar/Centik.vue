<script setup lang="ts">
/**
 * Çentik: yalnızca haberlerin yeri, basılmaz. Müzik çalarken plağı döner.
 * Geniş ekranda kutu çentiğin kendisinden açılır, telefonda çentikten yuvarlak bir bar iner.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { t } from '@/alan/dil'
import { alev, isaret, muhurSvg } from '@/alan/simgeler'
import { onerileriBaslat } from '@/durum/oneri'
import { muzik } from '@/durum/muzik'
import { ag } from '@/durum/ag'
import { os } from '@/durum/os'
import { useKayit } from '@/durum/kayit'
import Boncuk from './Boncuk.vue'
import Simge from './Simge.vue'
import Svg from './Svg.vue'
const s = useKayit()
const rota = useRoute()
/** Boncuk yalnızca masaüstünde asılıdır, çalışırken göze takılmaz */
const masada = computed(() => s.kurulu && !os.kurulum && (rota.meta.uygulama ?? 'masa') === 'masa')
const GORSEL = { bilgi: () => isaret(26), muhur: () => muhurSvg(38), seri: () => alev(34) }
/** Kutu açılınca boncuk onun alt kenarına iner, kapanınca çentiğe döner */
const kutu = ref<HTMLElement>()
const asili = ref(0)
watch(
  () => os.bildirim?.id,
  () => {
    const k = kutu.value
    asili.value = os.bildirim && k ? k.offsetTop + k.offsetHeight - (k.parentElement!.firstElementChild as HTMLElement).offsetHeight : 0
  },
  { flush: 'post' },
)
function dugme() {
  const d = os.bildirim?.dugme
  os.bildirim = null
  d?.is()
}
let birak: () => void
onMounted(() => (birak = onerileriBaslat()))
onBeforeUnmount(() => birak())
</script>
<template>
  <div class="centik" :style="{ '--asili': `${asili}px` }" :class="{ muzikli: muzik.yuklu, caliyor: muzik.caliyor }">
    <div class="ce-govde" aria-hidden="true">
      <span v-if="ag.kopuk" class="ce-kopuk"><Simge ad="kopuk" />{{ t('Çevrimdışı') }}</span>
      <template v-else-if="muzik.yuklu"
        ><i class="ce-plak" /><span class="ce-ses"><i /><i /><i /><i /></span
      ></template>
      <i v-else class="ce-goz" />
    </div>
    <Transition name="boncuk"><Boncuk v-if="masada" /></Transition>
    <Transition name="centik">
      <div v-if="os.bildirim" :key="os.bildirim.id" ref="kutu" class="bildirim ce-kutu" :class="`b-${os.bildirim.tur}`" role="status">
        <span v-if="os.bildirim.tur === 'kopuk' || os.bildirim.tur === 'geldi'" class="svg"
          ><Simge :ad="os.bildirim.tur === 'kopuk' ? 'kopuk' : 'kablosuz'"
        /></span>
        <Svg v-else :kod="GORSEL[os.bildirim.tur]()" />
        <p>
          <b>{{ os.bildirim.baslik }}</b><span v-if="os.bildirim.alt">{{ os.bildirim.alt }}</span>
        </p>
        <button v-if="os.bildirim.dugme" type="button" class="dugme" @click="dugme">{{ os.bildirim.dugme.ad }}</button>
      </div>
    </Transition>
  </div>
</template>
