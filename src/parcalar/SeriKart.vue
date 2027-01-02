<script setup lang="ts">
/** Seri: ateş her hedefte büyür, çevresindeki halka sonraki hedefe ne kaldığını gösterir. */
import { t } from '@/alan/dil'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { alev } from '@/alan/simgeler'
import { AY, ates, enUzunSeri, gunAnahtari, gunEkle, hafta, sonrakiHedef } from '@/alan/zaman'
import { useKayit } from '@/durum/kayit'
import { git } from '@/durum/komutlar'
import { os } from '@/durum/os'
import Svg from './Svg.vue'
const p = defineProps<{ /** son sekiz haftanın kareleri de görünsün */ mozaik?: boolean }>()
const HAFTA = 8
const s = useKayit()
const bugun = computed(() => gunAnahtari(s.bugun))
const gunler = computed(() => hafta(s.bugun).map((d, i) => ({ k: gunAnahtari(d), harf: t('PSÇPCCP')[i] })))
const hedef = computed(() => sonrakiHedef(s.seri))
const a = computed(() => ates(s.seri))
const enUzun = computed(() => enUzunSeri(s.gunler.keys()))
const kareler = computed(() => {
  if (!p.mozaik) return []
  const son = hafta(s.bugun)[6]!
  return Array.from({ length: HAFTA * 7 }, (_, i) => {
    const d = gunEkle(son, i - HAFTA * 7 + 1)
    const n = s.puan(gunAnahtari(d))
    return { k: gunAnahtari(d), ad: `${d.getDate()} ${AY[d.getMonth()]}`, n, ton: !n ? 0 : n < 4 ? 1 : n < 8 ? 2 : n < 13 ? 3 : 4 }
  })
})
/** Günün ilk açılışında sayı sıfırdan serine kadar sayar */
const sayi = ref<number | null>(null)
let kare = 0
watch(
  () => p.mozaik && os.acilis,
  (ac) => {
    if (!ac) return
    const bas = performance.now()
    const say = (z: number) => {
      const o = Math.min(1, Math.max(0, z - bas) / 900)
      sayi.value = o < 1 ? Math.round(s.seri * (1 - (1 - o) ** 3)) : null
      if (o < 1) kare = requestAnimationFrame(say)
    }
    kare = requestAnimationFrame(say)
  },
  { immediate: true },
)
onBeforeUnmount(() => cancelAnimationFrame(kare))
</script>
<template>
  <div class="seri-kart" :data-basamak="a.basamak">
    <div class="seri-ust">
      <span class="seri-ates">
        <svg class="seri-halka" viewBox="0 0 72 72" aria-hidden="true">
          <circle cx="36" cy="36" r="33" />
          <circle cx="36" cy="36" r="33" pathLength="100" :stroke-dasharray="`${a.oran * 100} 100`" />
        </svg>
        <Svg :kod="alev(34 + a.basamak, Math.min(1, 0.4 + s.seri / 30))" :class="{ sonuk: !s.seri }" />
        <i v-for="n in Math.min(5, Math.max(0, a.basamak - 1))" :key="n" class="seri-kivilcim" :style="{ '--n': n }" />
      </span>
      <div>
        <b>{{ sayi ?? s.seri }}</b><small>{{ s.seri ? `${s.seri === 1 ? t('gün#tek') : t('gün#cok')}, ${a.ad}` : a.ad }}</small>
      </div>
    </div>
    <div class="seri-gunler">
      <span v-for="g in gunler" :key="g.k" :class="{ var: s.gunler.has(g.k), bugun: g.k === bugun }"
        ><i><Svg v-if="s.gunler.has(g.k)" :kod="alev(15)" /></i>{{ g.harf }}</span
      >
    </div>
    <button
      v-if="mozaik"
      type="button"
      class="seri-mozaik"
      :aria-label="t('Son sekiz haftan, Geçmiş’te aç')"
      :title="`${t('Son sekiz haftan')}\n${enUzun ? t('En uzun serin {0} gün', enUzun) : t('Her mühür bir kareyi boyar')}`"
      @click="git('/gecmis')"
    >
      <i
        v-for="(k, i) in kareler"
        :key="k.k"
        :data-ton="k.ton"
        :class="{ bugun: k.k === bugun, gelecek: k.k > bugun }"
        :style="{ '--i': i }"
      />
    </button>
    <p v-if="s.bugunku.length">{{ t('Bugün tamam. {0} güne {1} gün kaldı.', hedef, hedef - s.seri) }}</p>
    <p v-else>{{ t('Bugün bir mühür bas, {0}.', s.seri ? t('seri {0} gün olsun', s.seri + 1) : t('serin başlasın')) }}</p>
  </div>
</template>
