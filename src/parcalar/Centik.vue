<script setup lang="ts">
/**
 * Çentik: haberlerin ve müziğin yeri. Boşken küçük siyah bir kulakçıktır.
 * Geniş ekranda kutu çentiğin kendisinden açılır, telefonda çentikten yuvarlak bir bar iner.
 */
import { t } from '@/alan/dil'
import { alev, isaret, muhurSvg } from '@/alan/simgeler'
import { useKayit } from '@/durum/kayit'
import { muzik, parcaAdi } from '@/durum/muzik'
import { os } from '@/durum/os'
import MuzikPaneli from './MuzikPaneli.vue'
import Svg from './Svg.vue'
const s = useKayit()
const GORSEL = { bilgi: () => isaret(26), muhur: () => muhurSvg(38), seri: () => alev(34) }
function dugme() {
  const d = os.bildirim?.dugme
  os.bildirim = null
  d?.is()
}
</script>
<template>
  <div class="centik" :class="{ muzikli: muzik.acik, caliyor: muzik.caliyor }">
    <button
      type="button"
      class="ce-govde"
      :aria-label="t('Müzik')"
      :aria-expanded="muzik.panel"
      :title="muzik.acik ? muzik.simdi || parcaAdi(muzik.sira[muzik.no]) : t('Müzik')"
      :disabled="!s.kurulu"
      @click="muzik.panel = !muzik.panel"
    >
      <template v-if="muzik.acik"
        ><i class="ce-plak" /><span class="ce-ses"><i /><i /><i /><i /></span
      ></template>
      <i v-else class="ce-goz" />
    </button>
    <Transition name="centik"><MuzikPaneli v-if="muzik.panel" /></Transition>
    <Transition name="centik">
      <div v-if="os.bildirim" :key="os.bildirim.id" class="bildirim ce-kutu" :class="`b-${os.bildirim.tur}`" role="status">
        <Svg :kod="GORSEL[os.bildirim.tur]()" />
        <p>
          <b>{{ os.bildirim.baslik }}</b><span v-if="os.bildirim.alt">{{ os.bildirim.alt }}</span>
        </p>
        <button v-if="os.bildirim.dugme" type="button" class="dugme" @click="dugme">{{ os.bildirim.dugme.ad }}</button>
      </div>
    </Transition>
  </div>
</template>
