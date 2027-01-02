<script setup lang="ts">
/** Telefonda alttan açılan menü: geri kalan uygulamalar ve en sık değişen ayarlar */
import { computed, onMounted, ref } from 'vue'
import { DIL, dilSec, t } from '@/alan/dil'
import { SIMGE, type CizgiAd, type UygulamaId } from '@/alan/simgeler'
import { uygulama } from '@/alan/uygulamalar'
import { okunmamis } from '@/durum/defter'
import { useGorunum } from '@/durum/gorunum'
import { useKayit } from '@/durum/kayit'
import { git } from '@/durum/komutlar'
import { muzik, muzikAcKapa } from '@/durum/muzik'
import { os } from '@/durum/os'
import { rehberDegis } from '@/durum/rehber'
import Simge from './Simge.vue'
import Svg from './Svg.vue'
const s = useKayit()
const { koyu } = useGorunum()
const d = ref<HTMLDialogElement>()
const APP: UygulamaId[] = ['not', 'gecmis', 'haber', 'ayar']
const ISLER = computed((): { ad: string; simge: CizgiAd; yan?: string; is: () => void }[] => [
  { ad: t('Ara'), simge: 'ara', is: () => (os.arama = true) },
  { ad: t('Müzik'), simge: 'muzik', yan: muzik.yuklu ? t('Açık') : '', is: muzikAcKapa },
  {
    ad: koyu.value ? t('Açık görünüm') : t('Koyu görünüm'),
    simge: 'gunesAy',
    is: () => s.tercih({ gorunum: koyu.value ? 'acik' : 'koyu' }),
  },
  { ad: t('Öğretici'), simge: 'ogren', is: rehberDegis },
  { ad: DIL === 'tr' ? 'English' : 'Türkçe', simge: 'dil', is: () => dilSec(DIL === 'tr' ? 'en' : 'tr') },
  { ad: t('Görünüm ayarları'), simge: 'masa', is: () => git('/ayarlar/gorunum') },
  { ad: t('Hatıra defteri'), simge: 'yorum', yan: okunmamis() ? t('{0} yeni not', okunmamis()) : '', is: () => (os.defter = true) },
])
const kapa = () => (os.sayfa = false)
function sec(is: () => void) {
  kapa()
  is()
}
// Aşağı çekince kapanır
const cekim = ref(0)
let bas: number | null = null
const tut = (e: PointerEvent) => {
  bas = e.clientY
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
const cek = (e: PointerEvent) => bas !== null && (cekim.value = Math.max(0, e.clientY - bas))
function birak() {
  if (cekim.value > 70) kapa()
  bas = null
  cekim.value = 0
}
onMounted(() => d.value?.showModal())
</script>
<template>
  <dialog
    ref="d"
    class="menu-sayfasi"
    :aria-label="t('Menü')"
    :style="{ translate: `0 ${cekim}px`, transition: cekim ? 'none' : undefined }"
    @cancel.prevent="kapa"
    @click.self="kapa"
  >
    <div class="ms-ic">
      <button
        type="button"
        class="ms-tutamac"
        :aria-label="t('Kapat')"
        @click="kapa"
        @pointerdown="tut"
        @pointermove="cek"
        @pointerup="birak"
        @pointercancel="birak"
      />
      <div class="ms-uyg">
        <button v-for="a in APP" :key="a" type="button" :data-uygulama="a" @click="sec(() => git(uygulama(a).yol))">
          <Svg :kod="SIMGE[a]()" />{{ uygulama(a).ad }}
        </button>
      </div>
      <ul>
        <li v-for="i in ISLER" :key="i.ad">
          <button type="button" @click="sec(i.is)">
            <Simge :ad="i.simge" /><span>{{ i.ad }}</span
            ><small v-if="i.yan">{{ i.yan }}</small>
          </button>
        </li>
      </ul>
    </div>
  </dialog>
</template>
